---
name: ai-ready-audit
description: "Audits and fixes how ChatGPT, Claude, Perplexity and Google AI can crawl and cite a site: AI bot access, llms.txt, server-rendered content, Product schema. Use for GEO, AEO or AI search work."
license: MIT
metadata:
  author: Ahmad Zia (https://www.ahmadzia.com)
  version: "0.1.0"
  companion-cli: ai-ready-audit
---

# AI search readiness

Make a site easy for AI systems to crawl, understand and cite. Work through access first (nothing else matters if bots are blocked), then content, then structured data.

## Step 1: Audit

If Node.js 18+ is available, audit the home page and one key page (a product, service or article):

```bash
npx ai-ready-audit@latest https://example.com https://example.com/products/top-seller
```

Without a shell, fetch the pages yourself and check the same things using the checklist in Step 2.

If you are working inside the site's code instead of a live URL, read the framework config, `public/robots.txt`, layout or head components, and product templates directly.

## Step 2: What to check and why

1. **Search crawlers must be allowed.** In robots.txt, these must not be disallowed: `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Googlebot`, `Bingbot`. ChatGPT search also leans on Bing's index, so Bing access and Bing Webmaster Tools matter.
2. **Training crawlers are a choice.** `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `meta-externalagent` collect training data. Blocking them does not remove the site from AI search. Ask the owner what they want; do not change these without asking.
3. **Firewalls.** Cloudflare's "Block AI bots" setting, bot fight modes and security plugins often block search bots too. If AI crawler requests get 403 or a challenge, tell the owner where to change it.
4. **Content in the HTML.** AI crawlers mostly do not run JavaScript. If the raw HTML has under about 150 words, the site needs server rendering or static generation for key pages.
5. **llms.txt.** A markdown file at `/llms.txt` with the site name, a one-line summary and links to key pages.
6. **Sitemap.** `/sitemap.xml` listed in robots.txt, submitted to Google Search Console and Bing Webmaster Tools.
7. **Meta.** Unique title, meta description, canonical on the same host that is actually served, `<html lang>`, Open Graph tags.
8. **Structured data.** Valid JSON-LD. Home: Organization or OnlineStore (or Person for a personal brand) with `sameAs`. Product pages: Product with complete Offer. Articles: Article with author. FAQ content: FAQPage.

## Step 3: Fix

Use the templates in [references/templates.md](references/templates.md). Rules:

- Edit the framework's real source of truth (for example `public/robots.txt`, a `robots.ts` route, the layout component, the product template), not generated output.
- Generate JSON-LD from the same data the page displays (product price, stock), so it can never disagree with the visible page. Never invent ratings, reviews, prices or awards.
- Keep `sameAs` to profiles the owner actually controls.
- For llms.txt, write a real summary of the business in plain language and link the pages a customer or AI agent most needs: top categories or products, shipping, returns, contact, about.

## Step 4: Verify and report

Re-run the audit and report the before and after score. Then list what the owner must do outside the code: firewall settings, submitting the sitemap to Google Search Console and Bing Webmaster Tools, and (optional) IndexNow for faster Bing updates.

Be honest about expectations: these fixes make a site eligible and easy to cite. They do not guarantee AI systems will mention it. Brand mentions on other sites, reviews and original content still drive selection.
