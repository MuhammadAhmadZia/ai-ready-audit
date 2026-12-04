import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, isAllowed } from '../src/robots.js';

test('specific group beats wildcard and longest rule wins', () => {
  const r = parseRobots(`User-agent: *
Disallow: /

User-agent: OAI-SearchBot
User-agent: PerplexityBot
Allow: /
Disallow: /checkout

Sitemap: https://x.com/sitemap.xml`);
  assert.equal(isAllowed(r, 'OAI-SearchBot', '/'), true);
  assert.equal(isAllowed(r, 'perplexitybot', '/products/a'), true);
  assert.equal(isAllowed(r, 'OAI-SearchBot', '/checkout/step1'), false);
  assert.equal(isAllowed(r, 'GPTBot', '/'), false);
  assert.deepEqual(r.sitemaps, ['https://x.com/sitemap.xml']);
});

test('wildcards, $ and empty disallow', () => {
  const r = parseRobots('User-agent: *\nDisallow: /*.pdf$\nDisallow:\n');
  assert.equal(isAllowed(r, 'ClaudeBot', '/a.pdf'), false);
  assert.equal(isAllowed(r, 'ClaudeBot', '/a.pdf?x=1'), true);
  assert.equal(isAllowed(r, 'ClaudeBot', '/'), true);
});

test('ties go to allow', () => {
  const r = parseRobots('User-agent: *\nDisallow: /shop\nAllow: /shop\n');
  assert.equal(isAllowed(r, 'Bingbot', '/shop'), true);
});
