/* Text with math in it -> HTML.
   Everything is escaped first and only our own tags are added back, so this is
   also what renders the tutor's replies. */
(function (root) {
  'use strict';
  const FB = root.FB;

  const cache = new Map();
  /** One TeX expression -> HTML string. Bad TeX shows as its own source, never as an exception. */
  FB.tex = function (src, display) {
    const key = (display ? 'D' : 'I') + src;
    if (cache.has(key)) return cache.get(key);
    let html;
    try {
      html = root.katex.renderToString(src, {
        displayMode: !!display, throwOnError: false, strict: 'ignore', trust: false, output: 'htmlAndMathml',
      });
    } catch (e) {
      html = `<code>${FB.esc(src)}</code>`;
    }
    if (cache.size > 4000) cache.clear();
    cache.set(key, html);
    return html;
  };

  function inline(t) {
    return FB.esc(t.replace(/'/g, '’').replace(/(^|[\s(\[—–])"/g, '$1“').replace(/"/g, '”'))
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  }

  /** Inline only: $math$, **bold**, *emphasis*, `code`. */
  FB.mdi = function (src) {
    const parts = String(src).split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g);
    // Protect math behind placeholders so bold can wrap around it.
    const math = [];
    const short = [];
    const text = parts.map((p, i) => {
      if (i % 2) {
        short.push(p.length < 26);
        const disp = p.startsWith('$$');
        math.push(FB.tex(disp ? p.slice(2, -2) : p.slice(1, -1), disp));
        return `\u0001${math.length - 1}\u0002`;
      }
      return p;
    }).join('');
    // Punctuation stays on the same line as the math before it.
    return inline(text).replace(/\u0001(\d+)\u0002([.,;:?!)’”]+)?/g, (_, n, end) => end && short[n] ? `<span class="nb">${math[n]}${end}</span>` : math[n] + (end || ''));
  };

  /** Blocks: blank line = paragraph, "- " = list, "1. " = numbered list, a lone $$...$$ = display. */
  FB.md = function (src) {
    // Models often answer with \( \) and \[ \]; accept those delimiters too.
    const norm = String(src).replace(/\r/g, '')
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `\n\n$$${m.trim()}$$\n\n`)
      .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`);
    const blocks = norm.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    return blocks.map(b => {
      const lines = b.split('\n');
      if (/^\$\$[\s\S]+\$\$$/.test(b) && b.indexOf('$$', 2) === b.length - 2) return `<div class="eq">${FB.tex(b.slice(2, -2).trim(), true)}</div>`;
      if (/^#{1,4}\s/.test(b) && lines.length === 1) return `<h4>${FB.mdi(b.replace(/^#+\s*/, ''))}</h4>`;
      if (lines.every(l => /^\s*[-•]\s+/.test(l))) return '<ul>' + lines.map(l => `<li>${FB.mdi(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('') + '</ul>';
      if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) return '<ol>' + lines.map(l => `<li>${FB.mdi(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>';
      return `<p>${FB.mdi(lines.join(' '))}</p>`;
    }).join('');
  };

  /** Element wrappers. */
  FB.p = (src, tag = 'div') => FB.h(tag + (tag === 'div' ? '.md' : ''), { html: FB.md(src) });
  FB.i = (src, tag = 'span') => FB.h(tag, { html: FB.mdi(src) });
})(typeof globalThis !== 'undefined' ? globalThis : this);
