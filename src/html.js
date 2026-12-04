// Small, dependency-free HTML helpers. Good enough for auditing <head> tags and JSON-LD.

const decode = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');

function attr(tag, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : null;
}

export function getTitle(html) {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decode(m[1]).trim() : null;
}

export function getMeta(html) {
  const out = {};
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const key = (attr(m[0], 'name') || attr(m[0], 'property') || '').toLowerCase();
    const content = attr(m[0], 'content');
    if (key && content !== null && !(key in out)) out[key] = content;
  }
  return out;
}

export function getLinks(html) {
  const out = [];
  const re = /<link\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    out.push({ rel: (attr(m[0], 'rel') || '').toLowerCase(), href: attr(m[0], 'href'), type: attr(m[0], 'type') });
  }
  return out;
}

export function getLang(html) {
  const m = /<html\b[^>]*>/i.exec(html);
  return m ? attr(m[0], 'lang') : null;
}

export function countTag(html, tag) {
  return (html.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length;
}

/** Parse every JSON-LD block. Returns { items: [...flattened nodes], errors: [...] } */
export function getJsonLd(html) {
  const items = [];
  const errors = [];
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  let i = 0;
  while ((m = re.exec(html)) !== null) {
    i++;
    try {
      const data = JSON.parse(m[1].trim());
      flatten(data, items);
    } catch (e) {
      errors.push(`JSON-LD block ${i}: ${e.message}`);
    }
  }
  return { items, errors, blocks: i };
}

function flatten(node, out) {
  if (Array.isArray(node)) return node.forEach((n) => flatten(n, out));
  if (!node || typeof node !== 'object') return;
  if (node['@graph']) flatten(node['@graph'], out);
  if (node['@type']) out.push(node);
}

export function typesOf(node) {
  const t = node['@type'];
  return (Array.isArray(t) ? t : [t]).map(String);
}

/** Visible text length after removing scripts, styles, svg, noscript and tags. */
export function visibleText(html) {
  const body = (/<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html) || [null, html])[1];
  return decode(body
    .replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}
