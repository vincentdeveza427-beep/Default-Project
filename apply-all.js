// apply-all.js
// Put this file and explanations.json in the folder that holds server.js, drill-tools.js, flashcards.html
// and science-drill-1.html ... science-drill-6.html, then run:
//     node apply-all.js
// It runs three steps in order:
//   1. Explanations: serves explanations.json and shows a "Why:" box in drills/practice and on flashcards.
//   2. Corrections: Set A Q87, Set B Q86, Set E Q44, Set E Q52, Set F Q80.
//   3. Key changes: Set B Q111 -> Evolution, Set B Q150 -> Plasma cells (D).
// Every file is backed up first (backup-before-explanations/, backup-before-corrections/, backup-before-key-changes/).
// A file with any problem is left untouched. Safe to run twice.

console.log('\n=== 1. Show explanations (server.js, drill-tools.js, flashcards.html) ===');
(function () {

const fs = require('fs');
const path = require('path');

const backupDir = path.join(process.cwd(), 'backup-before-explanations');
let problems = 0;

function backup(file, original) {
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  const dest = path.join(backupDir, file);
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, original);
}

// edits: [exact text that must appear exactly once, replacement]
function patch(file, marker, edits) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (original.includes(marker)) { console.log('OK    ' + file + ' (already patched)'); return; }
  let src = original;
  for (const [needle, repl] of edits) {
    const count = src.split(needle).length - 1;
    if (count !== 1) { console.log('FAIL  ' + file + ': expected 1 match, found ' + count + ' for: ' + needle.slice(0, 70)); problems++; return; }
    src = src.replace(needle, function () { return repl; });
  }
  backup(file, original);
  fs.writeFileSync(file, src);
  console.log('SAVED ' + file);
}

// ---------- server.js ----------
patch('server.js', 'explanations\\.json', [
  ['question-fields\\.json)?$/', 'question-fields\\.json|explanations\\.json)?$/']
]);

// ---------- drill-tools.js ----------
const DT_CSS =
  "'.sd-expl{margin-top:10px;font-size:.86rem;line-height:1.55;padding:10px 12px;border-radius:8px;background:rgba(90,169,255,.09);border-left:3px solid var(--accent2);color:var(--text)}',\n" +
  "  '.sd-expl b{color:var(--accent2)}',\n  ";

const DT_CODE = `/* ---------------- explanations ("Why:" box under answered questions) ---------------- */
var EXPL = null;                                          // explanation text per CANONICAL question
function refreshExpl() {
  if (!EXPL) return;
  Array.prototype.forEach.call(cards(), function (card) {
    var i = parseInt(card.id.slice(1), 10);
    var text = (checked || LOCKED[i]) ? EXPL[DISP[i]] : null;
    var box = card.querySelector('.sd-expl');
    if (!text) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('div'); box.className = 'sd-expl';
      var note = $('note' + i); note.parentNode.insertBefore(box, note.nextSibling);
    }
    box.textContent = '';
    var b = document.createElement('b'); b.textContent = 'Why: ';
    box.appendChild(b); box.appendChild(document.createTextNode(text));
  });
}
fetch('explanations.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
  if (d && Array.isArray(d[SET]) && d[SET].length === N) { EXPL = d[SET]; refreshExpl(); }
}).catch(function () {});
(function () { var rb = $('revealBtn'); if (rb) rb.addEventListener('click', function () { refreshExpl(); }); })();

/* ---------------- review after submitting ---------------- */`;

patch('drill-tools.js', 'sd-expl', [
  ["'@media(max-width:560px){#sd-prog .t span:last-child", DT_CSS + "'@media(max-width:560px){#sd-prog .t span:last-child"],
  ['/* ---------------- review after submitting ---------------- */', DT_CODE],
  ['  refreshNav();\n  relock();\n}', '  refreshNav();\n  relock();\n  refreshExpl();\n}'],
  ['  syncRadios(i);\n}\nfunction relock() {', '  syncRadios(i);\n  refreshExpl();\n}\nfunction relock() {'],
  ['  setFilter(keepFilter);', '  setFilter(keepFilter);\n  refreshExpl();']
]);

// ---------- flashcards.html ----------
patch('flashcards.html', 'bExpl', [
  ['.hint{margin-top:auto;',
   '.expl{font-size:.9rem;line-height:1.55;color:var(--text);background:rgba(90,169,255,.09);border-left:3px solid var(--accent2);border-radius:8px;padding:10px 12px}\n.hint{margin-top:auto;'],
  ['<div class="ans"><b id="bLetter"></b><span id="bText"></span></div>',
   '<div class="ans"><b id="bLetter"></b><span id="bText"></span></div>\n          <div class="expl hidden" id="bExpl"></div>'],
  ['var Q = [], S = null, cur = -1, last = -1, flipped = false;',
   'var Q = [], S = null, cur = -1, last = -1, flipped = false;\n  var EXPL = null;'],
  ["$('bText').innerHTML = qd[1][correct];",
   "$('bText').innerHTML = qd[1][correct];\n    var ex = EXPL && EXPL[cur];\n    $('bExpl').textContent = ex || '';\n    $('bExpl').classList.toggle('hidden', !ex);"],
  ['return pull().then(function(){',
   "var ep = fetch('explanations.json').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){\n      if(d && Array.isArray(d[setLetter]) && d[setLetter].length === Q.length) EXPL = d[setLetter];\n    }).catch(function(){});\n    return ep.then(function(){ return pull(); }).then(function(){"]
]);

console.log(problems
  ? '\nFinished with ' + problems + ' problem(s). Files with problems were left untouched.'
  : '\nAll done. Originals are in backup-before-explanations/.\nNext: upload explanations.json next to the HTML files, commit/redeploy, and hard-refresh the browser.');

})();

console.log('\n=== 2. Correct five items (Sets A, B, E, F) ===');
(function () {

const fs = require('fs');
const path = require('path');

const FIXES = {
  'science-drill-1.html': [   // SET A
    { n: 87, find: "Jupiter's moon with an approximate diameter",
      q: ['of 30 km. and rotates around Jupiter for 692 earth days', 'of 47 km and orbits Jupiter in about 693 earth days'] }
  ],
  'science-drill-2.html': [   // SET B
    { n: 86, find: 'An allosteric enzyme has which of the following properties?',
      opts: { 2: 'Its activity changes when a molecule binds at a site other than the active site.' } }
  ],
  'science-drill-5.html': [   // SET E
    { n: 44, find: 'A balloon is filled with 3.3 L of helium gas at STP', opts: { 1: '0.15 mol' } },
    { n: 52, find: 'If you have 6.02 x 10', opts: { 2: '55.85' } }
  ],
  'science-drill-6.html': [   // SET F
    { n: 80, find: 'The sky appears blue because the dust particles', done: 'The sky appears blue because air molecules in the atmosphere',
      q: ['the dust particles in the atmosphere', 'air molecules in the atmosphere'],
      opts: ['reflect all colors of light equally', 'absorb the blue portion of the spectrum',
             'scatter long-wavelength red light the most', 'scatter short-wavelength blue light the most'], key: 3 }
  ]
};

const ENTRY = /^\["((?:[^"\\]|\\.)*)", \[((?:"(?:[^"\\]|\\.)*"(?:, )?)+)\], (\d)\]/;
const L = ['A', 'B', 'C', 'D'];

function loadQuestions(src) {
  const m = src.match(/const QUESTIONS\s*=\s*(\[[\s\S]*?\]);\s*\n\s*const letters/);
  if (!m) throw new Error('could not find the QUESTIONS array');
  return new Function('return ' + m[1])();
}

const backupDir = path.join(process.cwd(), 'backup-before-corrections');
let problems = 0;

Object.keys(FIXES).forEach(function (file) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found in this folder)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  let src = original;
  const setName = 'Set ' + String.fromCharCode(64 + parseInt(file.match(/\d+/)[0], 10));
  const report = [];
  let failed = false, changed = 0;
  const before = loadQuestions(original).length;

  FIXES[file].forEach(function (fx) {
    const needle = '["' + fx.find;
    const count = src.split(needle).length - 1;
    if (count === 0 && fx.done && src.indexOf(fx.done) !== -1) { console.log('OK    ' + setName + ' Q' + fx.n + ' (already corrected)'); return; }
    if (count !== 1) { console.log('FAIL  ' + setName + ' Q' + fx.n + ': found ' + count + ' matches for "' + fx.find + '"'); failed = true; return; }
    const idx = src.indexOf(needle);
    const m = src.slice(idx).match(ENTRY);
    if (!m) { console.log('FAIL  ' + setName + ' Q' + fx.n + ': could not read the entry'); failed = true; return; }

    let q = JSON.parse('"' + m[1] + '"');
    let opts = JSON.parse('[' + m[2] + ']');
    let key = parseInt(m[3], 10);
    const oldEntry = m[0];

    if (fx.q) {
      if (q.indexOf(fx.q[0]) === -1) {
        if (q.indexOf(fx.q[1]) !== -1) { console.log('OK    ' + setName + ' Q' + fx.n + ' (already corrected)'); return; }
        console.log('FAIL  ' + setName + ' Q' + fx.n + ': text "' + fx.q[0] + '" not found'); failed = true; return;
      }
      q = q.replace(fx.q[0], fx.q[1]);
    }
    if (Array.isArray(fx.opts)) opts = fx.opts.slice();
    else if (fx.opts) Object.keys(fx.opts).forEach(function (i) { opts[+i] = fx.opts[i]; });
    if (typeof fx.key === 'number') key = fx.key;

    const entry = '[' + JSON.stringify(q) + ', [' + opts.map(function (o) { return JSON.stringify(o); }).join(', ') + '], ' + key + ']';
    if (entry === oldEntry) { console.log('OK    ' + setName + ' Q' + fx.n + ' (already corrected)'); return; }
    src = src.slice(0, idx) + entry + src.slice(idx + oldEntry.length);
    changed++;
    report.push(setName + ' Q' + fx.n + '  ->  ' + L[key] + '. ' + opts[key]);
  });

  if (failed) { console.log('NOT SAVED  ' + file + ' (fix the failures above first)\n'); problems++; return; }
  if (!changed) return;

  try {
    const arr = loadQuestions(src);
    if (arr.length !== before) throw new Error('question count changed (' + before + ' -> ' + arr.length + ')');
    arr.forEach(function (e, i) {
      if (e.length !== 3 || e[1].length !== 4 || !(e[2] >= 0 && e[2] <= 3)) throw new Error('bad entry at Q' + (i + 1));
    });
    FIXES[file].forEach(function (fx) {
      const cur = arr[fx.n - 1][0];
      if (cur.indexOf(fx.find.slice(0, 25)) !== 0) throw new Error('Q' + fx.n + ' is not where expected (question numbering differs)');
    });
  } catch (e) {
    console.log('NOT SAVED  ' + file + ': ' + e.message + '\n'); problems++; return;
  }

  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  if (!fs.existsSync(path.join(backupDir, file))) fs.writeFileSync(path.join(backupDir, file), original);
  fs.writeFileSync(file, src);
  console.log('SAVED  ' + file + '  (' + changed + ' question' + (changed > 1 ? 's' : '') + ' corrected)');
  report.forEach(function (r) { console.log('   ' + r); });
  console.log('');
});

console.log(problems ? 'Finished with ' + problems + ' problem(s). Files with problems were left untouched.' : 'Done. Originals are in backup-before-corrections/.');

})();

console.log('\n=== 3. Change two keys in Set B (Q111, Q150) ===');
(function () {

const fs = require('fs');
const path = require('path');

const FIXES = {
  'science-drill-2.html': [   // SET B
    { n: 111, find: 'It is the centerpiece of all life sciences', key: 1 },     // Evolution
    { n: 150, find: 'The cells in the body that respond to the presence of antigens', key: 3 }   // Plasma cells
  ]
};

const ENTRY = /^\["((?:[^"\\]|\\.)*)", \[((?:"(?:[^"\\]|\\.)*"(?:, )?)+)\], (\d)\]/;
const L = ['A', 'B', 'C', 'D'];

function loadQuestions(src) {
  const m = src.match(/const QUESTIONS\s*=\s*(\[[\s\S]*?\]);\s*\n\s*const letters/);
  if (!m) throw new Error('could not find the QUESTIONS array');
  return new Function('return ' + m[1])();
}

const backupDir = path.join(process.cwd(), 'backup-before-key-changes');
let problems = 0;

Object.keys(FIXES).forEach(function (file) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found in this folder)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  let src = original;
  const setName = 'Set ' + String.fromCharCode(64 + parseInt(file.match(/\d+/)[0], 10));
  const report = [];
  let failed = false, changed = 0;
  const before = loadQuestions(original).length;

  FIXES[file].forEach(function (fx) {
    const needle = '["' + fx.find;
    const count = src.split(needle).length - 1;
    if (count === 0 && fx.done && src.indexOf(fx.done) !== -1) { console.log('OK    ' + setName + ' Q' + fx.n + ' (already corrected)'); return; }
    if (count !== 1) { console.log('FAIL  ' + setName + ' Q' + fx.n + ': found ' + count + ' matches for "' + fx.find + '"'); failed = true; return; }
    const idx = src.indexOf(needle);
    const m = src.slice(idx).match(ENTRY);
    if (!m) { console.log('FAIL  ' + setName + ' Q' + fx.n + ': could not read the entry'); failed = true; return; }

    let q = JSON.parse('"' + m[1] + '"');
    let opts = JSON.parse('[' + m[2] + ']');
    let key = parseInt(m[3], 10);
    const oldEntry = m[0];

    if (fx.q) {
      if (q.indexOf(fx.q[0]) === -1) {
        if (q.indexOf(fx.q[1]) !== -1) { console.log('OK    ' + setName + ' Q' + fx.n + ' (already corrected)'); return; }
        console.log('FAIL  ' + setName + ' Q' + fx.n + ': text "' + fx.q[0] + '" not found'); failed = true; return;
      }
      q = q.replace(fx.q[0], fx.q[1]);
    }
    if (Array.isArray(fx.opts)) opts = fx.opts.slice();
    else if (fx.opts) Object.keys(fx.opts).forEach(function (i) { opts[+i] = fx.opts[i]; });
    if (typeof fx.key === 'number') key = fx.key;

    const entry = '[' + JSON.stringify(q) + ', [' + opts.map(function (o) { return JSON.stringify(o); }).join(', ') + '], ' + key + ']';
    if (entry === oldEntry) { console.log('OK    ' + setName + ' Q' + fx.n + ' (already corrected)'); return; }
    src = src.slice(0, idx) + entry + src.slice(idx + oldEntry.length);
    changed++;
    report.push(setName + ' Q' + fx.n + '  ->  ' + L[key] + '. ' + opts[key]);
  });

  if (failed) { console.log('NOT SAVED  ' + file + ' (fix the failures above first)\n'); problems++; return; }
  if (!changed) return;

  try {
    const arr = loadQuestions(src);
    if (arr.length !== before) throw new Error('question count changed (' + before + ' -> ' + arr.length + ')');
    arr.forEach(function (e, i) {
      if (e.length !== 3 || e[1].length !== 4 || !(e[2] >= 0 && e[2] <= 3)) throw new Error('bad entry at Q' + (i + 1));
    });
    FIXES[file].forEach(function (fx) {
      const cur = arr[fx.n - 1][0];
      if (cur.indexOf(fx.find.slice(0, 25)) !== 0) throw new Error('Q' + fx.n + ' is not where expected (question numbering differs)');
    });
  } catch (e) {
    console.log('NOT SAVED  ' + file + ': ' + e.message + '\n'); problems++; return;
  }

  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  if (!fs.existsSync(path.join(backupDir, file))) fs.writeFileSync(path.join(backupDir, file), original);
  fs.writeFileSync(file, src);
  console.log('SAVED  ' + file + '  (' + changed + ' question' + (changed > 1 ? 's' : '') + ' corrected)');
  report.forEach(function (r) { console.log('   ' + r); });
  console.log('');
});

console.log(problems ? 'Finished with ' + problems + ' problem(s). Files with problems were left untouched.' : 'Done. Originals are in backup-before-key-changes/.');

})();
