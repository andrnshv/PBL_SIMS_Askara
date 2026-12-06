// Ringkas hasil Playwright (results.json) menjadi tabel per TC.
// Pemakaian: node tests/e2e/tools/summarize.mjs test-1
// Keluaran: docs/evidence/<run>/summary.json dan summary.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = process.argv[2] || 'test-1';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const dir = path.join(root, 'docs', 'evidence', run);
const data = JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8'));

const STATUS = { passed: 'Pass', failed: 'Fail', timedOut: 'Fail', interrupted: 'Not Run', skipped: 'Not Run' };
const strip = (s) => String(s || '').replace(/\u001b\[[0-9;]*m/g, '');

const rows = [];
function walk(suite, file) {
    for (const s of suite.suites || []) walk(s, s.file || file);
    for (const spec of suite.specs || []) {
        const m = spec.title.match(/^(TC-\d{3}) \[([A-Z]+-\d{3})\] (.*)$/);
        if (!m) continue;
        const t = spec.tests[0];
        const r = t.results.at(-1) || {};
        const errors = (r.errors || []).map((e) => strip(e.message).split('\n').filter(Boolean).slice(0, 6).join(' | '));
        const attachments = (r.attachments || []).filter((a) => a.path).map((a) => path.relative(root, a.path).replace(/\\/g, '/'));
        rows.push({
            tc: m[1],
            calon: m[2],
            title: m[3],
            file: path.basename(file || spec.file || ''),
            status: STATUS[r.status] || 'Not Run',
            rawStatus: r.status,
            durationMs: r.duration,
            error: errors.join(' || ').slice(0, 900),
            annotations: (t.annotations || []).map((a) => `${a.type}: ${a.description}`),
            attachments,
        });
    }
}
for (const s of data.suites) walk(s, s.file);
rows.sort((a, b) => a.tc.localeCompare(b.tc));

const count = (st) => rows.filter((r) => r.status === st).length;
const total = rows.length;
const pct = (n) => (total ? ((n / total) * 100).toFixed(2) : '0.00');
const summary = {
    run,
    startTime: data.stats?.startTime,
    durationMs: data.stats?.duration,
    total,
    pass: count('Pass'),
    fail: count('Fail'),
    notRun: count('Not Run'),
};
fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify({ summary, rows }, null, 2));

const md = [
    `# Ringkasan ${run}`,
    '',
    `Mulai: ${summary.startTime} · Durasi: ${Math.round((summary.durationMs || 0) / 1000)} detik`,
    '',
    '| Status | Jumlah | Persentase |',
    '|---|---:|---:|',
    `| Pass | ${summary.pass} | ${pct(summary.pass)}% |`,
    `| Fail | ${summary.fail} | ${pct(summary.fail)}% |`,
    `| Not Run | ${summary.notRun} | ${pct(summary.notRun)}% |`,
    `| Total | ${total} | 100% |`,
    '',
    '| ID TC | Calon | Status | Galat / Catatan | Bukti |',
    '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.tc} | ${r.calon} | ${r.status} | ${(r.error || r.annotations.join('; ')).replace(/\|/g, '\\|').slice(0, 300)} | ${r.attachments.filter((a) => /\.(png|pdf|zip)$/.test(a)).map((a) => `\`${a}\``).join('<br>')} |`),
];
fs.writeFileSync(path.join(dir, 'summary.md'), md.join('\n'));
console.log(JSON.stringify(summary));
