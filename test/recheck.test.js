// Added in the December 2026 re-check: current crawler list, user-triggered fetchers,
// and the IETF aipref usage preferences (Content-Usage, __usage_ai-training).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { audit } from '../src/audit.js';
import { parseRobots, aiPreferences, parseUsage, isAllowed } from '../src/robots.js';
import { AI_BOTS, FIREWALL_TEST_AGENTS } from '../src/bots.js';

const serve = (h) => new Promise((resolve) => { const s = http.createServer(h).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${s.address().port}`, close: () => new Promise((r) => s.close(r)) })); });

test('crawler list matches the operators (Dec 2026)', () => {
  const t = Object.fromEntries(AI_BOTS.map((b) => [b.token, b]));
  assert.equal(t['Storebot-Google'].kind, 'search', 'Google Shopping crawler matters most to stores');
  assert.equal(t['Google-Agent'].userTriggered, true);
  assert.equal(t['ChatGPT-User'].userTriggered, true);
  assert.ok(FIREWALL_TEST_AGENTS.find((a) => a.token === 'OAI-SearchBot').ua.includes('OAI-SearchBot/1.4'));
});

test('Content-Usage rules and the training policy token are read from robots.txt', () => {
  const r = parseRobots('User-agent: *\nAllow: /\nContent-Usage: train-ai=n, search=y\nContent-Usage: /blog/ train-ai=y\n\nUser-agent: __usage_ai-training\nDisallow: /\nAllow: /press/\n');
  assert.deepEqual(aiPreferences(r, '/products/a'), { contentUsage: { 'train-ai': 'n', search: 'y' }, trainingToken: 'disallowed' });
  assert.equal(aiPreferences(r, '/blog/post').contentUsage['train-ai'], 'y', 'more specific path applies');
  assert.equal(aiPreferences(r, '/press/kit').trainingToken, 'allowed');
  assert.deepEqual(parseUsage('train-ai=n,  ai-use=y, bogus'), { 'train-ai': 'n', 'ai-use': 'y' });
  assert.equal(isAllowed(r, 'OAI-SearchBot', '/'), true, 'Content-Usage lines are not allow/disallow rules');
});

test('report: search=n warning, Storebot block is critical, user-triggered note', async () => {
  const srv = await serve((req, res) => {
    if (req.url === '/robots.txt') return res.end('User-agent: *\nAllow: /\nContent-Usage: search=n\n\nUser-agent: Storebot-Google\nUser-agent: ChatGPT-User\nDisallow: /\n');
    res.setHeader('content-type', 'text/html');
    res.setHeader('content-usage', 'train-ai=n');
    res.end('<!doctype html><html lang="en"><head><title>Shop</title></head><body><h1>Shop</h1></body></html>');
  });
  try {
    const r = await audit(srv.url + '/', { firewallTest: false });
    const crit = r.findings.find((f) => f.severity === 'critical' && /AI search crawlers/.test(f.title));
    assert.match(crit.title, /Storebot-Google/);
    assert.match(r.findings.find((f) => /browsing agents/.test(f.title)).fix, /may not apply to ChatGPT-User/);
    assert.ok(r.notes.some((n) => /search=n asks AI search/.test(n)));
    assert.ok(r.notes.some((n) => /Content-Usage: train-ai=n/.test(n)));
  } finally { await srv.close(); }
});
