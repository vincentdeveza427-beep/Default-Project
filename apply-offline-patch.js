// apply-offline-patch.js - run in your project folder:  node apply-offline-patch.js
// Adds sw.js (offline pages), offline resume for timed exams, and automatic upload of waiting results.
// Never touches intro.js. Originals go to ./backup-before-offline/. Safe to run twice.
const fs = require('fs');
const MARK = 'sd-offline';

const SW = `// ${MARK}: network first, saved copy when there is no internet. API calls are never cached.
var CACHE = 'sd-v1';
var FILES = ['index.html','timed.html','flashcards.html','progress.html','leaderboard.html','profile.html',
  'general-education.html','professional-education.html','majorship.html','general-science.html',
  'science-drill-1.html','science-drill-2.html','science-drill-3.html','science-drill-4.html','science-drill-5.html','science-drill-6.html',
  'theme.css','drill.css','game.js','intro.js','drill-tools.js','question-fields.json','explanations.json'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); }));
  }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/api/') === 0) return;
  var key = u.pathname === '/' ? '/index.html' : u.pathname;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copy = r.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(key, copy); })); }
    return r;
  }).catch(function () {
    return caches.match(key).then(function (r) { return r || Response.error(); });
  }));
});
`;

const CLIENT = `
/* ${MARK} */
(function () {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (window.parent !== window) return;
  var bar;
  function show() {
    if (!bar) {
      bar = document.createElement('div');
      bar.setAttribute('role', 'status');
      bar.textContent = 'No internet. Your work is being saved on this device.';
      bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;margin:auto;max-width:420px;z-index:200;padding:10px 14px;border-radius:8px;background:#f4c062;color:#1a1200;font-weight:700;font-size:.85rem;pointer-events:none';
      document.body.appendChild(bar);
    }
    bar.style.display = navigator.onLine ? 'none' : 'block';
  }
  window.addEventListener('online', show);
  window.addEventListener('offline', show);
  if (!navigator.onLine) show();
})();
`;

// uploads exam results that were finished offline (timed.html does its own upload)
const UPLOAD = `
(function () {
  if (location.pathname.indexOf('timed.html') >= 0) return;
  var busy = false;
  function upload() {
    var t = window.SD && SD.token(), id = t && SD.uid();
    if (!id || busy || !navigator.onLine) return;
    var key = 'sd_pending_' + id, q = [];
    try { q = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
    if (!q.length) return;
    busy = true;
    fetch('/api/activity', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(q[0]) })
      .then(function (r) {
        busy = false;
        if (!r.ok && r.status !== 400) return;
        var now = JSON.parse(localStorage.getItem(key)) || [];
        now.shift();
        localStorage.setItem(key, JSON.stringify(now));
        upload();
      }).catch(function () { busy = false; });
  }
  window.addEventListener('online', upload);
  upload();
})();
`;

fs.mkdirSync('backup-before-offline', { recursive: true });
let problems = 0;
function patch(file, edits, append) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (original.includes(MARK)) { console.log('OK    ' + file + ' (already patched)'); return; }
  let src = original.replace(/\r\n/g, '\n');
  for (const [find, repl] of edits) {
    if (!src.includes(find)) { console.log('FAIL  ' + file + ': could not find ' + find); problems++; return; }
    src = src.replace(find, () => repl);
  }
  fs.writeFileSync('backup-before-offline/' + file, original);
  fs.writeFileSync(file, src + (append || ''));
  console.log('SAVED ' + file);
}

fs.writeFileSync('sw.js', SW);
console.log('NEW   sw.js');
patch('server.js', [['explanations\\.json)?$/', 'explanations\\.json|sw\\.js)?$/']], '\n// ' + MARK + '\n');
patch('game.js', [], CLIENT + UPLOAD);
patch('drill-tools.js', [], CLIENT);
patch('timed.html', [
  ['user = u; init();', "/* " + MARK + " */ user = u; try{ localStorage.setItem('sd_user', JSON.stringify(u)); }catch(e){} init();"],
  [".catch(function(){ blocked('Cannot reach the server',", `.catch(function(){
      // offline: let the same student resume an exam already started on this device
      var c = null;
      try{ c = JSON.parse(localStorage.getItem('sd_user')); }catch(e){}
      if(c && c.id === SD.uid() && localStorage.getItem('sd_timed_' + setFile + '_' + c.id)){ user = c; init(); return; }
      blocked('Cannot reach the server',`],
  ['    flushPending();\n', "    flushPending();\n    window.addEventListener('online', flushPending);\n"],
  ["$('clock').className = 'done';", "$('clock').className = 'done';\n    setTimeout(function(){ if(!navigator.onLine) $('status').textContent = 'Saved on this device. It will upload when you are online.'; }, 0);"]
]);

console.log(problems ? '\nFinished with ' + problems + ' problem(s); those files were left untouched.' : '\nAll done. Test, then commit and push.');
