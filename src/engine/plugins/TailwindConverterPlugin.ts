import { EnginePlugin, EnginePluginContext } from '../types.js';

export const TailwindConverterPlugin: EnginePlugin = {
  name: 'TailwindConverterPlugin',
  version: '1.0.0',
  description: 'Converts legacy CSS styles & inline style rules into standard Tailwind CSS utility classes.',
  execute: async (context: EnginePluginContext) => {
    const { log, updateProgress, detectedComponentsMap } = context;
    const components = Array.from(detectedComponentsMap.values());

    log('info', 'tailwind', `Converting CSS styles to Tailwind utility classes for ${components.length} components.`);

    // Helper: Map standard CSS declaration key-values to Tailwind utility classes
    const cssPropertyToTailwind = (property: string, value: string): string => {
      const prop = property.trim().toLowerCase();
      const val = value.trim().toLowerCase();

      // Display / Layout
      if (prop === 'display') {
        if (val === 'flex') return 'flex';
        if (val === 'grid') return 'grid';
        if (val === 'inline-block') return 'inline-block';
        if (val === 'none') return 'hidden';
        if (val === 'block') return 'block';
      }

      // Flexbox
      if (prop === 'flex-direction') {
        if (val === 'column') return 'flex-col';
        if (val === 'row') return 'flex-row';
      }
      if (prop === 'justify-content') {
        if (val === 'center') return 'justify-center';
        if (val === 'space-between') return 'justify-between';
        if (val === 'flex-start') return 'justify-start';
        if (val === 'flex-end') return 'justify-end';
      }
      if (prop === 'align-items') {
        if (val === 'center') return 'items-center';
        if (val === 'flex-start') return 'items-start';
        if (val === 'flex-end') return 'items-end';
      }

      // Text alignment
      if (prop === 'text-align') {
        if (val === 'center') return 'text-center';
        if (val === 'right') return 'text-right';
        if (val === 'left') return 'text-left';
      }

      // Font weight
      if (prop === 'font-weight') {
        if (val === 'bold' || val === '700') return 'font-bold';
        if (val === '600' || val === 'semibold') return 'font-semibold';
        if (val === '500' || val === 'medium') return 'font-medium';
        if (val === 'normal' || val === '400') return 'font-normal';
      }

      // Border radius
      if (prop === 'border-radius') {
        if (val.includes('50%') || val.includes('9999px')) return 'rounded-full';
        if (val.includes('8px') || val.includes('0.5rem')) return 'rounded-lg';
        if (val.includes('12px') || val.includes('0.75rem')) return 'rounded-xl';
        if (val.includes('4px') || val.includes('0.25rem')) return 'rounded-md';
        return 'rounded';
      }

      // Padding
      if (prop === 'padding') {
        if (val === '0') return 'p-0';
        if (val.includes('16px') || val === '1rem') return 'p-4';
        if (val.includes('24px') || val === '1.5rem') return 'p-6';
        if (val.includes('32px') || val === '2rem') return 'p-8';
        return 'p-4';
      }

      // Margin
      if (prop === 'margin') {
        if (val === '0 auto' || val === 'auto') return 'mx-auto';
        if (val.includes('16px')) return 'm-4';
        if (val.includes('24px')) return 'm-6';
      }

      // Gap
      if (prop === 'gap') {
        if (val.includes('16px') || val === '1rem') return 'gap-4';
        if (val.includes('24px') || val === '1.5rem') return 'gap-6';
        if (val.includes('32px') || val === '2rem') return 'gap-8';
      }

      return '';
    };

    // Transform style={{...}} in JSX to Tailwind className attributes
    for (const comp of components) {
      log('info', 'tailwind', `Converting styles for component: ${comp.name}`);

      let jsx = comp.jsxCode;

      // Extract style={{...}} and replace with Tailwind classes
      jsx = jsx.replace(/style=\{\{([^}]+)\}\}/g, (_, styleBody) => {
        const twClasses: string[] = [];
        try {
          const pairs = styleBody.split(',');
          for (const pair of pairs) {
            const [k, v] = pair.split(':');
            if (k && v) {
              const cleanK = k.replace(/['"]/g, '').trim();
              const cleanV = v.replace(/['"]/g, '').trim();
              const tw = cssPropertyToTailwind(cleanK, cleanV);
              if (tw) twClasses.push(tw);
            }
          }
        } catch {
          // ignore
        }

        if (twClasses.length > 0) {
          return `className="${twClasses.join(' ')}"`;
        }
        return '';
      });

      // Enhance component JSX with default container & responsive layout classes if absent
      if (!jsx.includes('className=')) {
        if (comp.category === 'Navbar') {
          jsx = jsx.replace(/^(<header|<nav)/i, '$1 className="w-full bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between shadow-sm"');
        } else if (comp.category === 'Footer') {
          jsx = jsx.replace(/^<footer/i, '<footer className="w-full bg-gray-900 text-gray-300 py-12 px-6 border-t border-gray-800"');
        } else if (comp.category === 'Hero') {
          jsx = jsx.replace(/^<section/i, '<section className="relative w-full py-20 px-6 max-w-7xl mx-auto flex flex-col items-center text-center space-y-6"');
        } else if (comp.category === 'Cards') {
          jsx = jsx.replace(/^<div/i, '<div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-100 dark:border-gray-700 hover:shadow-lg transition-all duration-200"');
        }
      }

      comp.jsxCode = jsx;
      comp.tailwindClasses = 'flex flex-col border rounded-lg p-4';
    }

    updateProgress({
      currentStage: 'converting_tailwind',
      detectedComponents: Array.from(detectedComponentsMap.values()),
    });

    log('success', 'tailwind', `Tailwind CSS conversion completed successfully for all components.`);
  },
};
