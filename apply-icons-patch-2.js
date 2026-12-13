// apply-icons-patch-2.js  -  run after apply-icons-patch.js:  node apply-icons-patch-2.js
// Shows SVG line icons instead of emoji (badges, goals, pills, medals, toasts). Avatars and usernames are not touched.
const fs = require('fs');

const BLOCK = `
/* ---------- sdIcons: swap emoji for line icons ---------- */
(function () {
  var I = {
    '🚀':'M12 3c4 2 5 7 3 12H9C7 10 8 5 12 3zM9 13l-3 3v3l4-2M15 13l3 3v3l-4-2M12 18v3',
    '📝':'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
    '📚':'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 1 16-4 .5z',
    '🏛':'M3 9l9-5 9 5zM5 11v7M10 11v7M14 11v7M19 11v7M3 21h18',
    '✅':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
    '🏅':'M12 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8 10L5 3h5l2 5 2-5h5l-3 7',
    '💎':'M7 4h10l4 6-9 11-9-11zM3 10h18',
    '🧩':'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 16.5h7M16.5 13v7',
    '🧠':'M9 4a3 3 0 0 0-3 3 4 4 0 0 0 0 8 3 3 0 0 0 6 2V6a3 2 0 0 0-3-2zM12 6a3 2 0 0 1 6 1 4 4 0 0 1 0 8 3 3 0 0 1-6 2',
    '⚡':'M13 2L4 14h6l-1 8 9-12h-6z',
    '📈':'M3 17l6-6 4 4 8-8M15 7h6v6',
    '📉':'M3 7l6 6 4-4 8 8M15 17h6v-6',
    '🔱':'M12 3v18M5 4v5a7 5 0 0 0 14 0V4M9 21h6',
    '🃏':'M3 7h14v14H3zM7 3h14v14',
    '🗂':'M3 6h6l2 3h10v11H3z',
    '🏰':'M4 21V4h3v3h3V4h4v3h3V4h3v17zM10 21v-5h4v5',
    '🌌':'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 3v4M17 5h4',
    '🔥':'M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 2-2 0-6 1-9z',
    '⚙':'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    '🛠':'M14 7a5 5 0 0 0 6 6l-8 8-3-3 8-8M4 4l6 6',
    '😎':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 15q4 3 8 0M8 9h.01M16 9h.01',
    '📅':'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
    '🗓':'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h8M8 17h5',
    '🌋':'M2 21l7-11h6l7 11zM10 6V3M14 7l2-3',
    '🧭':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM16 8l-2 6-6 2 2-6z',
    '🦉':'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z',
    '🌅':'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M4 11l2 2M20 11l-2 2M9 7l3-3 3 3',
    '⏱':'M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 14v-4M9 2h6',
    '🎯':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    '✨':'M10 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4',
    '🏁':'M5 21V4h14v9H5M10 4v9M14 4v9',
    '🏆':'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v6M8 21h8',
    '📊':'M4 20h16M7 20v-7M12 20V5M17 20v-10',
    '💪':'M4 8v8M7 5v14M17 5v14M20 8v8M7 12h10',
    '❓':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9a3 3 0 1 1 3 3v2M12 17h.01',
    '⭐':'M12 3l3 6 6 1-4.5 4 1 7-5.500-3-5.500 3 1-7L3 10l6-1z',
    '🎉':'M4 20l5-12 7 7zM14 6l2-2M18 10h3M13 3v2',
    '☁':'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.500 3.500 0 0 1 0 7z'
  };
  var medals = { '🥇':'#ffc857', '🥈':'#c3cddb', '🥉':'#d08b4d' };
  Object.keys(medals).forEach(function (k) { I[k] = I['🏅']; });
  var re = new RegExp('(' + Object.keys(I).join('|') + ')\\uFE0F?', 'g');
  var SKIP = 'script,style,textarea,option,svg,.av,#emojis,.nm,.pname,#tbl,#quizContainer,.q,.opt,.ans';

  function svg(k) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var a = { 'class':'sdi', viewBox:'0 0 24 24', width:'1em', height:'1em', fill:'none', stroke: medals[k] || 'currentColor',
      'stroke-width':'2', 'stroke-linecap':'round', 'stroke-linejoin':'round', 'aria-hidden':'true',
      style:'vertical-align:-.125em;flex:none' };
    for (var n in a) s.setAttribute(n, a[n]);
    var p = document.createElementNS(s.namespaceURI, 'path');
    p.setAttribute('d', I[k]); s.appendChild(p);
    return s;
  }
  function swap(t) {
    if (!t.parentElement || t.parentElement.closest(SKIP)) return;
    var parts = t.nodeValue.split(re);
    if (parts.length < 2) return;
    var f = document.createDocumentFragment();
    parts.forEach(function (x, i) { f.appendChild(i % 2 ? svg(x) : document.createTextNode(x)); });
    t.replaceWith(f);
  }
  function scan(node) {
    if (node.nodeType === 3) return swap(node);
    if (node.nodeType !== 1) return;
    var w = document.createTreeWalker(node, 4), list = [], t;
    while ((t = w.nextNode())) list.push(t);
    list.forEach(swap);
  }
  function start() {
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(scan); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
`;

fs.mkdirSync('backup-before-icons-2', { recursive: true });
function patch(file, done, change) {
  if (!fs.existsSync(file)) return console.log('SKIP  ' + file + ' (not found)');
  const src = fs.readFileSync(file, 'utf8');
  if (done(src)) return console.log('OK    ' + file + ' (nothing to do)');
  fs.writeFileSync('backup-before-icons-2/' + file, src);
  fs.writeFileSync(file, change(src));
  console.log('SAVED ' + file);
}
patch('game.js', (s) => s.includes('sdIcons'), (s) => s + BLOCK);
// the first patch's ".ic" rule also squeezed the "Next badge" icon box, so limit it to SVGs
patch('index.html', (s) => !/^\.ic\{/m.test(s), (s) => s.replace(/^\.ic\{/m, 'svg.ic{'));
