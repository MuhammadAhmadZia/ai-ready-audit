import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { audit } from '../src/audit.js';

function serve(handler) {
  return new Promise((resolve) => {
    const s = http.createServer(handler).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${s.address().port}`, close: () => new Promise((r) => s.close(r)) }));
  });
}

const goodProductPage = (origin) => `<!doctype html><html lang="en"><head>
<title>Hand-knit wool scarf | Crochery</title>
<meta name="description" content="A soft hand-knit wool scarf made in Lahore. Ships worldwide in 5 days.">
<link rel="canonical" href="${origin}/products/scarf">
<meta property="og:title" content="Wool scarf"><meta property="og:description" content="Soft scarf"><meta property="og:image" content="${origin}/s.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Wool scarf","image":"${origin}/s.jpg","description":"Soft","brand":{"@type":"Brand","name":"Crochery"},"sku":"SC-1","offers":{"@type":"Offer","price":"25.00","priceCurrency":"USD","availability":"https://schema.org/InStock"}}</script>
</head><body><h1>Wool scarf</h1><p>${'Warm and soft hand-knit scarf made from merino wool. '.repeat(30)}</p><button>Add to cart</button></body></html>`;

test('healthy product page scores well', async () => {
  const srv = await serve((req, res) => {
    const host = `http://${req.headers.host}`;
    if (req.url === '/robots.txt') return res.end(`User-agent: *\nAllow: /\nUser-agent: GPTBot\nDisallow: /\nSitemap: ${host}/sitemap.xml`);
    if (req.url === '/sitemap.xml') return res.end('<?xml version="1.0"?><urlset></urlset>');
    if (req.url === '/llms.txt') return res.end('# Crochery\n> Handmade crochet.\n\n## Products\n- [Scarf](/products/scarf): wool scarf\n');
    res.setHeader('content-type', 'text/html');
    res.end(goodProductPage(host));
  });
  try {
    const r = await audit(`${srv.url}/products/scarf`);
    assert.deepEqual(r.findings, []);
    assert.ok(r.notes.some((n) => n.includes('GPTBot')), 'training block is a note, not a finding');
    assert.ok(r.passes.some((p) => p.title.includes('Product schema')));
  } finally { await srv.close(); }
});

test('SPA shell blocked for AI search with broken product data', async () => {
  const srv = await serve((req, res) => {
    if (req.url === '/robots.txt') return res.end('User-agent: *\nDisallow: /\n');
    if (/OAI-SearchBot/.test(req.headers['user-agent'] || '')) { res.statusCode = 403; return res.end('blocked'); }
    if (req.url !== '/') { res.statusCode = 404; return res.end(); }
    res.end(`<html><head><title>Shop</title><script type="application/ld+json">{"@type":"Product","name":"Mug","offers":{"@type":"Offer"}}</script><script type="application/ld+json">{bad json}</script></head><body><div id="root"></div><script src="/app.js"></script>add to cart</body></html>`);
  });
  try {
    const r = await audit(srv.url + '/');
    const titles = r.findings.map((f) => `${f.severity}: ${f.title}`).join('\n');
    assert.match(titles, /critical: robots.txt blocks AI search crawlers/);
    assert.match(titles, /high: Your server or CDN rejects .*OAI-SearchBot/);
    assert.match(titles, /critical: Only \d+ words/);
    assert.match(titles, /high: Invalid JSON-LD/);
    assert.match(titles, /Product schema for "Mug" is missing: .*offers.price/);
    assert.match(titles, /No llms.txt/);
    assert.match(titles, /No XML sitemap/);
  } finally { await srv.close(); }
});
