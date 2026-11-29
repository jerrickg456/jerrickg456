// Builds assets/languages.svg from the real code in my public, non-fork repos.
// Self-hosted, so it never shows a rate-limit error like third-party cards do.
//   GITHUB_TOKEN=... node scripts/languages.mjs        (token optional, raises rate limits)
import { writeFile, mkdir } from 'node:fs/promises';

const USER = process.env.GH_USER || 'jerrickg456';
const headers = { 'User-Agent': 'profile-languages', Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const api = async path => {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
};

const repos = (await api(`/users/${USER}/repos?per_page=100&type=owner`)).filter(r => !r.fork && !r.archived);
const totals = {};
for (const r of repos) for (const [lang, bytes] of Object.entries(await api(`/repos/${USER}/${r.name}/languages`))) totals[lang] = (totals[lang] || 0) + bytes;

const COLORS = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#4ade80', HTML: '#e34c26', CSS: '#663399', Dart: '#00B4AB',
  'Jupyter Notebook': '#DA5B0B', Kotlin: '#A97BFF', Java: '#b07219', Shell: '#89e051', Dockerfile: '#384d54', PLpgSQL: '#336790'
};
const sum = Object.values(totals).reduce((a, b) => a + b, 0);
const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
const top = sorted.slice(0, 7);
const other = sorted.slice(7).reduce((a, [, v]) => a + v, 0);
if (other) top.push(['Other', other]);
const rows = top.map(([name, v]) => ({ name, pct: (v / sum) * 100, color: COLORS[name] || '#8b949e' }));

const W = 600, BAR_X = 28, BAR_W = W - 56;
let x = BAR_X;
const bar = rows.map(r => { const w = (r.pct / 100) * BAR_W; const s = `<rect x="${x.toFixed(1)}" y="64" width="${Math.max(w, 1.5).toFixed(1)}" height="12" fill="${r.color}"/>`; x += w; return s; }).join('');
const list = rows.map((r, i) => {
  const cx = BAR_X + (i % 2) * 280, cy = 112 + Math.floor(i / 2) * 30;
  return `<g class="row" style="animation-delay:${(i * 0.08).toFixed(2)}s"><circle cx="${cx + 6}" cy="${cy - 4}" r="6" fill="${r.color}"/><text x="${cx + 20}" y="${cy}" class="lang">${r.name}</text><text x="${cx + 250}" y="${cy}" class="pct" text-anchor="end">${r.pct.toFixed(1)}%</text></g>`;
}).join('');
const H = 112 + Math.ceil(rows.length / 2) * 30 + 6;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Languages across my public repositories">
<style>
.t{font:700 15px Consolas,'Courier New',monospace;fill:#ef4444;letter-spacing:3px}
.s{font:500 11px Consolas,'Courier New',monospace;fill:#8b949e;letter-spacing:1px}
.lang{font:600 14px 'Segoe UI',Helvetica,Arial,sans-serif;fill:#e6edf3}
.pct{font:600 13px Consolas,'Courier New',monospace;fill:#fca5a5}
.row{opacity:0;animation:in .5s ease-out forwards}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
</style>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="#0d1117" stroke="#7f1d1d"/>
<text x="28" y="36" class="t">▣ CODE BREAKDOWN</text>
<text x="${W - 28}" y="36" class="s" text-anchor="end">${repos.length} public repos · by bytes of code</text>
<clipPath id="r"><rect x="${BAR_X}" y="64" width="${BAR_W}" height="12" rx="6"/></clipPath>
<g clip-path="url(#r)">${bar}</g>
${list}
</svg>`;

await mkdir(new URL('../assets/', import.meta.url), { recursive: true });
await writeFile(new URL('../assets/languages.svg', import.meta.url), svg);
console.log(rows.map(r => `${r.name} ${r.pct.toFixed(1)}%`).join(' · '));
