// apply-study-flow.js - run in your project folder:  node apply-study-flow.js
// Adds study.html (mode -> set or Integrated -> card count) and science-drill-7.html (Integrated).
// All edits are checked first; if one fails, nothing is changed. Originals go to ./backup-before-study-flow/.
const fs = require('fs');

const STUDY = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Study - Carepoint LET Drills</title>
<link rel="stylesheet" href="theme.css">
<style>
main{max-width:640px}
h1{font-size:1.5rem;margin:24px 0 4px}
.list{display:grid;gap:10px;margin:16px 0 40px}
.list a,.list .btn{display:block;text-align:left;min-height:56px}
.list a{padding:14px 16px;background:var(--surface);border:1px solid var(--line);border-radius:12px;color:var(--text);font-weight:800}
.list a:hover,.list a:focus-visible{border-color:var(--accent)}
.list small{display:block;color:var(--muted);font-weight:500}
</style></head><body>
<header class="nav"><div class="container in">
  <a class="brand" href="index.html">Carepoint LET Drills</a>
  <div class="right"><button class="btn ghost sm" id="back" type="button">&larr; Back</button></div>
</div></header>
<main class="container"><h1 id="title"></h1><p class="sub" id="step"></p><div class="list" id="list"></div></main>
<script>
var SCI = [1,2,3,4,5,6];
// To add sets to GE or PE later, list their drill file numbers here.
var SECTIONS = {
  ge: { name: 'General Education', sets: [] },
  pe: { name: 'Professional Education', sets: [] },
  sci: { name: 'General Science', sets: SCI }
};
var MODES = { timed: 'Timed mock exam', practice: 'Practice mode', flashcards: 'Flashcard mode' };
var sec = SECTIONS[new URLSearchParams(location.search).get('s')] || SECTIONS.sci;
var $ = function (id) { return document.getElementById(id); };
function item(href, title, note) { return '<a href="' + href + '">' + title + '<small>' + note + '</small></a>'; }
function draw() {
  var p = location.hash.slice(1).split('/'), mode = MODES[p[0]] ? p[0] : null, set = p[1], html = '';
  $('title').textContent = sec.name;
  if (!mode) {
    $('step').textContent = 'Choose a mode';
    html = item('#timed', MODES.timed, '3 hours on the clock') + item('#practice', MODES.practice, 'No timer, instant feedback') +
           item('#flashcards', MODES.flashcards, 'Spaced repetition');
  } else if (!sec.sets.length) {
    $('step').textContent = 'No sets have been added yet.';
  } else if (mode === 'flashcards' && set) {
    var max = set === '7' ? sec.sets.length * 150 : 150;
    $('step').textContent = 'How many flashcards?';
    html = [10, 20, 50, 100, 150, 300].filter(function (n) { return n < max; }).concat(max).map(function (n) {
      return item('flashcards.html?set=science-drill-' + set + '.html&count=' + n, n + ' cards', n === max ? 'All of them' : 'Picked at random');
    }).join('');
  } else {
    $('step').textContent = MODES[mode] + ': choose a set';
    var link = function (n) {
      var f = 'science-drill-' + n + '.html';
      return mode === 'timed' ? 'timed.html?set=' + f : mode === 'practice' ? f + '?mode=practice' : '#flashcards/' + n;
    };
    html = item(link(7), 'Integrated', 'All ' + sec.sets.length * 150 + ' questions from every set, mixed randomly') +
      sec.sets.map(function (n) { return item(link(n), 'Set ' + String.fromCharCode(64 + n), '150 questions'); }).join('');
  }
  $('list').innerHTML = html;
}
$('back').onclick = function () {
  if (location.hash) history.back(); else location.href = sec === SECTIONS.sci ? 'majorship.html' : 'index.html';
};
window.addEventListener('hashchange', draw);
draw();
<\/script></body></html>
`;

// Integrated set: loads the six sets, so later question fixes carry over automatically.
const LOADER = `const QUESTIONS = (function(){
  var all = [];
  for (var n = 1; n <= 6; n++) {
    var x = new XMLHttpRequest(); x.open('GET', 'science-drill-' + n + '.html', false); x.send();
    var m = x.responseText.match(/const QUESTIONS\\s*=\\s*(\\[[\\s\\S]*?\\]);\\s*\\n\\s*const letters/);
    all = all.concat(new Function('return ' + m[1])());
  }
  var order = all.map(function (q, i) { return i; });
  if (!/mode=practice/.test(location.search)) {        // practice has its own shuffle
    var old = null;
    try { if (localStorage.getItem('sciDrillProgress_G')) old = JSON.parse(localStorage.getItem('sd_mix_order')); } catch (e) {}
    if (old && old.length === all.length) order = old;
    else {
      for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      try { localStorage.setItem('sd_mix_order', JSON.stringify(order)); } catch (e) {}
    }
  }
  window.MIX_ORDER = order;
  return order.map(function (i) { return all[i]; });
})();

const letters`;

const EDITS = {
  'server.js': [
    ["limit: '50kb'", "limit: '400kb'"],
    ['st.cards.length > 300', 'st.cards.length > 1000'],
    ['const MAX = 300;', 'const MAX = 1000;']
  ],
  'index.html': [
    ['href="general-education.html"', 'href="study.html?s=ge"'],
    ['href="professional-education.html"', 'href="study.html?s=pe"']
  ],
  'majorship.html': [['"href": "general-science.html"', '"href": "study.html?s=sci"']],
  'drill-tools.js': [
    ['for (var d0 = 0; d0 < N; d0++) DISP.push(d0);', 'for (var d0 = 0; d0 < N; d0++) DISP.push(d0);\nif (window.MIX_ORDER) DISP = window.MIX_ORDER.slice();'],
    ["fetch('question-fields.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {",
     "fetch('question-fields.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {\n  if (d && SET === 'G') d.G = [].concat(d.A, d.B, d.C, d.D, d.E, d.F);"],
    ['prev || { sq: false,', "prev || { sq: SET === 'G',"]
  ],
  'timed.html': [
    ["'Timed Exam - Set ' + letter", "'Timed Exam - ' + (num === 7 ? 'Integrated' : 'Set ' + letter)"],
    ["$('setLabel').textContent = 'Set ' + letter", "$('setLabel').textContent = num === 7 ? 'Integrated' : 'Set ' + letter"]
  ],
  'flashcards.html': [
    ['var EXPL = null;', 'var EXPL = null, POOL = null;'],
    ['var c = S.cards[i];\n      if(c.s === 0) nw.push(i);',
     'var c = S.cards[i];\n      if(POOL && !POOL[i]){ if(c.s === 2) graduated++; continue; }\n      if(c.s === 0) nw.push(i);'],
    ['var allowed = Math.max(0, S.newLimit - S.newToday);', 'var allowed = POOL ? Q.length : Math.max(0, S.newLimit - S.newToday);'],
    ["fetch(setFile).then(function(r){ if(!r.ok) throw 'missing'; return r.text(); }).then(function(html){\n    Q = extract(html);",
     "var files = setLetter === 'G' ? [1,2,3,4,5,6].map(function(n){ return 'science-drill-' + n + '.html'; }) : [setFile];\n" +
     "  Promise.all(files.map(function(f){ return fetch(f).then(function(r){ if(!r.ok) throw 'missing'; return r.text(); }); })).then(function(pages){\n" +
     "    Q = [].concat.apply([], pages.map(function(h){ return extract(h) || []; }));"],
    ['if(d && Array.isArray(d[setLetter])', "if(d && setLetter === 'G') d.G = [].concat(d.A, d.B, d.C, d.D, d.E, d.F);\n      if(d && Array.isArray(d[setLetter])"],
    ["$('app').classList.remove('hidden');\n      begin();", "$('app').classList.remove('hidden');\n      makePool();\n      begin();"],
    ['function begin(){',
     "function makePool(){\n    var want = parseInt(params.get('count'), 10);\n    if(!(want > 0)) return;\n" +
     "    var td = today(), ids = [];\n    S.cards.forEach(function(c, i){ if(c.s !== 2 || c.due <= td) ids.push(i); });\n" +
     "    for(var i = ids.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }\n" +
     "    POOL = {};\n    ids.slice(0, want).forEach(function(k){ POOL[k] = true; });\n" +
     "    $('newLimit').parentNode.classList.add('hidden');\n  }\n\n  function begin(){"]
  ],
  'sw.js': [
    ["'sd-v1'", "'sd-v2'"],
    ["'science-drill-6.html',", "'science-drill-6.html','science-drill-7.html','study.html',"]
  ]
};

if (fs.existsSync('science-drill-7.html')) { console.log('Already applied.'); process.exit(0); }

const out = {}, originals = {}, fails = [];
function read(f) {
  if (!fs.existsSync(f)) { fails.push(f + ' not found'); return null; }
  originals[f] = fs.readFileSync(f, 'utf8');
  return originals[f].replace(/\r\n/g, '\n');
}
for (const f in EDITS) {
  let s = read(f);
  if (s === null) continue;
  for (const [find, repl] of EDITS[f]) {
    if (!s.includes(find)) { fails.push(f + ': could not find ' + find.slice(0, 60)); continue; }
    s = s.replace(find, () => repl);
  }
  out[f] = s;
}

let mix = read('science-drill-6.html');
delete originals['science-drill-6.html'];
if (mix !== null) {
  const re = /const QUESTIONS\s*=\s*\[[\s\S]*?\];\s*\n\s*const letters/;
  if (!re.test(mix)) fails.push('science-drill-6.html: QUESTIONS not found');
  out['science-drill-7.html'] = mix.replace(re, () => LOADER)
    .replace(/sciDrillProgress_F/g, 'sciDrillProgress_G')
    .replace('150 questions - Physics - Chemistry - Set F', '900 questions - all sets mixed')
    .replace('Science Drill Reviewer - Set F - 150 items', 'Science Drill Reviewer - Integrated - 900 items')
    .replace(/Set F/g, 'Integrated').replace(/\/ 150/g, '/ 900');
}

if (fails.length) { console.log('Nothing changed:\n  ' + fails.join('\n  ')); process.exit(1); }

out['study.html'] = STUDY;
// old links to general-science.html (e.g. practice "Back") now land on the new page
if (fs.existsSync('general-science.html')) originals['general-science.html'] = fs.readFileSync('general-science.html', 'utf8');
out['general-science.html'] = '<!DOCTYPE html>\n<meta charset="UTF-8">\n<script>location.replace("study.html?s=sci" + location.hash);</script>\n';

fs.mkdirSync('backup-before-study-flow', { recursive: true });
for (const f in originals) fs.writeFileSync('backup-before-study-flow/' + f, originals[f]);
for (const f in out) { fs.writeFileSync(f, out[f]); console.log('SAVED ' + f); }
console.log('\nDone. Restart the server, test, then commit and push.');
