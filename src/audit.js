import { parseRobots, isAllowed, groupFor, aiPreferences } from './robots.js';
import { AI_BOTS, FIREWALL_TEST_AGENTS } from './bots.js';
import { getTitle, getMeta, getLinks, getLang, countTag, getJsonLd, typesOf, visibleText } from './html.js';

export const USER_AGENT = 'ai-ready-audit/0.1 (+https://www.ahmadzia.com/tools/ai-ready-audit)';

async function get(url, { ua = USER_AGENT, timeoutMs = 15000 } = {}) {
  const res = await fetch(url, { headers: { 'user-agent': ua, accept: 'text/html,application/xhtml+xml,text/plain,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  return { status: res.status, headers: res.headers, text: text.slice(0, 5_000_000), url: res.url || url };
}

const PRODUCT_HINTS = /(add[\s-]to[\s-](cart|bag|basket)|buy now|in stock|out of stock|og:type"?\s+content="product|product:price)/i;

/**
 * Audit one page (usually the home page or a product page) plus site-level files.
 * Returns { target, findings, passes, notes, categories }
 */
export async function audit(inputUrl, { timeoutMs = 15000, firewallTest = true, log = () => {} } = {}) {
  let url = /^https?:\/\//i.test(inputUrl) ? inputUrl : 'https://' + inputUrl;
  const findings = [];
  const passes = [];
  const notes = [];
  const add = (category, severity, title, fix, evidence) => findings.push({ category, severity, title, fix, evidence });
  const pass = (category, title) => passes.push({ category, title });

  log(`Fetching ${url}`);
  const page = await get(url, { timeoutMs });
  url = page.url;
  const origin = new URL(url).origin;
  const path = new URL(url).pathname || '/';
  if (page.status >= 400) {
    add('access', 'critical', `Page returned HTTP ${page.status} to a normal request`, 'Make sure the page is public and returns 200.');
  }

  // ---------- robots.txt ----------
  let robots = null;
  try {
    const r = await get(`${origin}/robots.txt`, { timeoutMs });
    if (r.status === 200 && !/<html/i.test(r.text.slice(0, 300))) robots = parseRobots(r.text);
  } catch { /* ignore */ }

  if (!robots) {
    add('access', 'low', 'No robots.txt found', 'Add a robots.txt that allows AI search crawlers and lists your sitemap. Without it, crawlers assume everything is allowed, which is fine, but you lose the Sitemap hint.');
  } else {
    const blockedSearch = [];
    const blockedUser = [];
    const blockedTraining = [];
    for (const bot of AI_BOTS) {
      if (!isAllowed(robots, bot.token, path)) {
        if (bot.kind === 'search') blockedSearch.push(bot);
        else if (bot.kind === 'user') blockedUser.push(bot);
        else blockedTraining.push(bot);
      }
    }
    if (blockedSearch.length) {
      add('access', 'critical', `robots.txt blocks AI search crawlers: ${blockedSearch.map((b) => b.token).join(', ')}`,
        'These bots build the index that ChatGPT, Claude, Perplexity and Google AI answers cite. Add "User-agent: <bot>" + "Allow: /" groups for them, or remove the blanket Disallow.',
        blockedSearch.map((b) => b.owner).join('; '));
    } else pass('access', 'robots.txt lets AI search crawlers in');
    if (blockedUser.length) {
      const ignores = blockedUser.filter((b) => b.userTriggered).map((b) => b.token);
      add('access', 'high', `robots.txt blocks AI browsing agents: ${blockedUser.map((b) => b.token).join(', ')}`,
        `These agents fetch your page when a user pastes your link or asks about you. Allow them unless you have a reason not to.${ignores.length ? ` Note: the operators say robots.txt may not apply to ${ignores.join(' and ')} for pages a person asks for, so this rule may not even work; use your firewall if you really want them out.` : ''}`);
    }
    const ap = aiPreferences(robots, path);
    const stated = Object.entries(ap.contentUsage).map(([k, v]) => `${k}=${v}`);
    if (stated.length) notes.push(`robots.txt states AI usage preferences (IETF aipref draft): ${stated.join(', ')}.${ap.contentUsage.search === 'n' ? ' search=n asks AI search not to use your pages: that can keep you out of AI answers.' : ''}`);
    if (ap.trainingToken) notes.push(`robots.txt uses the __usage_ai-training token: AI training ${ap.trainingToken} for this page (Google says it intends to honour this signal from early 2027).`);
    if (!stated.length && !ap.trainingToken && blockedTraining.length) notes.push('You block training crawlers one by one. The IETF is standardising one machine-readable preference instead (Content-Usage: train-ai=n in robots.txt or as an HTTP header); it is still a draft, so keep the per-bot rules as well.');
    if (blockedTraining.length) {
      notes.push(`Training crawlers blocked by robots.txt (your choice, does not affect AI search): ${blockedTraining.map((b) => b.token).join(', ')}.`);
    }
    const wildcard = groupFor(robots, 'SomeUnknownBot');
    if (wildcard.rules.some((r) => !r.allow && r.path === '/')) {
      notes.push('robots.txt disallows everything for "*". Only bots with their own Allow group can read the site.');
    }
  }

  // ---------- firewall / WAF test ----------
  if (firewallTest && page.status < 400) {
    const blocked = [];
    for (const a of FIREWALL_TEST_AGENTS) {
      try {
        const r = await get(url, { ua: a.ua, timeoutMs });
        if (r.status === 403 || r.status === 401 || r.status === 429 || r.status === 503 || /cf-challenge|challenge-platform|captcha/i.test(r.text.slice(0, 20000))) {
          blocked.push(`${a.token} (HTTP ${r.status})`);
        }
      } catch { /* ignore */ }
    }
    if (blocked.length) {
      add('access', 'high', `Your server or CDN rejects requests that identify as AI crawlers: ${blocked.join(', ')}`,
        'Check Cloudflare (Security > Bots, "Block AI bots"), Vercel firewall or your security plugin. Allow verified AI search bots. Note: real bots come from published IP ranges, so confirm in your server logs.');
    } else pass('access', 'Server answers AI crawler user agents normally');
  }

  // ---------- noindex / noai ----------
  const meta = getMeta(page.text);
  const robotsMeta = `${meta.robots || ''} ${page.headers.get('x-robots-tag') || ''}`.toLowerCase();
  if (/noindex/.test(robotsMeta)) add('access', 'critical', 'Page is marked noindex', 'Remove noindex from the robots meta tag or X-Robots-Tag header if you want this page found.');
  if (/\bnoai\b|noimageai/.test(robotsMeta)) notes.push('Page uses noai/noimageai directives. These are not standard and most AI systems ignore them; the IETF aipref Content-Usage header (still a draft) is the emerging standard way.');
  const cu = page.headers.get('content-usage');
  if (cu) notes.push(`Page sends Content-Usage: ${cu} (IETF aipref draft).`);

  // ---------- llms.txt ----------
  try {
    const l = await get(`${origin}/llms.txt`, { timeoutMs });
    if (l.status === 200 && !/<html|<!doctype/i.test(l.text.slice(0, 300)) && l.text.trim().length > 20) {
      const hasH1 = /^#\s+\S/m.test(l.text);
      const links = (l.text.match(/\[[^\]]+\]\([^)]+\)/g) || []).length;
      if (!hasH1) add('content', 'low', 'llms.txt exists but does not start with a "# Site name" heading', 'Follow the llms.txt format: an H1 with the site name, a > summary line, then sections of markdown links.');
      else if (!links) add('content', 'low', 'llms.txt has no markdown links to your key pages', 'List your most important pages as [Title](url): description lines so AI agents can find them quickly.');
      else pass('content', `llms.txt present with ${links} link(s)`);
    } else {
      add('content', 'medium', 'No llms.txt file', 'Add /llms.txt: a short markdown guide to your site (name, one-line summary, links to key pages, products and policies). It costs nothing and helps AI agents. For Astro sites, see the astro-ai-ready package.');
    }
  } catch { /* ignore */ }

  // ---------- sitemap ----------
  const sitemapUrls = robots?.sitemaps?.length ? robots.sitemaps : [`${origin}/sitemap.xml`, `${origin}/sitemap-index.xml`, `${origin}/sitemap_index.xml`];
  let sitemapOk = false;
  for (const s of sitemapUrls.slice(0, 3)) {
    try {
      const r = await get(s, { timeoutMs });
      if (r.status === 200 && /<(urlset|sitemapindex)\b/i.test(r.text)) { sitemapOk = true; break; }
    } catch { /* ignore */ }
  }
  if (sitemapOk) pass('access', 'XML sitemap found');
  else add('access', 'medium', 'No XML sitemap found', 'Publish /sitemap.xml and list it in robots.txt with a "Sitemap:" line. Submit it to Bing Webmaster Tools too, since ChatGPT search leans on Bing.');

  // ---------- server-rendered content ----------
  const text = visibleText(page.text);
  const words = text ? text.split(' ').length : 0;
  if (words < 50) {
    add('content', 'critical', `Only ${words} words of text in the raw HTML`, 'Most AI crawlers do not run JavaScript, so they see an empty page. Use server-side rendering or static generation (Next.js, Astro, Nuxt), or prerender key pages.');
  } else if (words < 150) {
    add('content', 'medium', `Thin raw HTML: ${words} words before JavaScript runs`, 'Make sure product descriptions, prices and key copy are in the server HTML, not loaded later by JavaScript.');
  } else pass('content', `${words} words readable without JavaScript`);

  // ---------- head tags ----------
  const title = getTitle(page.text);
  if (!title) add('meta', 'high', 'Missing <title>', 'Add a unique, descriptive title (about 50 to 60 characters).');
  else if (title.length > 70) add('meta', 'low', `Title is long (${title.length} characters)`, 'Keep titles under about 60 characters so they are not cut off.');
  else pass('meta', 'Title present');
  const desc = meta.description;
  if (!desc) add('meta', 'medium', 'Missing meta description', 'Add a 120 to 160 character description. AI answers and search snippets often reuse it.');
  else pass('meta', 'Meta description present');
  const canonical = getLinks(page.text).find((l) => l.rel.split(/\s+/).includes('canonical'));
  if (!canonical) add('meta', 'low', 'No canonical link', 'Add <link rel="canonical" href="..."> so duplicates (www vs non-www, tracking parameters) consolidate to one URL.');
  else {
    try {
      const c = new URL(canonical.href, url);
      if (c.host !== new URL(url).host) add('meta', 'medium', `Canonical points to a different host (${c.host})`, 'Make sure the canonical URL uses the same host you actually serve (watch www vs non-www).');
      else pass('meta', 'Canonical link present');
    } catch { add('meta', 'low', 'Canonical link has an invalid URL', 'Fix the href of the canonical link.'); }
  }
  if (!getLang(page.text)) add('meta', 'low', 'No lang attribute on <html>', 'Add <html lang="en"> (or your language) so AI systems know the content language.');
  const h1 = countTag(page.text, 'h1');
  if (h1 === 0) add('content', 'medium', 'No <h1> heading in the HTML', 'Give each page one clear H1 that says what the page is about.');
  else if (h1 > 1) add('content', 'low', `${h1} <h1> headings`, 'Use one H1 per page and H2/H3 for sections.');
  else pass('content', 'One H1 heading');
  const og = ['og:title', 'og:description', 'og:image'].filter((k) => !meta[k]);
  if (og.length) add('meta', 'low', `Missing Open Graph tags: ${og.join(', ')}`, 'Add Open Graph tags so links shared in chats, social apps and AI tools show a proper preview.');
  else pass('meta', 'Open Graph tags present');

  // ---------- structured data ----------
  const ld = getJsonLd(page.text);
  for (const e of ld.errors) add('schema', 'high', 'Invalid JSON-LD', 'Fix the JSON syntax. Invalid blocks are ignored completely.', e);
  const types = new Set(ld.items.flatMap(typesOf));
  if (!ld.blocks) {
    add('schema', 'high', 'No JSON-LD structured data', 'Add schema.org JSON-LD. At minimum Organization (or Person) and WebSite on the home page, and Product with Offer on product pages.');
  } else {
    pass('schema', `JSON-LD found: ${[...types].join(', ') || 'no @type'}`);
    const isHome = path === '/' || path === '';
    if (isHome && !['Organization', 'OnlineStore', 'Store', 'LocalBusiness', 'Person', 'Corporation'].some((t) => types.has(t))) {
      add('schema', 'medium', 'Home page has no Organization, Store or Person schema', 'Describe who runs the site with Organization (or OnlineStore / Person), including name, url, logo and sameAs links to your social and marketplace profiles.');
    }
    const org = ld.items.find((n) => typesOf(n).some((t) => ['Organization', 'OnlineStore', 'Store', 'LocalBusiness', 'Person', 'Corporation'].includes(t)));
    if (org && !org.sameAs) add('schema', 'low', `${typesOf(org)[0]} schema has no sameAs links`, 'Add sameAs links (LinkedIn, Instagram, Amazon or Daraz store, Wikidata) so AI systems can connect your brand across the web.');
  }

  const looksLikeProduct = PRODUCT_HINTS.test(page.text) || (meta['og:type'] || '').toLowerCase() === 'product';
  const products = ld.items.filter((n) => typesOf(n).includes('Product') || typesOf(n).includes('ProductGroup'));
  if (looksLikeProduct && !products.length) {
    add('schema', 'high', 'Looks like a product page but has no Product schema', 'Add Product JSON-LD with name, image, description, brand, sku or gtin, and offers (price, priceCurrency, availability). AI shopping answers rely on it.');
  }
  for (const p of products) {
    const name = p.name || 'Product';
    const offers = Array.isArray(p.offers) ? p.offers[0] : p.offers;
    const missing = [];
    if (!p.name) missing.push('name');
    if (!p.image) missing.push('image');
    if (!p.description) missing.push('description');
    if (!p.brand) missing.push('brand');
    if (!p.sku && !p.gtin && !p.gtin13 && !p.gtin12 && !p.gtin8 && !p.mpn) missing.push('sku or gtin');
    if (!offers) missing.push('offers');
    else {
      if (offers.price === undefined && offers.lowPrice === undefined) missing.push('offers.price');
      if (!offers.priceCurrency) missing.push('offers.priceCurrency');
      if (!offers.availability) missing.push('offers.availability');
    }
    if (missing.length) add('schema', missing.some((m) => m.startsWith('offers')) ? 'high' : 'medium', `Product schema for "${name}" is missing: ${missing.join(', ')}`, 'Complete these fields. Price, currency and availability are what AI shopping results show.');
    else pass('schema', `Product schema for "${name}" is complete`);
    if (!p.aggregateRating && !p.review) notes.push(`"${name}" has no aggregateRating or review in schema. Add them if you show real reviews on the page.`);
  }
  if (types.has('FAQPage')) pass('schema', 'FAQPage schema present');
  else notes.push('No FAQPage schema. If the page answers common questions, mark them up; AI answers often quote FAQ content.');

  return { target: url, findings, passes, notes };
}
