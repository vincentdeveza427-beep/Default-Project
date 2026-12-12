// apply-sections-patch.js
// Run from the folder that contains index.html, server.js and drill-tools.js:
//     node apply-sections-patch.js
//
// What it does
//   NEW   general-education.html       empty section page (add subjects in its SUBJECTS list)
//   NEW   professional-education.html  empty section page
//   NEW   majorship.html               lists majors; General Science is the only one for now
//   NEW   general-science.html         the old drill picker (Timed / Flashcards / Practice, Sets A-F)
//   EDIT  index.html                   "Choose a drill set" becomes three big section cards
//   EDIT  drill-tools.js               practice screen's Home button goes to general-science.html
//   EDIT  server.js                    accepts new set IDs like GE-A, PE-A, BIO-A (A-Z still works)
//
// Existing set letters (A-F), file names, XP, streaks, leaderboard and saved progress are NOT touched.
// Originals are backed up in ./backup-before-sections/. Safe to run twice (patched files are skipped,
// and existing section pages are never overwritten, so your own edits to them are kept).

const fs = require('fs');
const path = require('path');

const backupDir = path.join(process.cwd(), 'backup-before-sections');
let problems = 0;

function backup(file, original) {
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  const dest = path.join(backupDir, file);
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, original);
}
function count(src, needle) { return src.split(needle).length - 1; }

/* ------------------------------------------------------------------ */
/* Page templates                                                      */
/* ------------------------------------------------------------------ */
const NAV = [
  '<header class="nav"><div class="container in">',
  '  <a class="brand" href="index.html"><span class="logo"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#04222f" stroke-width="2"><circle cx="12" cy="12" r="2" fill="#04222f"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/></svg></span>Science Drills</a>',
  '  <nav class="links"><a href="index.html">Home</a><a href="progress.html">Dashboard</a><a href="leaderboard.html">Leaderboard</a></nav>',
  '  <div class="right"><a class="btn ghost sm" href="%%BACK%%">&larr; Back</a></div>',
  '</div></header>'
].join('\n');

const PAGE_CSS = [
  '.crumbs{color:var(--muted);font-size:.82rem;margin:24px 0 6px;font-weight:600}',
  '.crumbs a{color:var(--muted)} .crumbs a:hover{color:var(--accent)}',
  '.ph h1{font-size:clamp(1.6rem,4vw,2.2rem);line-height:1.15;margin:4px 0 8px}',
  '.ph p{color:var(--muted);margin:0 0 20px;max-width:620px}',
  '.sgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:30px}',
  '.sub{display:flex;flex-direction:column;gap:12px;color:inherit;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;transition:transform .18s,border-color .18s,box-shadow .18s}',
  '.sub:hover{transform:translateY(-4px);border-color:var(--c);box-shadow:0 14px 34px rgba(0,0,0,.35)}',
  '.sub .top{display:flex;gap:14px;align-items:center}',
  '.sub .ic{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:1.5rem;background:var(--c);color:#04222f}',
  '.sub h3{font-size:1.05rem}',
  '.sub p{margin:2px 0 0;color:var(--muted);font-size:.8rem;line-height:1.4}',
  '.sub .go{margin-top:auto;font-weight:800;font-size:.86rem;color:var(--c)}',
  '.empty{color:var(--muted);text-align:center;padding:44px 20px;line-height:1.8;grid-column:1/-1}',
  '.empty b{color:var(--text);display:block;font-size:1.1rem;margin-bottom:4px}',
  '.note{color:var(--muted);font-size:.85rem;margin:-14px 0 40px}',
  '@media(max-width:860px){.sgrid{grid-template-columns:1fr 1fr}}',
  '@media(max-width:560px){.sgrid{grid-template-columns:1fr}}'
].join('\n');

function sectionPage(o) {
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<title>' + o.title + ' - Science Drills</title>',
    '<link rel="stylesheet" href="theme.css">',
    '<style>',
    PAGE_CSS,
    '</style>',
    '</head>',
    '<body>',
    NAV.replace('%%BACK%%', o.back),
    '<main class="container">',
    '  <div class="crumbs">' + o.crumbs + '</div>',
    '  <div class="ph"><h1>' + o.title + '</h1><p>' + o.blurb + '</p></div>',
    '  <div class="sgrid" id="grid" style="--c:' + o.color + '"></div>',
    o.note ? '  <p class="note">' + o.note + '</p>' : '',
    '</main>',
    '<script>',
    '// Add a subject by adding one line to this list, e.g.',
    '// { title: "English", description: "Grammar, vocabulary and comprehension.", href: "english.html", icon: "\ud83d\udcd8" }',
    'var SUBJECTS = ' + JSON.stringify(o.subjects, null, 2) + ';',
    'var grid = document.getElementById("grid");',
    'if (!SUBJECTS.length) {',
    '  grid.innerHTML = \'<div class="card empty"><b>' + o.emptyTitle + '</b>' + o.emptyText + '</div>\';',
    '} else {',
    '  grid.innerHTML = SUBJECTS.map(function (s) {',
    '    return \'<a class="sub" href="\' + s.href + \'"><div class="top"><div class="ic">\' + (s.icon || "\ud83d\udcda") + \'</div><div><h3>\' + s.title + \'</h3><p>\' + s.description + \'</p></div></div><div class="go">Open \\u2192</div></a>\';',
    '  }).join("");',
    '}',
    '</script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

const GENERAL_SCIENCE = [
  '<!DOCTYPE html>',
  '<html lang="en">',
  '<head>',
  '<meta charset="UTF-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '<title>General Science - Science Drills</title>',
  '<link rel="stylesheet" href="theme.css">',
  '<style>',
  PAGE_CSS,
  '.sechead{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:22px 0 14px}',
  '.modeinfo{color:var(--muted);font-size:.85rem;margin-top:4px}',
  '.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:40px}',
  '.set{display:flex;flex-direction:column;gap:12px;color:inherit;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;transition:transform .18s,border-color .18s,box-shadow .18s}',
  '.set:hover{transform:translateY(-4px);border-color:var(--c);box-shadow:0 14px 34px rgba(0,0,0,.35)}',
  '.set .top{display:flex;gap:14px;align-items:center}',
  '.set .letter{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-weight:900;font-size:1.4rem;color:#04222f;background:var(--c)}',
  '.set h3{font-size:1.05rem}',
  '.set p{margin:2px 0 0;color:var(--muted);font-size:.8rem;line-height:1.4}',
  '.meter{font-size:.74rem;color:var(--muted)}',
  '.meter .row{display:flex;justify-content:space-between;margin-bottom:4px;font-weight:600}',
  '.meter .bar{height:6px;background:#0a1830;border-radius:99px;overflow:hidden}',
  '.meter .bar i{display:block;height:100%;background:var(--c);border-radius:99px}',
  '.set .go{margin-top:auto;font-weight:800;font-size:.86rem;color:var(--c)}',
  '@media(max-width:860px){.grid{grid-template-columns:1fr 1fr}}',
  '@media(max-width:560px){.grid{grid-template-columns:1fr}}',
  '</style>',
  '</head>',
  '<body>',
  NAV.replace('%%BACK%%', 'majorship.html'),
  '<main class="container">',
  '  <div class="crumbs"><a href="index.html">Home</a> &rsaquo; <a href="majorship.html">Majorship</a> &rsaquo; General Science</div>',
  '  <div class="ph"><h1>General Science</h1><p>Earth Science, Astronomy, Physics, Chemistry and Biology. Six sets of 150 questions.</p></div>',
  '  <div class="sechead">',
  '    <div><h2>Choose a drill set</h2><div class="modeinfo" id="modeInfo"></div></div>',
  '    <div class="seg" id="seg"><button data-mode="timed">\u23f1 Timed exam</button><button data-mode="flashcards">\ud83c\udccf Flashcards</button><button data-mode="practice">\u270d\ufe0f Practice</button></div>',
  '  </div>',
  '  <div class="grid" id="setGrid"></div>',
  '</main>',
  '<script src="game.js"></script>',
  '<script>',
  'var SETS = [',
  '  { title: "Set A", description: "Earth Science, Astronomy, and Physics.", href: "science-drill-1.html" },',
  '  { title: "Set B", description: "Physics, Chemistry, and Biology.", href: "science-drill-2.html" },',
  '  { title: "Set C", description: "Biology, Earth Science, Astronomy, Physics, and Chemistry.", href: "science-drill-3.html" },',
  '  { title: "Set D", description: "Biology, Earth Science, and Physics.", href: "science-drill-4.html" },',
  '  { title: "Set E", description: "Earth Science, Physics, Chemistry, and Biology.", href: "science-drill-5.html" },',
  '  { title: "Set F", description: "Physics and Chemistry.", href: "science-drill-6.html" }',
  '];',
  'var MODES = {',
  '  timed: { page: "timed.html", cta: "Start timed exam \\u2192", info: "3 hours on the clock. Earn 5 XP per correct answer plus a bonus for 60%+ scores." },',
  '  practice: { direct: true, cta: "Start practice \\u2192", info: "Self-paced with no timer. Saved to your account, optional shuffling, instant feedback. Practice does not earn XP." },',
  '  flashcards: { page: "flashcards.html", cta: "Study flashcards \\u2192", info: "Spaced repetition at your own pace. Earn 2 XP per review and 10 XP per card learned." }',
  '};',
  'var $ = function (id) { return document.getElementById(id); };',
  'var mode = "timed", stats = null;',
  '',
  'function renderSets() {',
  '  var m = MODES[mode];',
  '  $("modeInfo").textContent = m.info;',
  '  document.querySelectorAll("#seg button").forEach(function (b) { b.classList.toggle("on", b.dataset.mode === mode); });',
  '  $("setGrid").innerHTML = SETS.map(function (s, i) {',
  '    var L = String.fromCharCode(65 + i), c = SD.COLORS[L], ps = stats && stats.perSet[L];',
  '    var meter = \'<div class="meter"><div class="row"><span>150 questions</span><span>Log in to track mastery</span></div></div>\';',
  '    if (ps) {',
  '      if (mode === "practice") meter = \'<div class="meter"><div class="row"><span>Self-paced practice</span><span>Saved to your account</span></div></div>\';',
  '      else if (mode === "flashcards") meter = \'<div class="meter"><div class="row"><span>Mastery</span><span>\' + ps.learned + \' / 150 learned</span></div><div class="bar"><i style="width:\' + (ps.learned / 150 * 100).toFixed(0) + \'%"></i></div></div>\';',
  '      else meter = \'<div class="meter"><div class="row"><span>Best exam score</span><span>\' + (ps.attempts ? Math.round(ps.best) + "% \\u00b7 " + ps.attempts + " attempt" + (ps.attempts > 1 ? "s" : "") : "Not attempted") + \'</span></div><div class="bar"><i style="width:\' + Math.round(ps.best) + \'%"></i></div></div>\';',
  '    }',
  '    var href = m.direct ? s.href + "?mode=practice" : m.page + "?set=" + encodeURIComponent(s.href);',
  '    return \'<a class="set" style="--c:\' + c + \'" href="\' + href + \'"><div class="top"><div class="letter">\' + L + \'</div><div><h3>\' + s.title + \'</h3><p>\' + s.description + \'</p></div></div>\' + meter + \'<div class="go">\' + m.cta + \'</div></a>\';',
  '  }).join("");',
  '}',
  'function syncFromHash() { var h = location.hash.replace("#", ""); if (MODES[h]) mode = h; renderSets(); }',
  'document.querySelectorAll("#seg button").forEach(function (b) { b.onclick = function () { mode = b.dataset.mode; history.replaceState(null, "", "#" + mode); renderSets(); }; });',
  'window.addEventListener("hashchange", syncFromHash);',
  'syncFromHash();',
  'if (SD.token()) SD.check().then(function (s) { if (s) { stats = s; renderSets(); } });',
  '</script>',
  '</body>',
  '</html>',
  ''
].join('\n');

const PAGES = {
  'general-education.html': sectionPage({
    title: 'General Education', color: '#5aa9ff', back: 'index.html',
    crumbs: '<a href="index.html">Home</a> &rsaquo; General Education',
    blurb: 'Core subjects every teacher needs to master.',
    subjects: [],
    emptyTitle: 'Coming soon', emptyText: 'No General Education subjects have been added yet.',
    note: ''
  }),
  'professional-education.html': sectionPage({
    title: 'Professional Education', color: '#ffc857', back: 'index.html',
    crumbs: '<a href="index.html">Home</a> &rsaquo; Professional Education',
    blurb: 'Teaching principles, assessment, curriculum and the profession.',
    subjects: [],
    emptyTitle: 'Coming soon', emptyText: 'No Professional Education subjects have been added yet.',
    note: ''
  }),
  'majorship.html': sectionPage({
    title: 'Majorship', color: '#28e0c5', back: 'index.html',
    crumbs: '<a href="index.html">Home</a> &rsaquo; Majorship',
    blurb: 'Choose your area of specialization.',
    subjects: [{
      title: 'General Science',
      description: 'Earth Science, Astronomy, Physics, Chemistry and Biology. 6 sets, 900 questions with timed exams, flashcards and practice.',
      href: 'general-science.html', icon: '\ud83d\udd2c'
    }],
    emptyTitle: 'Coming soon', emptyText: 'No majors have been added yet.',
    note: 'More majors will appear here as they are added.'
  }),
  'general-science.html': GENERAL_SCIENCE
};

for (const [file, html] of Object.entries(PAGES)) {
  if (fs.existsSync(file)) { console.log('OK    ' + file + ' (already exists, left alone)'); continue; }
  fs.writeFileSync(file, html);
  console.log('NEW   ' + file);
}

/* ------------------------------------------------------------------ */
/* index.html                                                          */
/* ------------------------------------------------------------------ */
(function patchIndex() {
  const file = 'index.html';
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (original.includes('general-education.html')) { console.log('OK    ' + file + ' (already patched)'); return; }
  let src = original;

  // 1) css
  if (count(src, '</style>') !== 1) { console.log('FAIL  ' + file + ': expected 1 </style>'); problems++; return; }
  const css = [
    '.sections{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}',
    '.sec{display:flex;flex-direction:column;gap:10px;color:inherit;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:24px 20px;transition:transform .18s,border-color .18s,box-shadow .18s}',
    '.sec:hover{transform:translateY(-4px);border-color:var(--c);box-shadow:0 14px 34px rgba(0,0,0,.35)}',
    '.sec .ic{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;font-size:1.8rem;background:var(--c);color:#04222f}',
    '.sec h3{font-size:1.15rem}',
    '.sec p{margin:0;color:var(--muted);font-size:.85rem;line-height:1.5}',
    '.sec .tag{align-self:flex-start;font-size:.7rem;font-weight:800;padding:3px 10px;border-radius:99px;border:1px solid var(--line);color:var(--muted)}',
    '.sec .tag.on{color:var(--good);border-color:rgba(52,211,153,.5)}',
    '.sec .go{margin-top:auto;font-weight:800;font-size:.88rem;color:var(--c)}',
    '@media(max-width:860px){.sections{grid-template-columns:1fr}}',
    '</style>'
  ].join('\n');
  src = src.replace('</style>', function () { return css; });

  // 2) replace the "Choose a drill set" block with the three section cards
  const h = src.indexOf('<h2>Choose a drill set</h2>');
  const start = h < 0 ? -1 : src.lastIndexOf('<div class="sechead">', h);
  const endNeedle = '<div class="grid" id="setGrid"></div>';
  const end = src.indexOf(endNeedle);
  if (start < 0 || end < 0 || end < start) { console.log('FAIL  ' + file + ': could not find the drill set block'); problems++; return; }
  const cards = [
    '<div class="sechead"><div><h2>Choose a section</h2><div class="modeinfo">Pick where you want to study today.</div></div></div>',
    '  <div class="sections">',
    '    <a class="sec" style="--c:#5aa9ff" href="general-education.html"><div class="ic">\ud83d\udcd6</div><span class="tag">Coming soon</span><h3>General Education</h3><p>Core subjects every teacher needs to master.</p><div class="go">Open \u2192</div></a>',
    '    <a class="sec" style="--c:#ffc857" href="professional-education.html"><div class="ic">\ud83c\udf93</div><span class="tag">Coming soon</span><h3>Professional Education</h3><p>Teaching principles, assessment, curriculum and the profession.</p><div class="go">Open \u2192</div></a>',
    '    <a class="sec" style="--c:#28e0c5" href="majorship.html"><div class="ic">\ud83d\udd2c</div><span class="tag on">General Science available</span><h3>Majorship</h3><p>Your area of specialization. Timed exams, flashcards and practice.</p><div class="go">Open \u2192</div></a>',
    '  </div>'
  ].join('\n');
  src = src.slice(0, start) + cards + src.slice(end + endNeedle.length);

  // 3) the old set-picker code stays in the file; make it a no-op now that the elements are gone
  const fn = 'function renderSets() {\n  const m = MODES[mode];';
  if (count(src, fn) !== 1) { console.log('FAIL  ' + file + ': could not find renderSets()'); problems++; return; }
  src = src.replace(fn, function () { return 'function renderSets() {\n  if (!$(\'setGrid\')) return;\n  const m = MODES[mode];'; });

  backup(file, original);
  fs.writeFileSync(file, src);
  console.log('SAVED ' + file);
})();

/* ------------------------------------------------------------------ */
/* drill-tools.js                                                      */
/* ------------------------------------------------------------------ */
(function patchTools() {
  const file = 'drill-tools.js';
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (original.includes('general-science.html#practice')) { console.log('OK    ' + file + ' (already patched)'); return; }
  const needle = 'href="index.html#practice" style="text-decoration:none">Home</a>';
  if (count(original, needle) !== 1) { console.log('FAIL  ' + file + ': expected 1 match for the practice Home link'); problems++; return; }
  backup(file, original);
  fs.writeFileSync(file, original.replace(needle, function () { return 'href="general-science.html#practice" style="text-decoration:none">Back</a>'; }));
  console.log('SAVED ' + file);
})();

/* ------------------------------------------------------------------ */
/* server.js: allow new set IDs                                        */
/* ------------------------------------------------------------------ */
(function patchServer() {
  const file = 'server.js';
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (original.includes('SET_RE')) { console.log('OK    ' + file + ' (already patched)'); return; }
  const old = '/^[A-Z]$/.test(';
  const n = count(original, old);
  if (n !== 6) { console.log('FAIL  ' + file + ': expected 6 set-ID checks, found ' + n); problems++; return; }
  const anchor = 'const clampInt = (v, max)';
  if (count(original, anchor) !== 1) { console.log('FAIL  ' + file + ': could not find the clampInt line'); problems++; return; }
  let src = original.split(old).join('SET_RE.test(');
  src = src.replace(anchor, function () {
    return '// Set IDs: a single letter (A-F = General Science, as before) or SECTION-LETTER such as GE-A, PE-A, BIO-A.\n' +
           'const SET_RE = /^(?:[A-Z]{2,4}-)?[A-Z]$/;\n' + anchor;
  });
  backup(file, original);
  fs.writeFileSync(file, src);
  console.log('SAVED ' + file);
})();

console.log(problems
  ? '\nFinished with ' + problems + ' problem(s). Files with problems were left untouched.'
  : '\nAll done. Originals are in backup-before-sections/.\nNext: commit and push (or restart the server). No database changes are needed.');
