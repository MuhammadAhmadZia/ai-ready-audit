// AI crawler tokens grouped by what blocking them costs you.
// search: builds the index AI answers cite from. Blocking = you disappear from AI search.
// user: fetches a page when a user asks about it. Blocking = AI cannot read your page on request.
// training: collects model training data. Blocking is a business choice, not an error.
// Checked against each operator's own crawler documentation on 4 Dec 2026.
// userTriggered: the operator says robots.txt may not apply when a person asks for the page
// (OpenAI for ChatGPT-User, Google for its user-triggered fetchers including Google-Agent).
export const AI_BOTS = [
  { token: 'OAI-SearchBot', owner: 'OpenAI (ChatGPT search)', kind: 'search' },
  { token: 'ChatGPT-User', owner: 'OpenAI (ChatGPT browsing)', kind: 'user', userTriggered: true },
  { token: 'GPTBot', owner: 'OpenAI (training)', kind: 'training' },
  { token: 'Claude-SearchBot', owner: 'Anthropic (Claude search)', kind: 'search' },
  { token: 'Claude-User', owner: 'Anthropic (Claude browsing)', kind: 'user' },
  { token: 'ClaudeBot', owner: 'Anthropic (training)', kind: 'training' },
  { token: 'PerplexityBot', owner: 'Perplexity (search)', kind: 'search' },
  { token: 'Perplexity-User', owner: 'Perplexity (browsing)', kind: 'user' },
  { token: 'Googlebot', owner: 'Google Search, AI Overviews and AI Mode', kind: 'search' },
  { token: 'Storebot-Google', owner: 'Google Shopping (all surfaces, including the Shopping tab)', kind: 'search', store: true },
  { token: 'Google-Agent', owner: 'Google agents acting for a user', kind: 'user', userTriggered: true },
  { token: 'Google-Extended', owner: 'Google (Gemini training and grounding)', kind: 'training' },
  { token: 'Bingbot', owner: 'Microsoft Bing and Copilot', kind: 'search' },
  { token: 'DuckAssistBot', owner: 'DuckDuckGo AI answers', kind: 'search' },
  { token: 'Applebot', owner: 'Apple (Siri, Spotlight)', kind: 'search' },
  { token: 'Applebot-Extended', owner: 'Apple (AI training)', kind: 'training' },
  { token: 'meta-externalagent', owner: 'Meta (AI training and indexing)', kind: 'training' },
  { token: 'meta-externalfetcher', owner: 'Meta AI (fetches a page a user asked about)', kind: 'user' },
  { token: 'MistralAI-User', owner: 'Mistral Le Chat (browsing)', kind: 'user' },
  { token: 'Amazonbot', owner: 'Amazon (Alexa and other Amazon services)', kind: 'training' },
  { token: 'CCBot', owner: 'Common Crawl (open dataset used by many models)', kind: 'training' },
];

// Representative user-agent strings used for the firewall test. Real bots also come from
// published IP ranges, so a block here is a strong hint, not proof.
export const FIREWALL_TEST_AGENTS = [
  { token: 'OAI-SearchBot', ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot' },
  { token: 'ChatGPT-User', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot' },
  { token: 'Claude-SearchBot', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)' },
  { token: 'PerplexityBot', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)' },
];
