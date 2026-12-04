#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { audit, summarize, formatText, formatMarkdown } from '../src/index.js';

const HELP = `ai-ready-audit - can ChatGPT, Claude, Perplexity and Google AI read and cite your site?

Usage:
  npx ai-ready-audit <url> [more urls...]

Tip: audit your home page AND one product or service page.

Options:
  --json             Print JSON
  --md <file>        Also save a Markdown report
  --no-firewall      Skip the test that requests the page as AI crawlers
  --min-score <n>    Exit 1 if any page scores below n (for CI)
  -h, --help         Show this help`;

const args = process.argv.slice(2);
const opts = { urls: [], firewall: true };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') { console.log(HELP); process.exit(0); }
  else if (a === '--json') opts.json = true;
  else if (a === '--md') opts.md = args[++i];
  else if (a === '--no-firewall') opts.firewall = false;
  else if (a === '--min-score') opts.minScore = Number(args[++i]);
  else opts.urls.push(a);
}
if (!opts.urls.length) { console.log(HELP); process.exit(1); }

const results = [];
for (const u of opts.urls) {
  try {
    results.push(await audit(u, { firewallTest: opts.firewall, log: opts.json ? () => {} : (m) => console.error(`> ${m}`) }));
  } catch (e) {
    console.error(`Could not audit ${u}: ${e.message}`);
    process.exitCode = 2;
  }
}
if (opts.json) console.log(JSON.stringify(results.map((r) => ({ ...r, summary: summarize(r.findings) })), null, 2));
else results.forEach((r) => console.log(formatText(r)));
if (opts.md) await writeFile(opts.md, results.map(formatMarkdown).join('\n---\n\n'));
if (opts.minScore !== undefined && results.some((r) => summarize(r.findings).score < opts.minScore)) process.exitCode = 1;
