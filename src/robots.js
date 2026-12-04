// Minimal RFC 9309 robots.txt parser and matcher.

export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === 'allow' || key === 'disallow') {
      if (current) current.rules.push({ allow: key === 'allow', path: value });
      lastWasAgent = false;
    } else if (key === 'content-usage') {
      // IETF aipref draft (draft-ietf-aipref-attach): Content-Usage: [path] train-ai=n, search=y
      const cm = /^(\/\S*)?\s*(.*)$/.exec(value);
      if (current) current.usage = [...(current.usage || []), { path: cm[1] || '/', prefs: parseUsage(cm[2]) }];
      lastWasAgent = false;
    } else if (key === 'sitemap') {
      sitemaps.push(value);
      lastWasAgent = false;
    } else {
      lastWasAgent = false;
    }
  }
  return { groups, sitemaps };
}

/** Parse an aipref usage preference ("train-ai=n, search=y") into { label: 'y'|'n' }. */
export function parseUsage(text) {
  const out = {};
  for (const part of String(text || '').split(',')) {
    const m = /^\s*([a-z0-9_.*-]+)\s*=\s*([yn])\b/.exec(part);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

/**
 * AI usage preferences a site states in robots.txt:
 * Content-Usage rules (IETF aipref attach draft) and the __usage_ai-training policy token
 * (draft-kelley-aipref-training-preference-signal; Google says it intends to honour it in early 2027).
 */
export function aiPreferences(parsed, path = '/') {
  const prefs = {};
  for (const g of parsed.groups) {
    if (!g.agents.includes('*')) continue;
    for (const u of g.usage || []) if (path.startsWith(u.path)) Object.assign(prefs, u.prefs);
  }
  const token = parsed.groups.some((g) => g.agents.includes('__usage_ai-training'));
  return { contentUsage: prefs, trainingToken: token ? (isAllowed(parsed, '__usage_ai-training', path) ? 'allowed' : 'disallowed') : null };
}

function ruleMatches(pattern, path) {
  if (pattern === '') return false;
  let re = '^';
  for (const ch of pattern) {
    if (ch === '*') re += '.*';
    else if (ch === '$') re += '$';
    else re += ch.replace(/[.+?^{}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(re).test(path);
}

/** Returns the group that applies to a bot token, following RFC 9309 (exact token match, else *). */
export function groupFor(parsed, token) {
  const t = token.toLowerCase();
  const matching = parsed.groups.filter((g) => g.agents.includes(t));
  if (matching.length) return { rules: matching.flatMap((g) => g.rules), specific: true };
  const star = parsed.groups.filter((g) => g.agents.includes('*'));
  return { rules: star.flatMap((g) => g.rules), specific: false };
}

/** Is `path` allowed for `token`? Longest matching rule wins; ties go to Allow. */
export function isAllowed(parsed, token, path = '/') {
  const { rules } = groupFor(parsed, token);
  let best = null;
  for (const r of rules) {
    if (!ruleMatches(r.path, path)) continue;
    const len = r.path.replace(/\*/g, '').length;
    if (!best || len > best.len || (len === best.len && r.allow)) best = { len, allow: r.allow };
  }
  return best ? best.allow : true;
}
