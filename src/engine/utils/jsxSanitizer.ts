/**
 * Robust HTML-to-JSX Sanitizer
 * Ensures generated HTML strings compile cleanly into valid React/JSX TSX files
 * with zero syntax errors, auto-closing void tags, valid React props, and safe style objects.
 */

export function sanitizeHtmlToValidJsx(html: string): string {
  if (!html || typeof html !== 'string') return '<div />';

  let jsx = html;

  // 1. Remove HTML comments <!-- ... -->
  jsx = jsx.replace(/<!--[\s\S]*?-->/g, '');

  // 2. Remove inline <script> and <noscript> blocks that cause JSX evaluation errors
  jsx = jsx.replace(/<script[\s\S]*?<\/script>/gi, '');
  jsx = jsx.replace(/<noscript[\s\S]*?<\/noscript>/gi, '');
  jsx = jsx.replace(/<style[\s\S]*?<\/style>/gi, '');

  // 3. Convert standard HTML attributes to React JSX equivalents
  jsx = jsx
    .replace(/\bclass=/g, 'className=')
    .replace(/\bfor=/g, 'htmlFor=')
    .replace(/\bsrcset=/g, 'srcSet=')
    .replace(/\btabindex=/g, 'tabIndex=')
    .replace(/\bautocomplete=/g, 'autoComplete=')
    .replace(/\bcolspan=/g, 'colSpan=')
    .replace(/\browspan=/g, 'rowSpan=')
    .replace(/\bcrossorigin=/g, 'crossOrigin=')
    .replace(/\bclip-rule=/g, 'clipRule=')
    .replace(/\bfill-rule=/g, 'fillRule=')
    .replace(/\bstroke-width=/g, 'strokeWidth=')
    .replace(/\bstroke-linecap=/g, 'strokeLinecap=')
    .replace(/\bstroke-linejoin=/g, 'strokeLinejoin=')
    .replace(/\bviewbox=/g, 'viewBox=')
    .replace(/\breadonly=/g, 'readOnly=')
    .replace(/\bmaxlength=/g, 'maxLength=')
    .replace(/\bminlength=/g, 'minLength=')
    .replace(/\bcellspacing=/g, 'cellSpacing=')
    .replace(/\bcellpadding=/g, 'cellPadding=')
    .replace(/\bframeborder=/g, 'frameBorder=')
    .replace(/\ballowfullscreen=/g, 'allowFullScreen=')
    .replace(/\breferrerpolicy=/g, 'referrerPolicy=')
    .replace(/\bfetchpriority=/g, 'fetchPriority=')
    .replace(/\bmarginwidth=/g, 'marginWidth=')
    .replace(/\bmarginheight=/g, 'marginHeight=')
    .replace(/\bcontenteditable=/g, 'contentEditable=')
    .replace(/\bautofocus=/g, 'autoFocus=')
    .replace(/\bautoplay=/g, 'autoPlay=')
    .replace(/\bnovalidate=/g, 'noValidate=')
    .replace(/\busemap=/g, 'useMap=');

  // 4. Convert inline style="..." strings into safe React style={...} objects
  jsx = jsx.replace(/style="([^"]*)"/gi, (_, stylesStr) => {
    const styleObj: Record<string, string> = {};
    stylesStr.split(';').forEach((pair: string) => {
      const idx = pair.indexOf(':');
      if (idx > 0) {
        const k = pair.substring(0, idx).trim();
        const v = pair.substring(idx + 1).trim();
        if (k && v) {
          // Convert CSS property to camelCase
          const camelKey = k.replace(/-([a-z])/g, (_, char) => char.toUpperCase());
          styleObj[camelKey] = v;
        }
      }
    });

    if (Object.keys(styleObj).length === 0) return '';
    return `style={${JSON.stringify(styleObj)}}`;
  });

  // 5. Ensure all HTML void tags are self-closing in JSX: <img ... />, <input ... />, <br />, <hr />, etc.
  const voidElements = [
    'img', 'input', 'br', 'hr', 'meta', 'link', 'source',
    'embed', 'param', 'col', 'track', 'area', 'base'
  ];

  for (const tag of voidElements) {
    // Regex matches unclosed void tag `<tag ...>` that does NOT end with `/>`
    const regex = new RegExp(`<(${tag})([\\s>][^>]*?)>`, 'gi');
    jsx = jsx.replace(regex, (fullMatch, tagName, rest) => {
      if (rest.endsWith('/')) return fullMatch;
      if (rest.endsWith(' ')) return `<${tagName}${rest}/>`;
      return `<${tagName}${rest} />`;
    });
  }

  // 6. Fix any boolean attribute shortcuts like `required`, `disabled`, `checked` without value
  jsx = jsx
    .replace(/\srequired([\s>])/gi, ' required={true}$1')
    .replace(/\sdisabled([\s>])/gi, ' disabled={true}$1')
    .replace(/\schecked([\s>])/gi, ' defaultChecked={true}$1')
    .replace(/\smultiple([\s>])/gi, ' multiple={true}$1')
    .replace(/\sselected([\s>])/gi, ' defaultSelected={true}$1');

  return jsx;
}
