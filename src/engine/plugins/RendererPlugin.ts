import axios from 'axios';
import * as cheerio from 'cheerio';
import { EnginePlugin, EnginePluginContext, RenderedPageData, ScrapedAsset } from '../types.js';

export const RendererPlugin: EnginePlugin = {
  name: 'RendererPlugin',
  version: '1.0.0',
  description: 'Captures full rendered DOM, CSS styles, SVGs, images, and font assets via Playwright or HTTP fallback.',
  execute: async (context: EnginePluginContext) => {
    const { jobConfig, log, updateProgress, discoveredPagesMap, renderedPagesMap } = context;
    const pagesToRender = Array.from(discoveredPagesMap.values()).filter(p => p.status !== 'failed');

    log('info', 'renderer', `Starting DOM rendering for ${pagesToRender.length} pages (Use Playwright: ${jobConfig.usePlaywright})`);

    let playwrightBrowser: any = null;

    if (jobConfig.usePlaywright) {
      try {
        const { chromium } = await import('playwright');
        playwrightBrowser = await chromium.launch({ headless: true });
        log('info', 'renderer', 'Launched Playwright headless Chromium browser.');
      } catch (e: any) {
        log('warn', 'renderer', `Playwright launch unavailable: ${e.message}. Falling back to HTTP DOM renderer.`);
      }
    }

    let processedCount = 0;
    let totalAssetsCount = 0;

    for (const page of pagesToRender) {
      page.status = 'rendering';
      updateProgress({
        currentStage: 'rendering',
        discoveredPages: Array.from(discoveredPagesMap.values()),
      });

      log('info', 'renderer', `Rendering page [${processedCount + 1}/${pagesToRender.length}]: ${page.url}`);

      let renderedHtml = '';
      const styles: string[] = [];
      const assets: ScrapedAsset[] = [];
      const internalLinks: string[] = [];

      try {
        if (playwrightBrowser) {
          const pwContext = await playwrightBrowser.newContext({
            viewport: { width: 1440, height: 900 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          });
          const pwPage = await pwContext.newPage();

          // Intercept and collect assets
          pwPage.on('response', async (res: any) => {
            const resUrl = res.url();
            if (!resUrl || resUrl.startsWith('data:') || !resUrl.startsWith('http')) return;

            const resourceType = res.request().resourceType();
            if (['image', 'font', 'stylesheet'].includes(resourceType)) {
              let type: ScrapedAsset['type'] = 'image';
              if (resourceType === 'stylesheet') type = 'css';
              else if (resourceType === 'font') type = 'font';
              else if (resUrl.endsWith('.svg')) type = 'svg';

              const cleanName = encodeURIComponent(resUrl.split('/').pop()?.split('?')[0] || 'asset');
              assets.push({
                originalUrl: resUrl,
                localPath: `/assets/${type}s/${cleanName}`,
                type,
                mimeType: res.headers()['content-type'],
              });
            }
          });

          await pwPage.goto(page.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
          // Give extra delay for animations / dynamic js render
          await pwPage.waitForTimeout(1500);

          renderedHtml = await pwPage.content();

          // Extract inline styles and external stylesheets
          const extStyles = await pwPage.$$eval('link[rel="stylesheet"]', (els: any) => els.map((e: any) => e.href));
          styles.push(...extStyles);

          await pwContext.close();
        } else {
          // HTTP Fallback
          const res = await axios.get(page.url, {
            timeout: 15000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
          });
          renderedHtml = res.data;
        }

        // Parse HTML to collect extra asset references & inline styles
        const $ = cheerio.load(renderedHtml);

        $('img[src]').each((_, el) => {
          const src = $(el).attr('src');
          if (src && !src.startsWith('data:') && !src.startsWith('blob:')) {
            try {
              const absUrl = new URL(src, page.url).toString();
              if (absUrl.startsWith('http')) {
                const cleanName = encodeURIComponent(absUrl.split('/').pop()?.split('?')[0] || 'image.png');
                assets.push({
                  originalUrl: absUrl,
                  localPath: `/assets/images/${cleanName}`,
                  type: 'image',
                });
              }
            } catch {
              // ignore invalid url
            }
          }
        });

        $('link[rel="stylesheet"]').each((_, el) => {
          const href = $(el).attr('href');
          if (href) {
            try {
              const absUrl = new URL(href, page.url).toString();
              if (absUrl.startsWith('http')) styles.push(absUrl);
            } catch {
              // ignore
            }
          }
        });

        // Store rendered data
        renderedPagesMap.set(page.url, {
          url: page.url,
          path: page.path,
          title: page.title || $('title').text().trim() || 'Untitled Page',
          metaDescription: $('meta[name="description"]').attr('content'),
          html: renderedHtml,
          styles: Array.from(new Set(styles)),
          assets,
          internalLinks: [],
        });

        page.status = 'analyzing';
        page.assetsCount = assets.length;
        totalAssetsCount += assets.length;
        processedCount++;

      } catch (err: any) {
        log('warn', 'renderer', `Playwright rendering failed for ${page.url}: ${err.message}. Retrying with HTTP fetch fallback...`);
        try {
          const res = await axios.get(page.url, {
            timeout: 15000,
            headers: { 
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' 
            },
            validateStatus: () => true,
          });

          if (res.status === 200 && typeof res.data === 'string') {
            renderedHtml = res.data;
            const $ = cheerio.load(renderedHtml);

            $('img[src]').each((_, el) => {
              const src = $(el).attr('src');
              if (src && !src.startsWith('data:') && !src.startsWith('blob:')) {
                try {
                  const absUrl = new URL(src, page.url).toString();
                  if (absUrl.startsWith('http')) {
                    const cleanName = encodeURIComponent(absUrl.split('/').pop()?.split('?')[0] || 'image.png');
                    assets.push({
                      originalUrl: absUrl,
                      localPath: `/assets/images/${cleanName}`,
                      type: 'image',
                    });
                  }
                } catch {
                  // ignore
                }
              }
            });

            $('link[rel="stylesheet"]').each((_, el) => {
              const href = $(el).attr('href');
              if (href) {
                try {
                  const absUrl = new URL(href, page.url).toString();
                  if (absUrl.startsWith('http')) styles.push(absUrl);
                } catch {
                  // ignore
                }
              }
            });

            renderedPagesMap.set(page.url, {
              url: page.url,
              path: page.path,
              title: page.title || $('title').text().trim() || 'Untitled Page',
              metaDescription: $('meta[name="description"]').attr('content'),
              html: renderedHtml,
              styles: Array.from(new Set(styles)),
              assets,
              internalLinks: [],
            });

            page.status = 'analyzing';
            page.assetsCount = assets.length;
            totalAssetsCount += assets.length;
            processedCount++;
            log('success', 'renderer', `HTTP fallback rendering succeeded for ${page.url}`);
          } else {
            page.status = 'failed';
            page.error = `HTTP ${res.status}`;
          }
        } catch (fallbackErr: any) {
          log('error', 'renderer', `Failed rendering page ${page.url}: ${fallbackErr.message}`);
          page.status = 'failed';
          page.error = fallbackErr.message;
        }
      }

      updateProgress({
        pagesProcessed: processedCount,
        totalAssetsDownloaded: totalAssetsCount,
        discoveredPages: Array.from(discoveredPagesMap.values()),
      });
    }

    if (playwrightBrowser) {
      await playwrightBrowser.close();
      log('info', 'renderer', 'Closed Playwright browser instance.');
    }

    log('success', 'renderer', `Rendering phase finished. ${renderedPagesMap.size} pages successfully rendered with ${totalAssetsCount} assets.`);
  },
};
