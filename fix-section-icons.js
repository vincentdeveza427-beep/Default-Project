// fix-section-icons.js - run in your project folder:  node fix-section-icons.js
const fs = require('fs');
const svg = d => '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
const BOOK = svg('M12 7c-2-2-5-2-9-2v13c4 0 7 0 9 2 2-2 5-2 9-2V5c-4 0-7 0-9 2zM12 7v13');
const CAP = svg('M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6');
const FLASK = svg('M9 3h6M10 3v6l-5 10a1.500 1.500 0 0 0 1.400 2h11.200a1.500 1.500 0 0 0 1.400-2L14 9V3M7.500 15h9');

function edit(file, change) {
  if (!fs.existsSync(file)) return console.log('SKIP  ' + file + ' (not found)');
  const src = fs.readFileSync(file, 'utf8');
  const out = change(src);
  if (out === src) return console.log('OK    ' + file + ' (nothing to change)');
  fs.writeFileSync(file + '.bak-icons', src);
  fs.writeFileSync(file, out);
  console.log('SAVED ' + file);
}

// 1) remove the empty square
edit('theme.css', s => s.replace('.sec .ic::before,', ''));
// 2) section cards on the home page
edit('index.html', s => [['general-education', BOOK], ['professional-education', CAP], ['majorship', FLASK]].reduce(
  (t, [page, icon]) => t.replace(new RegExp('(href="' + page + '\\.html"><div class="ic">)[\\s\\S]*?(</div>)'), (m, a, b) => a + icon + b), s));
// 3) the General Science card on the Majorship page
edit('majorship.html', s => s.replace(/"icon":\s*"(?:[^"\\]|\\.)*"/, () => '"icon": ' + JSON.stringify(FLASK)));
