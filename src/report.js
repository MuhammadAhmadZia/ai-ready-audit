export const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'];
const WEIGHTS = { critical: 20, high: 10, medium: 5, low: 2, info: 0 };
const LABEL = { critical: '[CRITICAL]', high: '[HIGH]    ', medium: '[MEDIUM]  ', low: '[LOW]     ' };
const CATEGORY = { access: 'Crawler access', content: 'Readable content', meta: 'Meta tags', schema: 'Structured data' };

export function summarize(findings) {
  const counts = Object.fromEntries(SEVERITY_ORDER.map((s) => [s, 0]));
  for (const f of findings) counts[f.severity]++;
  const score = Math.max(0, 100 - findings.reduce((s, f) => s + WEIGHTS[f.severity], 0));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  return { counts, score, grade };
}

const sorted = (f) => [...f].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));

export function formatText(r) {
  const { counts, score, grade } = summarize(r.findings);
  const out = ['', `AI readiness report for ${r.target}`, `Score: ${score}/100 (grade ${grade})   critical ${counts.critical} | high ${counts.high} | medium ${counts.medium} | low ${counts.low}`, ''];
  for (const f of sorted(r.findings)) {
    out.push(`${LABEL[f.severity]} ${CATEGORY[f.category] || f.category}: ${f.title}`);
    if (f.evidence) out.push(`            evidence: ${f.evidence}`);
    out.push(`            fix:      ${f.fix}`, '');
  }
  if (r.passes.length) {
    out.push('Passed:');
    for (const p of r.passes) out.push(`  [ok] ${p.title}`);
    out.push('');
  }
  if (r.notes.length) {
    out.push('Notes:');
    for (const n of r.notes) out.push(`  - ${n}`);
    out.push('');
  }
  out.push('More tools: https://www.ahmadzia.com/tools/ai-ready-audit');
  return out.join('\n');
}

export function formatMarkdown(r) {
  const { counts, score, grade } = summarize(r.findings);
  const esc = (s) => String(s || '').replace(/\|/g, '\\|');
  const out = [`# AI readiness report: ${r.target}`, '', `**Score:** ${score}/100 (grade ${grade})  `, `**Findings:** ${counts.critical} critical, ${counts.high} high, ${counts.medium} medium, ${counts.low} low`, ''];
  if (r.findings.length) {
    out.push('| Severity | Area | Issue | Fix |', '|---|---|---|---|');
    for (const f of sorted(r.findings)) out.push(`| ${f.severity} | ${CATEGORY[f.category] || f.category} | ${esc(f.title)} | ${esc(f.fix)} |`);
  }
  if (r.passes.length) out.push('', '## Passed', ...r.passes.map((p) => `- ${p.title}`));
  if (r.notes.length) out.push('', '## Notes', ...r.notes.map((n) => `- ${n}`));
  return out.join('\n') + '\n';
}
