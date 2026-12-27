// load-test.js - pretend to be several students using the site at the same time.
// Usage:  node load-test.js https://YOUR-SITE.onrender.com 10
// Needs Node 18 or newer. Signups are limited to 20 per hour per network by server.js.

const BASE = (process.argv[2] || '').replace(/\/+$/, '');
const N = Math.min(20, Math.max(1, parseInt(process.argv[3], 10) || 10));
if (!/^https?:\/\//.test(BASE)) {
  console.log('Usage: node load-test.js https://YOUR-SITE.onrender.com 10');
  process.exit(1);
}

const run = Date.now().toString(36);
const today = new Date().toISOString().slice(0, 10);
const users = Array.from({ length: N }, (_, i) => ({
  name: `loadtest_${run}_${i}`,
  email: `loadtest_${run}_${i}@example.com`,
  password: 'loadtest123',
  token: null
}));
let failures = 0;

async function call(method, path, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const r = await fetch(BASE + path, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(90000)
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${text.slice(0, 120)}`);
  try { return JSON.parse(text); } catch { return text; }
}

// Runs one step for every student at the same moment and reports the timing.
async function step(label, fn, list = users) {
  const times = [];
  const errors = [];
  await Promise.all(list.map(async (u) => {
    const start = Date.now();
    try { await fn(u); times.push(Date.now() - start); }
    catch (e) { errors.push(e.message); }
  }));
  failures += errors.length;
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const max = times.length ? Math.max(...times) : 0;
  console.log(`${label.padEnd(16)} ok ${times.length}/${list.length}   average ${avg} ms   slowest ${max} ms`);
  if (errors.length) console.log('   first error: ' + errors[0]);
}

(async () => {
  console.log(`Testing ${BASE} with ${N} students\n`);
  try { await call('GET', '/'); } // wakes a sleeping server so it does not skew the timings
  catch (e) { console.log('Cannot reach the site: ' + e.message); process.exit(1); }

  await step('Sign up', async (u) => { u.token = (await call('POST', '/api/signup', null, u)).token; });
  const signed = users.filter((u) => u.token);
  if (!signed.length) return console.log('\nNo accounts were created, so the test stopped.');

  await step('Hide from board', (u) => call('PUT', '/api/profile', u.token, { hide: true }), signed);
  await step('Log in', (u) => call('POST', '/api/login', null, u), signed);
  await step('Open drill page', () => call('GET', '/science-drill-1.html'), signed);
  await step('Submit exam', (u) => call('POST', '/api/activity', u.token,
    { mode: 'exam', set: 'A', score: 100, total: 150, unanswered: 0, durationSec: 3600, day: today }), signed);
  await step('Check saved', async (u) => {
    const rows = await call('GET', '/api/activity', u.token);
    if (rows.length !== 1) throw new Error('expected 1 saved exam, found ' + rows.length);
  }, signed);
  await step('Leaderboard', (u) => call('GET', '/api/leaderboard?period=day&today=' + today, u.token), signed);

  console.log(failures ? `\n${failures} request(s) failed.` : '\nAll requests succeeded.');
  console.log("Clean up in Supabase SQL Editor:  delete from users where email like 'loadtest%@example.com';");
})();
