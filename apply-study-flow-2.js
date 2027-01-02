// apply-study-flow-2.js - run AFTER apply-study-flow.js:  node apply-study-flow-2.js
// 1) Integrated timed exam draws 150 random questions (practice keeps all 900).
// 2) Flashcard card count includes learned cards. Safe to run twice.
const fs = require('fs');

const EDITS = {
  'science-drill-7.html': [
    ['old.length === all.length', 'old.length === 150'],
    ["try { localStorage.setItem('sd_mix_order'", "order = order.slice(0, 150);\n      try { localStorage.setItem('sd_mix_order'"],
    ['window.MIX_ORDER = order;',
     "window.MIX_ORDER = order;\n  document.querySelector('header p').textContent = order.length + ' questions - all sets mixed';\n" +
     "  document.querySelector('footer').textContent = 'Science Drill Reviewer - Integrated - ' + order.length + ' items';"]
  ],
  'study.html': [
    ["'All ' + sec.sets.length * 150 + ' questions from every set, mixed randomly'",
     "mode === 'timed' ? '150 random questions from all sets' : 'All ' + sec.sets.length * 150 + ' questions from every set, mixed randomly'"]
  ],
  'drill-tools.js': [
    ['d[SET].length === N) {\n    FIELDS', 'd[SET].length >= N) {\n    FIELDS']
  ],
  'flashcards.html': [
    ['if(c.due <= td) rev.push(i);', 'if(c.due <= td || (POOL && POOL[i] === 1)) rev.push(i);'],
    ['if(c.s !== 2 || c.due <= td) ids.push(i);', 'ids.push(i);'],
    ['POOL[k] = true;', 'POOL[k] = 1;'],
    ['S.cards[cur] = nc;', 'S.cards[cur] = nc;\n    if(POOL && POOL[cur]) POOL[cur] = 2;'],
    // an early Hard/Easy on a learned card must not push its next review further out
    ['var ivl2 = constrain(', 'if(c.due > td) return c;\n    var ivl2 = constrain(']
  ],
  'sw.js': [["'sd-v2'", "'sd-v3'"]]
};

const out = {}, fails = [];
for (const f in EDITS) {
  if (!fs.existsSync(f)) { fails.push(f + ' not found (run apply-study-flow.js first)'); continue; }
  let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  for (const [find, repl] of EDITS[f]) {
    if (s.includes(repl) && (repl.includes(find) || !s.includes(find))) continue;   // already done
    if (!s.includes(find)) { fails.push(f + ': could not find ' + find); continue; }
    s = s.replace(find, () => repl);
  }
  out[f] = s;
}
if (fails.length) { console.log('Nothing changed:\n  ' + fails.join('\n  ')); process.exit(1); }

// explanations for Integrated, only if drill-tools.js already has the "Why:" box
out['drill-tools.js'] = out['drill-tools.js'].replace('if (d && Array.isArray(d[SET]) && d[SET].length === N) { EXPL',
  "if (d && SET === 'G') d.G = [].concat(d.A, d.B, d.C, d.D, d.E, d.F);\n  if (d && Array.isArray(d[SET]) && d[SET].length >= N) { EXPL");

for (const f in out) { fs.writeFileSync(f, out[f]); console.log('SAVED ' + f); }
console.log('\nDone. Test, then commit and push.');
