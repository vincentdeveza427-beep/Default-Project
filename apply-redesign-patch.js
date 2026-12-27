// apply-redesign-patch.js - run in your project folder:  node apply-redesign-patch.js
// Edits theme.css, drill.css, game.js, drill-tools.js, majorship.html. Never touches intro.js.
// Originals go to ./backup-before-redesign/. Safe to run twice.
const fs = require('fs');
const MARK = 'sd-redesign';
const P = {
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 10a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2L14 9V3"/>',
  atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  leaf: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"/>',
  peak: '<path d="M3 20l7-13 4 7 2-3 5 9z"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 9-12h-6z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 4 2 5 4 5M16 6h4c0 4-2 5-4 5M12 14v6M8 20h8"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5"/>'
};
const url = n => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + P[n] + '</svg>') + '")';
const mask = n => '-webkit-mask:' + url(n) + ' center/contain no-repeat;mask:' + url(n) + ' center/contain no-repeat;';

let theme = `
/* ${MARK} */
:root{--bg:#0f1720;--surface:#17222e;--surface2:#1d2a38;--line:#2a3949;--text:#eaf0f6;--muted:#9aabbd;--accent:#3cc8b4;--accent2:#6fb1ff;--r:12px}
body{text-align:left}
body::before{display:none}
.nav{background:var(--bg)}
.container{max-width:1080px}
.btn,.seg button,.nav .links a{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn{background:var(--accent);border-radius:8px}
.seg button.on{background:var(--accent)}
.welcome h1 span{background:none;color:var(--accent)}
.card,.set,.sec,.sub{border-radius:12px}
.set:hover,.sec:hover,.sub:hover{transform:none;box-shadow:none}
.msg,.empty{text-align:left}
footer{text-align:left;max-width:1080px;margin:0 auto;padding:32px 20px}
.nav .links a::before,.sec .ic::before,.set .letter::before{content:"";width:20px;height:20px;background:currentColor;flex:none}
.nav .links a[href="index.html"]::before{${mask('home')}}
.nav .links a[href="progress.html"]::before{${mask('chart')}}
.nav .links a[href="leaderboard.html"]::before{${mask('trophy')}}
.nav .links a[href="admin.html"]::before{${mask('cap')}}
/* drill sets: aligned rows with a subject icon */
body .grid{grid-template-columns:1fr;gap:8px}
.set{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 180px;gap:24px;align-items:center;padding:16px}
.set .top{gap:12px}
.set .letter{width:44px;height:44px;border-radius:10px;font-size:0;color:var(--c);background:var(--surface2);border:1px solid var(--c)}
.set .letter::before{width:22px;height:22px}
.set .go{margin:0;text-align:right}
`;
['globe', 'flask', 'atom', 'leaf', 'peak', 'bolt'].forEach((n, i) => {
  theme += `.set[href*="science-drill-${i + 1}."] .letter::before{${mask(n)}}\n`;
});
theme += `@media(max-width:700px){
  .set{grid-template-columns:1fr;gap:12px}
  .set .go{text-align:left;padding-left:56px}
  .set .meter{padding-left:56px}
  body{padding-bottom:76px}
  .nav{backdrop-filter:none;-webkit-backdrop-filter:none}
  .nav .links{position:fixed;left:0;right:0;bottom:0;z-index:40;width:auto;margin:0;gap:0;background:var(--bg);border-top:1px solid var(--line);padding:4px 0 env(safe-area-inset-bottom)}
  .nav .links a,.nav .links a[href="index.html"]{display:flex;flex:1;flex-direction:column;gap:4px;font-size:.75rem;padding:8px 4px}
}
`;

const drill = `
/* ${MARK} */
:root{--bg1:#0f1720;--card:#17222e;--card-border:#2a3949;--text:#eaf0f6;--muted:#9aabbd;--accent:#3cc8b4;--accent2:#6fb1ff}
body{background:#0f1720 !important;text-align:left}
body::before{display:none}
header{max-width:860px;margin:0 auto;padding:24px 16px 0;text-align:left}
header h1{background:none;color:var(--text)}
header p{border-radius:8px}
.controls{justify-content:flex-start}
#score-banner,footer{text-align:left}
footer{max-width:860px;margin:0 auto;padding:24px 16px}
.btn{background:var(--accent);border-radius:8px}
.btn.secondary{background:transparent}
.option{align-items:center}
.option>div:last-child{padding-top:0}
.option:hover{transform:none}
.q-num,.option .letter{width:32px;height:32px;border-radius:8px}
.sd-chips{margin-left:44px}
`;

fs.mkdirSync('backup-before-redesign', { recursive: true });
let problems = 0;
function patch(file, edits, append) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (original.includes(MARK)) { console.log('OK    ' + file + ' (already patched)'); return; }
  let src = original;
  for (const [find, repl] of edits) {
    if (!src.includes(find)) { console.log('FAIL  ' + file + ': could not find ' + find); problems++; return; }
    src = src.replace(find, () => repl);
  }
  fs.writeFileSync('backup-before-redesign/' + file, original);
  fs.writeFileSync(file, src + (append || ''));
  console.log('SAVED ' + file);
}

patch('theme.css', [], theme);
patch('drill.css', [], drill);

// more emoji -> line icons (game.js already converts the others)
const extra = { '📖': 'M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 7v14', '🎓': 'M2 9l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5',
  '🔬': 'M6 21h12M10 3h4v10h-4zM12 13v3M8 17a7 7 0 0 0 11-6', '✍': 'M4 20l4-1L19 8l-3-3L5 16z', '💬': 'M4 5h16v11H9l-5 4z' };
patch('game.js', [['var I = {', '/* ' + MARK + ' */ var I = {\n' + Object.entries(extra).map(([k, v]) => `    '${k}':'${v}',`).join('\n')]]);

const svg = d => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;
patch('drill-tools.js', [
  ['&#9776; Questions', '/* */' + svg('M4 6h16M4 12h16M4 18h16') + ' Questions'],
  ['&#9873; <span>', svg('M5 21V4h13l-3 4 3 4H5') + ' <span>']
].map(([a, b]) => [a, b.replace('/* */', '')]), '\n// ' + MARK + '\n');

patch('majorship.html', [['<script>', '<!-- ' + MARK + ' --><script src="game.js"></script>\n<script>']]);

console.log(problems ? '\nFinished with ' + problems + ' problem(s); those files were left untouched.' : '\nAll done. Test locally, then commit and push.');
