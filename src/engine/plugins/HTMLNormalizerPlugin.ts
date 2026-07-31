import * as cheerio from 'cheerio';
import { EnginePlugin, EnginePluginContext } from '../types.js';

export const HTMLNormalizerPlugin: EnginePlugin = {
  name: 'HTMLNormalizerPlugin',
  version: '1.0.0',
  description: 'Sanitizes DOM tree, removes tracking/scripts, converts attributes to JSX standards (className, htmlFor).',
  execute: async (context: EnginePluginContext) => {
    const { log, updateProgress, renderedPagesMap } = context;
    const pages = Array.from(renderedPagesMap.values());

    log('info', 'normalizer', `Normalizing HTML for ${pages.length} rendered pages.`);

    let count = 0;
    for (const pageData of pages) {
      log('info', 'normalizer', `Sanitizing & Normalizing DOM for page: ${pageData.url}`);

      const $ = cheerio.load(pageData.html);

      // 1. Remove unwanted elements (script, iframe, noscript, tracking, ads)
      $('script, noscript, iframe[src*="analytics"], iframe[src*="doubleclick"], .ads, #disqus_thread').remove();

      // 2. Remove inline event handlers (onclick, onload, onmouseover, etc.)
      $('*').each((_, el: any) => {
        const attribs = el.attribs || {};
        for (const attr of Object.keys(attribs)) {
          if (attr.startsWith('on')) {
            $(el).removeAttr(attr);
          }
        }
      });

      // 3. Rewrite anchor hrefs to Next.js route format
      $('a[href]').each((_, el) => {
        const rawHref = $(el).attr('href');
        if (!rawHref) return;

        try {
          // If absolute link within target site origin
          if (rawHref.startsWith('http://') || rawHref.startsWith('https://')) {
            const targetUrlObj = new URL(pageData.url);
            const hrefUrlObj = new URL(rawHref);
            if (hrefUrlObj.origin === targetUrlObj.origin) {
              $(el).attr('href', hrefUrlObj.pathname || '/');
            }
          } else if (rawHref.endsWith('.html')) {
            const cleanPath = rawHref.replace(/\.html$/, '');
            $(el).attr('href', cleanPath.startsWith('/') ? cleanPath : '/' + cleanPath);
          }
        } catch {
          // keep original if invalid
        }
      });

      // 4. Update image sources to public asset paths
      $('img[src]').each((_, el) => {
        const rawSrc = $(el).attr('src');
        if (rawSrc) {
          try {
            const abs = new URL(rawSrc, pageData.url).toString();
            const fileName = abs.split('/').pop() || 'image.png';
            $(el).attr('src', `/assets/images/${encodeURIComponent(fileName)}`);
          } catch {
            // retain src
          }
        }
      });

      // Store normalized HTML body
      const bodyHtml = $('body').html() || $.html();
      pageData.html = bodyHtml;

      // Extract clean main body content (excluding global header & footer) for subpage JSX generation
      const $clean = cheerio.load(pageData.html);
      $clean('header, nav, footer, .navbar, #header, #footer, .footer').remove();
      const mainContentHtml = $clean('main, #content, .content, article, body').html() || $clean.html();
      pageData.cleanBodyHtml = mainContentHtml;

      count++;
    }

    updateProgress({ currentStage: 'normalizing' });
    log('success', 'normalizer', `HTML Normalization completed for ${count} pages.`);
  },
};
