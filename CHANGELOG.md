# Changelog

## 0.1.0 (unreleased)

- First release: AI crawler access (robots.txt and firewall), noindex, sitemap, llms.txt, raw HTML word count, head tags, JSON-LD validity, Organization and Product schema completeness. Text, JSON and Markdown output.
- Re-check (4 Dec 2026): crawler list checked against OpenAI, Google, Anthropic, Perplexity, Meta, Mistral and Amazon documentation; added Storebot-Google (search), Google-Agent, meta-externalfetcher and MistralAI-User (browsing), Amazonbot; OAI-SearchBot test user agent updated to 1.4; notes that user-triggered fetchers may ignore robots.txt.
- Reads IETF aipref usage preferences: `Content-Usage` rules in robots.txt and the `Content-Usage` header, and the `__usage_ai-training` policy token.
