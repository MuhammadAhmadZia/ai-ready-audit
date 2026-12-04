# ai-ready-audit

<!-- badges -->
[![npm](https://img.shields.io/npm/v/ai-ready-audit?color=3a7a4e&label=npm)](https://www.npmjs.com/package/ai-ready-audit) [![CI](https://github.com/MuhammadAhmadZia/ai-ready-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/MuhammadAhmadZia/ai-ready-audit/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-0d2018)](LICENSE) [![Agent skill](https://img.shields.io/badge/agent%20skill-ai--ready--audit-c5dfc9)](skills/ai-ready-audit/SKILL.md) [![Guide](https://img.shields.io/badge/guide-ahmadzia.com-3a7a4e)](https://www.ahmadzia.com/tools/ai-ready-audit)

**Can ChatGPT, Claude, Perplexity and Google AI find, read and cite your website?** This CLI checks the things that decide it, in about ten seconds:

```bash
npx ai-ready-audit https://your-store.com
```

Built for online stores and small business sites, with extra checks for product pages.

## What it checks

| Area | Checks |
|---|---|
| **Crawler access** | robots.txt rules for 21 AI crawlers (checked against each operator's documentation, December 2026), split into search bots including Google Shopping's Storebot-Google (must allow), browsing agents such as ChatGPT-User and Google-Agent (should allow) and training bots (your choice). AI usage preferences in the IETF aipref format (`Content-Usage: train-ai=n` in robots.txt or as a header, and the `__usage_ai-training` token). Firewall or CDN rules that return 403 or a challenge to AI crawlers. `noindex` tags and headers. XML sitemap. |
| **Readable content** | How many words exist in the raw HTML before JavaScript runs. Most AI crawlers do not run JavaScript, so a React or Vite shell looks empty to them. `llms.txt` presence and format. H1 structure. |
| **Meta tags** | Title, meta description, canonical (including www vs non-www mismatch), `lang`, Open Graph. |
| **Structured data** | JSON-LD validity, Organization / OnlineStore / Person on the home page with `sameAs`, Product schema completeness (name, image, brand, sku or gtin, price, currency, availability), FAQPage. |

Training crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot and others) are reported as a note, not an error. Blocking them is a business decision and does not remove you from AI search. Blocking the search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, Bingbot) does.

## Usage

```bash
# home page and a product page in one run
npx ai-ready-audit https://your-store.com https://your-store.com/products/best-seller

# save a Markdown report for a client
npx ai-ready-audit https://your-store.com --md ai-readiness.md

# skip the firewall test
npx ai-ready-audit https://your-store.com --no-firewall

# CI: fail if any page scores under 80
npx ai-ready-audit https://staging.your-store.com --min-score 80
```

| Option | What it does |
|---|---|
| `--json` | Machine-readable output |
| `--md <file>` | Also write a Markdown report |
| `--no-firewall` | Do not request the page with AI crawler user agents |
| `--min-score <n>` | Exit code 1 if any page scores below `n` |

### From code

```js
import { audit, summarize } from 'ai-ready-audit';

const result = await audit('https://your-store.com');
console.log(summarize(result.findings).score);
```

## Good to know (December 2026)

- **ChatGPT-User and Google-Agent may ignore robots.txt** when a person asks for your page: OpenAI says robots.txt rules "may not apply" to user-initiated actions, and Google says its user-triggered fetchers generally ignore them. A robots.txt block on them may not work; the report says so.
- **Storebot-Google** is the crawler for every Google Shopping surface. Blocking it removes products from Shopping, so it is treated like a search crawler.
- **One standard training opt-out is coming.** The IETF AI Preferences working group is standardising `Content-Usage: train-ai=n` (robots.txt or HTTP header), and Google says it intends to honour a robots.txt `__usage_ai-training` group from early 2027. Both are drafts: the report shows what your site states, and suggests keeping per-bot rules meanwhile.

## Sustainable Development Goals

This tool supports **SDG target 8.3**: development-oriented policies that encourage the growth of micro, small and medium-sized enterprises. More shopping starts in AI assistants every month, and small stores are the ones most likely to be invisible there because of a default firewall setting or a JavaScript-only page. A free check that names the exact cause gives them the same access to AI discovery that large retailers pay agencies for. It also supports **target 9.c** (access to information and communications technology) indirectly, by keeping small businesses reachable through the new channels people use to find information online.

## About the firewall test

The tool requests your page three more times with the user agents of OAI-SearchBot, Claude-SearchBot and PerplexityBot. If those requests get a 403, 429, 503 or a challenge page while a normal request works, your CDN or security plugin is probably blocking AI search. Real crawlers also come from published IP ranges, and some firewalls allow them by IP, so confirm in your server logs before changing rules.

## Fixing what it finds

There is a matching agent skill, **ai-ready-audit**, with copy-ready robots.txt, llms.txt and JSON-LD templates. It lets Claude, ChatGPT, Codex or Cursor fix the issues for you:

```bash
npx skills add MuhammadAhmadZia/ai-ready-audit --skill ai-ready-audit
```

Using Astro? [astro-ai-ready](https://www.npmjs.com/package/astro-ai-ready) generates `llms.txt` and `llms-full.txt` from your built pages automatically.

## About

Built by [Ahmad Zia](https://www.ahmadzia.com), an AI and e-commerce consultant who helps stores get found in AI search. MIT licensed.

<!-- ahmadzia-links -->
## Guide, help and author

- **Full guide with examples and FAQs:** [www.ahmadzia.com/tools/ai-ready-audit](https://www.ahmadzia.com/tools/ai-ready-audit)
- **Background reading:** [AI visibility for online stores: what gets you cited](https://www.ahmadzia.com/blog/ai-visibility-llms-txt-ai-crawlers)
- **All 30 free tools and agent skills:** [ahmadzia.com/tools](https://www.ahmadzia.com/tools) · [ahmadzia.com/skills](https://www.ahmadzia.com/skills)
- **Want it set up, fixed or tuned for your store?** [Book a free call](https://www.ahmadzia.com/contact)

Built by **[Ahmad Zia](https://www.ahmadzia.com)** (Muhammad Ahmad Zia), an AI consultant for ecommerce since 2020 and green AI researcher at the University of Lahore. [Research](https://www.ahmadzia.com/research) · [Google Scholar](https://scholar.google.com/citations?user=sqjdX2EAAAAJ&hl=en) · [ORCID](https://orcid.org/0000-0002-3208-6246) · [LinkedIn](https://www.linkedin.com/in/muhammad-ahmadzia/) · [GitHub](https://github.com/MuhammadAhmadZia)
<!-- /ahmadzia-links -->

## More AI search and agent readiness tools

- [ai-traffic-insights](https://github.com/MuhammadAhmadZia/ai-traffic-insights): See what ChatGPT, Claude and Perplexity actually do on your site, from your own logs
- [agentic-commerce-readiness](https://github.com/MuhammadAhmadZia/agentic-commerce-readiness): Get your store ready for ChatGPT shopping and AI shopping agents
- [webmcp-store-tools](https://github.com/MuhammadAhmadZia/webmcp-store-tools): WebMCP tools for WooCommerce and headless stores, plus a checker for any WebMCP site
- [astro-ai-ready](https://github.com/MuhammadAhmadZia/astro-ai-ready): Generate llms.txt and llms-full.txt for any Astro site on every build
- [astro-seo-check](https://github.com/MuhammadAhmadZia/astro-seo-check): Catch SEO mistakes in Astro and static sites at build time

All 30 tools and agent skills: [github.com/MuhammadAhmadZia](https://github.com/MuhammadAhmadZia) · [ahmadzia.com/tools](https://www.ahmadzia.com/tools)
