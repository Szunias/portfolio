/** Markup enhancement passes. build.cjs owns their order and page/static scope.
 * Preserve that order: later passes consume attributes introduced by earlier ones.
 */
const { EMPTY_INLINE_SCRIPT_PATTERN, hasAttr } = require('./html-utils.cjs');

function enhanceExternalLinkSafety(html) {
  return html.replace(/<a\b([^>]*\btarget=(["'])_blank\2[^>]*)>/gi, (match, attrs) => {
    const rel = attrs.match(/\brel=(["'])(.*?)\1/i);
    if (!rel) return `<a${attrs} rel="noopener noreferrer">`;

    const tokens = rel[2].split(/\s+/).filter(Boolean);
    for (const token of ['noopener', 'noreferrer']) {
      if (!tokens.some(existing => existing.toLowerCase() === token)) tokens.push(token);
    }
    const nextRel = `rel=${rel[1]}${tokens.join(' ')}${rel[1]}`;
    return `<a${attrs.replace(rel[0], nextRel)}>`;
  });
}

function enhanceIframeAccessibility(html) {
  return html.replace(/<iframe\b([^>]*)>/gi, (match, attrs) => {
    let next = attrs;
    if (!hasAttr(next, 'loading')) next = ` loading="lazy"${next}`;
    if (!hasAttr(next, 'title')) next = ` title="Embedded content"${next}`;
    return `<iframe${next}>`;
  });
}

/** A picture with alt="" is decoration; say so explicitly in one place. */
function markDecorativeImages(html) {
  return html.replace(/<img\b(?=[^>]*\balt="")(?![^>]*\baria-hidden=)/gi, '<img aria-hidden="true"');
}

function enhanceImageAccessibility(html) {
  let imageIndex = 0;
  return html.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
    let next = attrs;
    const isFirstImage = imageIndex === 0;
    imageIndex += 1;
    if (!hasAttr(next, 'alt')) next = ` alt=""${next}`;
    // An image the author marked fetchpriority="high" is above the fold, so it
    // is never deferred, wherever it sits in the document, and the page does not
    // unfold with an empty field.
    const isPriority = /\bfetchpriority\s*=\s*["']?high\b/i.test(next);
    if (!hasAttr(next, 'decoding')) next = ` decoding="${isPriority ? 'sync' : 'async'}"${next}`;
    if (!isFirstImage && !isPriority && !hasAttr(next, 'loading')) next = ` loading="lazy"${next}`;
    return `<img${next}>`;
  });
}

function enhanceDocumentBasics(html) {
  let output = html;
  output = output.replace(new RegExp(EMPTY_INLINE_SCRIPT_PATTERN, 'gi'), '');
  output = output.replace(/<html\b([^>]*)>/i, (match, attrs) => (
    hasAttr(attrs, 'lang') ? match : `<html lang="en"${attrs}>`
  ));
  if (!/<meta\b(?=[^>]*(?<![\w-])name=(["'])viewport\1)/i.test(output) && /<\/head>/i.test(output)) {
    output = output.replace(/<\/head>/i, '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n</head>');
  }
  return output;
}

function enhanceInlineSvgAccessibility(html) {
  // Preserve an authored focusable attribute instead of duplicating it.
  return html.replace(/<svg\b(?![^>]*\baria-hidden=)(?![^>]*\brole=)([^>]*)>/gi, (match, attrs) => {
    const focusable = /\bfocusable=/i.test(attrs) ? '' : ' focusable="false"';
    return `<svg aria-hidden="true"${focusable}${attrs}>`;
  });
}

function ensureNoindex(html) {
  const cleaned = html.replace(/<meta\b(?=[^>]*(?<![\w-])name=["']robots["'])[^>]*>\s*/gi, '');
  if (/<\/head>/i.test(html)) {
    return cleaned.replace(/<\/head>/i, '  <meta name="robots" content="noindex, nofollow">\n</head>');
  }
  return cleaned;
}

module.exports = {
  markDecorativeImages, enhanceExternalLinkSafety, enhanceIframeAccessibility,
  enhanceImageAccessibility, enhanceDocumentBasics, enhanceInlineSvgAccessibility, ensureNoindex,
};
