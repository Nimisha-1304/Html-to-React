import axios from 'axios';
import * as cheerio from 'cheerio';
import { EnginePlugin, EnginePluginContext, DiscoveredPage } from '../types.js';

export const CrawlerPlugin: EnginePlugin = {
  name: 'CrawlerPlugin',
  version: '1.0.0',
  description: 'Discovers pages via sitemap.xml, robots.txt, nav, footer, and recursive link traversal.',
  execute: async (context: EnginePluginContext) => {
    const { jobConfig, log, updateProgress, discoveredPagesMap } = context;
    
    // Helper to get base hostname without www.
    const getBaseDomain = (urlStr: string): string => {
      try {
        const parsed = new URL(urlStr);
        return parsed.hostname.replace(/^www\./i, '');
      } catch {
        return '';
      }
    };

    const targetBaseDomain = getBaseDomain(jobConfig.targetUrl);
    const baseUrl = new URL(jobConfig.targetUrl).origin;
    const visitedUrls = new Set<string>();
    const queue: { url: string; depth: number; via: DiscoveredPage['discoveredVia'] }[] = [];

    log('info', 'discovery', `Initiating crawler for ${jobConfig.targetUrl} (Max Pages: ${jobConfig.maxPages}, Max Depth: ${jobConfig.maxDepth})`);
    
    // Helper to sanitize & normalize URL within same origin
    const normalizeUrl = (rawUrl: string, parentUrl: string = jobConfig.targetUrl): string | null => {
      try {
        const parsed = new URL(rawUrl, parentUrl);
        // Only crawl same domain/origin (lenient www checks)
        if (getBaseDomain(parsed.toString()) !== targetBaseDomain) return null;
        
        // Ignore non-HTML file extensions like pdf, zip, png, jpg, css, js
        if (/\.(pdf|zip|gz|rar|exe|png|jpg|jpeg|gif|webp|svg|mp4|mp3|css|js|json|xml)$/i.test(parsed.pathname)) {
          return null;
        }
        // Remove hash fragment
        parsed.hash = '';
        return parsed.toString();
      } catch {
        return null;
      }
    };

    // 1. Try fetching robots.txt for sitemap location if maxDepth > 1 (Homepage only skips sitemap)
    if (jobConfig.maxDepth > 1) {
      try {
        const robotsUrl = `${baseUrl}/robots.txt`;
        log('info', 'discovery', `Fetching robots.txt from ${robotsUrl}`);
        const robotsRes = await axios.get(robotsUrl, { timeout: 5000, validateStatus: () => true });
        if (robotsRes.status === 200 && typeof robotsRes.data === 'string') {
          const sitemapMatches = robotsRes.data.match(/Sitemap:\s*(https?:\/\/[^\s]+)/gi);
          if (sitemapMatches) {
            for (const match of sitemapMatches) {
              const smUrl = match.replace(/Sitemap:\s*/i, '').trim();
              log('info', 'discovery', `Found sitemap in robots.txt: ${smUrl}`);
              await parseSitemap(smUrl);
            }
          }
        }
      } catch (e: any) {
        log('warn', 'discovery', `Could not fetch robots.txt: ${e.message}`);
      }
    }

    // 2. Try default sitemap.xml location if maxDepth > 1
    async function parseSitemap(smUrl: string) {
      if (jobConfig.maxDepth <= 1) return; // Skip sitemap for Homepage only mode
      try {
        log('info', 'discovery', `Parsing sitemap: ${smUrl}`);
        const smRes = await axios.get(smUrl, { timeout: 8000, validateStatus: () => true });
        if (smRes.status === 200 && typeof smRes.data === 'string') {
          const locMatches = smRes.data.match(/<loc>(.*?)<\/loc>/g);
          if (locMatches) {
            for (const loc of locMatches) {
              if (queue.length >= jobConfig.maxPages) break;
              const u = loc.replace(/<\/?loc>/g, '').trim();
              const norm = normalizeUrl(u);
              if (norm && !visitedUrls.has(norm)) {
                queue.push({ url: norm, depth: 1, via: 'sitemap' });
              }
            }
          }
        }
      } catch (err: any) {
        log('warn', 'discovery', `Failed parsing sitemap ${smUrl}: ${err.message}`);
      }
    }

    if (queue.length === 0 && jobConfig.maxDepth > 1) {
      await parseSitemap(`${baseUrl}/sitemap.xml`);
    }

    // Add initial target URL
    const targetNorm = normalizeUrl(jobConfig.targetUrl) || jobConfig.targetUrl;
    queue.unshift({ url: targetNorm, depth: 0, via: 'seed' });

    const effectiveMaxPages = jobConfig.maxDepth === 1 ? 1 : jobConfig.maxPages;

    // Deduplicate queue and respect maxPages limit
    const seedQueue = [...queue];
    queue.length = 0;
    for (const item of seedQueue) {
      if (discoveredPagesMap.size >= effectiveMaxPages) break;
      if (!visitedUrls.has(item.url)) {
        visitedUrls.add(item.url);
        queue.push(item);
        
        const path = new URL(item.url).pathname || '/';
        discoveredPagesMap.set(item.url, {
          url: item.url,
          path,
          title: path === '/' ? 'Home' : path.replace(/^\//, '').replace(/\//g, ' > '),
          depth: item.depth,
          status: 'queued',
          discoveredVia: item.via,
          extractedLinksCount: 0,
          assetsCount: 0,
          componentsDetected: [],
        });
      }
    }

    log('info', 'discovery', `Initial page queue size: ${discoveredPagesMap.size}`);
    updateProgress({
      totalPagesDiscovered: discoveredPagesMap.size,
      discoveredPages: Array.from(discoveredPagesMap.values()),
    });

    let playwrightBrowser: any = null;

    // 3. Fast Crawl loop for links, nav, footer
    while (queue.length > 0 && discoveredPagesMap.size < jobConfig.maxPages) {
      const current = queue.shift()!;
      const pageInfo = discoveredPagesMap.get(current.url);
      if (!pageInfo) continue;

      pageInfo.status = 'crawling';
      updateProgress({ discoveredPages: Array.from(discoveredPagesMap.values()) });

      let html = '';
      let success = false;

      // Try fetching via HTTP client first (faster)
      try {
        log('info', 'discovery', `Crawling page via Axios: ${current.url} (Depth: ${current.depth})`);
        const response = await axios.get(current.url, {
          timeout: 10000,
          headers: { 
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' 
          },
          validateStatus: () => true,
        });

        if (response.status === 200 && typeof response.data === 'string') {
          html = response.data;
          success = true;
        } else {
          log('warn', 'discovery', `Axios returned status ${response.status} for ${current.url}. Retrying with Playwright.`);
        }
      } catch (err: any) {
        log('warn', 'discovery', `Axios crawl failed for ${current.url}: ${err.message}. Retrying with Playwright.`);
      }

      // Fall back to Playwright if Axios failed and Playwright is enabled or we need a dynamic renderer
      if (!success) {
        try {
          if (!playwrightBrowser) {
            const { chromium } = await import('playwright');
            playwrightBrowser = await chromium.launch({ headless: true });
          }
          const pwContext = await playwrightBrowser.newContext({
            viewport: { width: 1440, height: 900 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          });
          const pwPage = await pwContext.newPage();
          log('info', 'discovery', `Crawling page via Playwright: ${current.url}`);
          await pwPage.goto(current.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
          html = await pwPage.content();
          await pwContext.close();
          success = true;
        } catch (err: any) {
          log('error', 'discovery', `Playwright crawl fallback failed for ${current.url}: ${err.message}`);
        }
      }

      if (!success) {
        pageInfo.status = 'failed';
        pageInfo.error = 'Failed to crawl website page.';
        continue;
      }

      try {
        const $ = cheerio.load(html);
        const pageTitle = $('title').text().trim() || pageInfo.title;
        pageInfo.title = pageTitle;
        pageInfo.status = 'queued'; // ready for renderer stage

        // Extract nav links, footer links, and inline body links
        let linksFound = 0;

        if (current.depth < jobConfig.maxDepth - 1 && discoveredPagesMap.size < effectiveMaxPages) {
          $('a[href]').each((_, el) => {
            if (discoveredPagesMap.size >= effectiveMaxPages) return false; // break loop early

            const rawHref = $(el).attr('href');
            if (!rawHref) return true;

            const norm = normalizeUrl(rawHref, current.url);
            if (!norm || visitedUrls.has(norm)) return true;

            // Determine if in nav or footer
            let via: DiscoveredPage['discoveredVia'] = 'internal_link';
            if ($(el).closest('header, nav, .navbar, .menu, #nav').length > 0) {
              via = 'navigation';
            } else if ($(el).closest('footer, .footer, #footer').length > 0) {
              via = 'footer';
            }

            visitedUrls.add(norm);
            linksFound++;

            const path = new URL(norm).pathname || '/';
            discoveredPagesMap.set(norm, {
              url: norm,
              path,
              title: path === '/' ? 'Home' : path.replace(/^\//, '').replace(/\//g, ' > '),
              depth: current.depth + 1,
              status: 'queued',
              discoveredVia: via,
              extractedLinksCount: 0,
              assetsCount: 0,
              componentsDetected: [],
            });

            queue.push({ url: norm, depth: current.depth + 1, via });
            return true;
          });
        }

        pageInfo.extractedLinksCount = linksFound;

      } catch (err: any) {
        log('warn', 'discovery', `Error parsing html for ${current.url}: ${err.message}`);
        pageInfo.status = 'failed';
        pageInfo.error = err.message;
      }

      updateProgress({
        totalPagesDiscovered: discoveredPagesMap.size,
        discoveredPages: Array.from(discoveredPagesMap.values()),
      });
    }

    if (playwrightBrowser) {
      await playwrightBrowser.close();
    }

    log('success', 'discovery', `Crawler completed. Total discovered pages: ${discoveredPagesMap.size}`);
  },
};
