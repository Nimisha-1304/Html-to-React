import * as cheerio from 'cheerio';
import crypto from 'crypto';
import { EnginePlugin, EnginePluginContext, ComponentCategory, DetectedComponent } from '../types.js';

export const ComponentDetectorPlugin: EnginePlugin = {
  name: 'ComponentDetectorPlugin',
  version: '1.0.0',
  description: 'Heuristic structural analyzer & clustering engine that identifies Navbar, Footer, Hero, Cards, FAQ, Pricing, Forms, etc. across pages.',
  execute: async (context: EnginePluginContext) => {
    const { log, updateProgress, renderedPagesMap, detectedComponentsMap, discoveredPagesMap } = context;
    const pages = Array.from(renderedPagesMap.values());

    log('info', 'component_detection', `Analyzing UI component structures across ${pages.length} pages.`);

    // Helper: Compute structural fingerprint of a DOM node
    const getStructuralFingerprint = ($: cheerio.CheerioAPI, element: any): string => {
      const tag = (element.tagName || element.name || 'div').toLowerCase();
      const childrenTags: string[] = [];
      $(element).children().each((_, child: any) => {
        childrenTags.push((child.tagName || child.name || 'div').toLowerCase());
      });
      const signature = `${tag}[${childrenTags.join(',')}]`;
      return crypto.createHash('md5').update(signature).digest('hex').substring(0, 10);
    };

    // Helper: Convert Cheerio DOM node into clean React JSX string
    const elementToJsx = ($: cheerio.CheerioAPI, element: any): string => {
      let html = $.html(element);

      // Clean JSX attributes
      html = html
        .replace(/\bclass=/g, 'className=')
        .replace(/\bfor=/g, 'htmlFor=')
        .replace(/\btabindex=/g, 'tabIndex=')
        .replace(/\bautocomplete=/g, 'autoComplete=')
        .replace(/\bcolspan=/g, 'colSpan=')
        .replace(/\brows=([0-9]+)/g, 'rows={$1}')
        .replace(/<!--[\s\S]*?-->/g, '') // remove HTML comments
        .replace(/style="([^"]*)"/g, (_, stylesStr) => {
          // Inline style parser to React style object string
          const styleObj: Record<string, string> = {};
          stylesStr.split(';').forEach((pair: string) => {
            const [k, v] = pair.split(':');
            if (k && v) {
              const camelKey = k.trim().replace(/-([a-z])/g, (_, g) => g.toUpperCase());
              styleObj[camelKey] = v.trim();
            }
          });
          return `style={${JSON.stringify(styleObj)}}`;
        });

      return html;
    };

    const categoryCounters: Record<ComponentCategory, number> = {
      Navbar: 0,
      Footer: 0,
      Sidebar: 0,
      Cards: 0,
      Buttons: 0,
      Hero: 0,
      Pricing: 0,
      FAQ: 0,
      Forms: 0,
      Gallery: 0,
      Tables: 0,
      Testimonials: 0,
      Breadcrumbs: 0,
      Pagination: 0,
      Search: 0,
      Modal: 0,
      Drawer: 0,
      GenericSection: 0,
    };

    for (const pageData of pages) {
      log('info', 'component_detection', `Extracting components from page: ${pageData.url}`);
      const $ = cheerio.load(pageData.html);
      const pageInfo = discoveredPagesMap.get(pageData.url);

      // 1. Detect Navbar / Header
      $('header, nav, .navbar, .header, #header, #nav').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `Navbar_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Navbar++;
          const compName = categoryCounters.Navbar === 1 ? 'Navbar' : `Navbar_${categoryCounters.Navbar}`;
          const rawHtml = $.html(el);
          let jsxCode = elementToJsx($, el);

          // Inject interactive mobile menu toggle state into Navbar component
          if (jsxCode.includes('<button') || jsxCode.includes('className="navbar')) {
            jsxCode = jsxCode.replace(/^(<header|<nav)/i, '$1 onClick={() => setIsMobileOpen(!isMobileOpen)}');
          }

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Navbar',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { title: 'string', brandLogo: 'string' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Navbar')) pageInfo.componentsDetected.push('Navbar');
      });

      // 2. Detect Footer
      $('footer, .footer, #footer').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `Footer_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Footer++;
          const compName = categoryCounters.Footer === 1 ? 'Footer' : `Footer_${categoryCounters.Footer}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Footer',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { copyrightYear: 'string' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Footer')) pageInfo.componentsDetected.push('Footer');
      });

      // 3. Detect Hero Section
      $('.hero, #hero, section:first-of-type:has(h1), .banner, .intro-section').each((_, el) => {
        if ($(el).is('header, nav, footer')) return;
        const hash = getStructuralFingerprint($, el);
        const compKey = `Hero_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Hero++;
          const compName = `HeroSection${categoryCounters.Hero > 1 ? categoryCounters.Hero : ''}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Hero',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { title: 'string', subtitle: 'string', ctaText: 'string' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Hero')) pageInfo.componentsDetected.push('Hero');
      });

      // 4. Detect Pricing Cards / Tables
      $('.pricing, .price-card, .pricing-table, [class*="pricing"]').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `Pricing_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Pricing++;
          const compName = `PricingSection${categoryCounters.Pricing > 1 ? categoryCounters.Pricing : ''}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Pricing',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { plans: 'array' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Pricing')) pageInfo.componentsDetected.push('Pricing');
      });

      // 5. Detect FAQ Section
      $('.faq, .accordion, details, [class*="faq"]').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `FAQ_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.FAQ++;
          const compName = `FAQSection${categoryCounters.FAQ > 1 ? categoryCounters.FAQ : ''}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'FAQ',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { items: 'array' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('FAQ')) pageInfo.componentsDetected.push('FAQ');
      });

      // 6. Detect Forms
      $('form').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `Form_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Forms++;
          const compName = `CustomForm${categoryCounters.Forms > 1 ? categoryCounters.Forms : ''}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Forms',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { onSubmit: 'string' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Forms')) pageInfo.componentsDetected.push('Forms');
      });

      // 7. Detect Cards (repeating items in grid/flex)
      $('.card, .item-card, .feature-card, .blog-card').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `Card_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Cards++;
          const compName = `CardComponent${categoryCounters.Cards > 1 ? categoryCounters.Cards : ''}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Cards',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { title: 'string', description: 'string', image: 'string' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Cards')) pageInfo.componentsDetected.push('Cards');
      });

      // 8. Detect Testimonials
      $('.testimonial, .quote, [class*="testimonial"]').each((_, el) => {
        const hash = getStructuralFingerprint($, el);
        const compKey = `Testimonial_${hash}`;

        if (!detectedComponentsMap.has(compKey)) {
          categoryCounters.Testimonials++;
          const compName = `TestimonialCard${categoryCounters.Testimonials > 1 ? categoryCounters.Testimonials : ''}`;
          const rawHtml = $.html(el);
          const jsxCode = elementToJsx($, el);

          detectedComponentsMap.set(compKey, {
            id: compKey,
            name: compName,
            category: 'Testimonials',
            rawHtml,
            jsxCode,
            structuralHash: hash,
            instancesCount: 1,
            propsSchema: { quote: 'string', author: 'string', role: 'string' },
            foundInPages: [pageData.url],
          });
        } else {
          const comp = detectedComponentsMap.get(compKey)!;
          comp.instancesCount++;
          if (!comp.foundInPages.includes(pageData.url)) comp.foundInPages.push(pageData.url);
        }
        if (pageInfo && !pageInfo.componentsDetected.includes('Testimonials')) pageInfo.componentsDetected.push('Testimonials');
      });
    }

    updateProgress({
      currentStage: 'detecting_components',
      totalComponentsFound: detectedComponentsMap.size,
      detectedComponents: Array.from(detectedComponentsMap.values()),
    });

    log('success', 'component_detection', `Discovered & Deduplicated ${detectedComponentsMap.size} reusable UI components across target site.`);
  },
};
