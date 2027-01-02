// sd-offline: network first, saved copy when there is no internet. API calls are never cached.
var CACHE = 'sd-v3';
var FILES = ['index.html','timed.html','flashcards.html','progress.html','leaderboard.html','profile.html','goals.html','feedback.html',
  'general-education.html','professional-education.html','majorship.html','general-science.html',
  'science-drill-1.html','science-drill-2.html','science-drill-3.html','science-drill-4.html','science-drill-5.html','science-drill-6.html','science-drill-7.html','study.html',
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
