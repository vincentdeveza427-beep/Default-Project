/* Science Drills - shared game layer.
   Everything (XP, level, achievements, quests) is DERIVED from the rows returned by /api/activity,
   so no database changes are needed and the numbers can never drift out of sync. */
(function () {
'use strict';
var SD = window.SD = {};
SD.SETS = ['A', 'B', 'C', 'D', 'E', 'F'];
SD.COLORS = { A: '#28e0c5', B: '#5aa9ff', C: '#ffc857', D: '#ff6b7a', E: '#a78bfa', F: '#34d399' };
SD.TIER = {
  bronze: { xp: 25, name: 'Bronze', color: '#d08b4d' },
  silver: { xp: 50, name: 'Silver', color: '#c3cddb' },
  gold:   { xp: 100, name: 'Gold', color: '#ffc857' },
  epic:   { xp: 250, name: 'Epic', color: '#a78bfa' }
};

/* ---------- auth / data ---------- */
SD.token = function () { try { return localStorage.getItem('sd_token'); } catch (e) { return null; } };
SD.uid = function () {
  var t = SD.token(); if (!t) return null;
  try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).id; } catch (e) { return null; }
};
// Resolves rows, or null when logged out / session expired. Rejects on network errors.
SD.fetchRows = function () {
  var t = SD.token(); if (!t) return Promise.resolve(null);
  return fetch('/api/activity', { headers: { Authorization: 'Bearer ' + t } }).then(function (r) {
    if (r.status === 401) { try { localStorage.removeItem('sd_token'); } catch (e) {} return null; }
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  });
};

/* ---------- helpers ---------- */
function pad(n) { return (n < 10 ? '0' : '') + n; }
function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function dnum(k) { var p = k.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
function pct(r) { return r.total ? r.score / r.total * 100 : 0; }
function dayOf(r) { return r.day ? String(r.day).slice(0, 10) : dkey(new Date(r.created_at)); }
function when(r) { return new Date(r.updated_at || r.created_at); }
SD.today = function () { return dkey(new Date()); };
SD.dkey = dkey;

/* ---------- XP and levels ---------- */
// exam: 5 XP per correct answer + 30 for finishing + accuracy bonus.  flashcards: 2 XP per review + 10 per card learned.
SD.XP_RULES = { examCorrect: 5, examFinish: 30, review: 2, cardLearned: 10 };
function examXp(r) {
  var p = pct(r);
  return r.score * 5 + 30 + (p >= 90 ? 100 : p >= 75 ? 50 : p >= 60 ? 20 : 0);
}
function thr(L) { return Math.round(60 * Math.pow(L - 1, 1.7)); }
var RANKS = [[1, 'Curious Cadet'], [3, 'Lab Intern'], [5, 'Field Researcher'], [8, 'Junior Scientist'],
             [12, 'Senior Scientist'], [17, 'Principal Investigator'], [23, 'Nobel Candidate'], [30, 'Science Legend']];
SD.levelInfo = function (xp) {
  var L = 1; while (xp >= thr(L + 1)) L++;
  var base = thr(L), next = thr(L + 1), title = RANKS[0][1];
  RANKS.forEach(function (r) { if (L >= r[0]) title = r[1]; });
  return { level: L, xp: xp, into: xp - base, need: next - base, pct: Math.min(100, (xp - base) / (next - base) * 100), title: title, nextAt: next };
};

/* ---------- achievements ---------- */
function A(id, icon, name, desc, tier, fn, unit) { return { id: id, icon: icon, name: name, desc: desc, tier: tier, fn: fn, unit: unit || '' }; }
SD.ACHIEVEMENTS = [
  A('first', '🚀', 'First Steps', 'Finish a study session while logged in.', 'bronze', function (s) { return [s.days.length ? 1 : 0, 1]; }),
  A('rookie', '📝', 'Exam Rookie', 'Finish your first timed exam.', 'bronze', function (s) { return [s.examCount, 1]; }),
  A('exam5', '📚', 'Regular Tester', 'Finish 5 timed exams.', 'silver', function (s) { return [s.examCount, 5]; }),
  A('exam15', '🏛️', 'Exam Veteran', 'Finish 15 timed exams.', 'gold', function (s) { return [s.examCount, 15]; }),
  A('pass', '✅', 'Passing Grade', 'Score 75% or higher on an exam.', 'silver', function (s) { return [s.bestPct, 75]; }, '%'),
  A('ace', '🏅', 'Ace', 'Score 90% or higher on an exam.', 'gold', function (s) { return [s.bestPct, 90]; }, '%'),
  A('perfect', '💎', 'Flawless', 'Score 100% on an exam.', 'epic', function (s) { return [s.bestPct, 100]; }, '%'),
  A('nonblank', '🧩', 'No Blanks', 'Finish an exam without leaving any item unanswered.', 'silver', function (s) { return [s.clean ? 1 : 0, 1]; }),
  A('brain', '🧠', 'Brainiac', 'Answer 500 exam questions correctly (total).', 'gold', function (s) { return [s.correct, 500]; }),
  A('speed', '⚡', 'Speed Runner', 'Finish an exam in under 90 minutes with 70%+.', 'silver', function (s) { return [s.speedRun ? 1 : 0, 1]; }),
  A('improver', '📈', 'Rising Star', 'Beat your previous score on the same set by 10+ points.', 'silver', function (s) { return [s.improved ? 1 : 0, 1]; }),
  A('triple', '🔱', 'Triple Threat', 'Reach 85%+ best score on 3 different sets.', 'gold', function (s) { return [s.sets85, 3]; }),
  A('cards25', '🃏', 'Card Collector', 'Learn 25 flashcards.', 'bronze', function (s) { return [s.learned, 25]; }),
  A('cards150', '🗂️', 'Deck Cleared', 'Learn 150 flashcards.', 'silver', function (s) { return [s.learned, 150]; }),
  A('cards450', '🏰', 'Memory Palace', 'Learn 450 flashcards.', 'gold', function (s) { return [s.learned, 450]; }),
  A('cards900', '🌌', 'Walking Encyclopedia', 'Learn all 900 flashcards.', 'epic', function (s) { return [s.learned, 900]; }),
  A('rev100', '🔥', 'Warming Up', 'Complete 100 flashcard reviews.', 'bronze', function (s) { return [s.reviews, 100]; }),
  A('rev500', '⚙️', 'Review Machine', 'Complete 500 flashcard reviews.', 'silver', function (s) { return [s.reviews, 500]; }),
  A('rev2000', '🛠️', 'Relentless', 'Complete 2,000 flashcard reviews.', 'gold', function (s) { return [s.reviews, 2000]; }),
  A('easy', '😎', 'Easy Does It', 'Rate 70%+ of 200+ reviews as Easy.', 'silver', function (s) { return [s.reviews >= 200 ? Math.round(s.goodPct) : 0, 70]; }, '%'),
  A('streak3', '📅', 'On a Roll', 'Study 3 days in a row.', 'bronze', function (s) { return [s.bestStreak, 3]; }, ' days'),
  A('streak7', '🗓️', 'Week Warrior', 'Study 7 days in a row.', 'silver', function (s) { return [s.bestStreak, 7]; }, ' days'),
  A('streak30', '🌋', 'Unstoppable', 'Study 30 days in a row.', 'epic', function (s) { return [s.bestStreak, 30]; }, ' days'),
  A('explorer', '🧭', 'Set Explorer', 'Study from all 6 sets.', 'gold', function (s) { return [s.setsTouched, 6]; }),
  A('night', '🦉', 'Night Owl', 'Study between 10 PM and 4 AM.', 'bronze', function (s) { return [s.night ? 1 : 0, 1]; }),
  A('early', '🌅', 'Early Bird', 'Study between 5 AM and 8 AM.', 'bronze', function (s) { return [s.early ? 1 : 0, 1]; })
];

/* ---------- compute everything from raw rows ---------- */
SD.compute = function (rowsIn) {
  var rows = (rowsIn || []).slice().sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
  var s = { rows: rows, exams: [], xpByDay: {}, dayAct: {}, flashDaily: {}, perSet: {} };
  SD.SETS.forEach(function (L) { s.perSet[L] = { attempts: 0, avg: 0, best: 0, learned: 0, touched: false, _sum: 0 }; });
  var dayset = {}, learnedMax = {}, bySet = {};
  var baseExam = 0, baseFlash = 0, reviews = 0, ag = 0, hd = 0, gd = 0, correct = 0, night = false, early = false;
  var speedRun = false, clean = false;

  rows.forEach(function (r) {
    var L = r.set_letter, day = dayOf(r), hr = when(r).getHours();
    dayset[day] = 1;
    if (s.perSet[L]) s.perSet[L].touched = true;
    if (hr >= 22 || hr < 4) night = true;
    if (hr >= 5 && hr < 8) early = true;
    var da = s.dayAct[day] || (s.dayAct[day] = { reviews: 0, exams: 0, bestExam: 0 });
    if (r.mode !== 'exam') return;
    var p = pct(r), x = examXp(r);
    var e = { set: L, pct: p, score: r.score, total: r.total, unanswered: r.unanswered || 0,
              dur: r.duration_sec ? r.duration_sec / 60 : null, day: day, date: when(r), xp: x };
    s.exams.push(e);
    baseExam += x; correct += r.score;
    s.xpByDay[day] = (s.xpByDay[day] || 0) + x;
    da.exams++; da.bestExam = Math.max(da.bestExam, p);
    (bySet[L] = bySet[L] || []).push(e);
    var ps = s.perSet[L];
    if (ps) { ps.attempts++; ps._sum += p; ps.best = Math.max(ps.best, p); }
    if (e.dur !== null && e.dur < 90 && p >= 70) speedRun = true;
    if (e.unanswered === 0 && e.total >= 100) clean = true;
  });

  // flashcards: one row per set/day. "learned" only ever counts up so XP never goes backwards.
  rows.filter(function (r) { return r.mode === 'flashcards'; })
    .sort(function (a, b) { var da = dayOf(a), db = dayOf(b); return da < db ? -1 : da > db ? 1 : new Date(a.created_at) - new Date(b.created_at); })
    .forEach(function (r) {
      var L = r.set_letter, day = dayOf(r), prev = learnedMax[L] || 0;
      var delta = Math.max(0, r.score - prev);
      learnedMax[L] = Math.max(prev, r.score);
      var x = r.reviews * 2 + delta * 10;
      baseFlash += x; s.xpByDay[day] = (s.xpByDay[day] || 0) + x;
      reviews += r.reviews; ag += r.again; hd += r.hard; gd += r.good;
      s.dayAct[day].reviews += r.reviews;
      var fd = s.flashDaily[day] || (s.flashDaily[day] = { again: 0, hard: 0, good: 0 });
      fd.again += r.again; fd.hard += r.hard; fd.good += r.good;
    });

  var learned = 0, sets85 = 0, touched = 0, improved = false;
  SD.SETS.forEach(function (L) {
    var ps = s.perSet[L];
    ps.learned = learnedMax[L] || 0; learned += ps.learned;
    ps.avg = ps.attempts ? ps._sum / ps.attempts : 0;
    if (ps.best >= 85) sets85++;
    if (ps.touched) touched++;
    var list = bySet[L] || [];
    for (var i = 1; i < list.length; i++) if (list[i].pct - list[i - 1].pct >= 10) improved = true;
  });

  // streaks
  var days = Object.keys(dayset).sort(), best = 0, run = 0, prev = null, have = {};
  days.forEach(function (d) { var n = dnum(d); have[n] = 1; run = (prev !== null && n - prev === 1) ? run + 1 : 1; prev = n; best = Math.max(best, run); });
  var cur = 0, t = dnum(SD.today()), n = have[t] ? t : t - 1;
  while (have[n]) { cur++; n--; }

  var pcts = s.exams.map(function (e) { return e.pct; });
  var rv = ag + hd + gd;
  s.days = days; s.streak = cur; s.bestStreak = best;
  s.examCount = s.exams.length;
  s.bestPct = pcts.length ? Math.max.apply(null, pcts) : 0;
  s.avgPct = pcts.length ? pcts.reduce(function (a, b) { return a + b; }, 0) / pcts.length : 0;
  s.correct = correct; s.learned = learned; s.reviews = reviews;
  s.again = ag; s.hard = hd; s.good = gd; s.goodPct = rv ? gd / rv * 100 : 0;
  s.setsTouched = touched; s.sets85 = sets85; s.improved = improved;
  s.night = night; s.early = early; s.speedRun = speedRun; s.clean = clean;
  s.unansweredTotal = s.exams.reduce(function (a, e) { return a + e.unanswered; }, 0);
  s.questionsTotal = s.exams.reduce(function (a, e) { return a + e.total; }, 0);

  // XP timeline
  var cum = 0;
  s.timeline = Object.keys(s.xpByDay).sort().map(function (d) { cum += s.xpByDay[d]; return { day: d, xp: s.xpByDay[d], cum: cum }; });

  // achievements
  s.achievements = SD.ACHIEVEMENTS.map(function (d) {
    var r = d.fn(s), c = r[0], g = r[1];
    return { id: d.id, icon: d.icon, name: d.name, desc: d.desc, tier: d.tier, unit: d.unit,
             cur: c, goal: g, done: c >= g, ratio: Math.min(1, c / g), xp: SD.TIER[d.tier].xp };
  });
  s.unlocked = s.achievements.filter(function (a) { return a.done; }).length;
  s.nextUp = s.achievements.filter(function (a) { return !a.done; }).sort(function (a, b) { return b.ratio - a.ratio; })[0] || null;
  s.baseXp = baseExam + baseFlash;
  s.bonusXp = s.achievements.reduce(function (a, d) { return a + (d.done ? d.xp : 0); }, 0);
  s.xp = s.baseXp + s.bonusXp;
  s.lvl = SD.levelInfo(s.xp);

  // daily quests
  var td = s.dayAct[SD.today()] || { reviews: 0, exams: 0, bestExam: 0 };
  s.quests = [
    { icon: '🃏', label: 'Review 20 flashcards', cur: td.reviews, goal: 20 },
    { icon: '⏱️', label: 'Finish a timed exam', cur: td.exams, goal: 1 },
    { icon: '🎯', label: 'Score 75%+ on an exam', cur: Math.floor(td.bestExam), goal: 75, unit: '%' }
  ].map(function (q) { q.done = q.cur >= q.goal; q.ratio = Math.min(1, q.cur / q.goal); return q; });
  return s;
};

/* ---------- avatars (profile pictures) ---------- */
SD.AVATAR_EMOJIS = ['🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🐢', '🐬', '🦁', '🐯', '🐵', '🐧',
                     '🦋', '🐝', '🚀', '🔬', '🧪', '🧬', '🪐', '⚛️', '🌋', '🧲', '💡', '🔭'];
SD.AVATAR_COLORS = ['#28e0c5', '#5aa9ff', '#ffc857', '#ff6b7a', '#a78bfa', '#34d399', '#fb923c', '#f472b6'];
SD.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};
// av: { kind:'emoji', emoji, color } | { kind:'img', url } | null (-> colored circle with the first letter of the name)
SD.avatarHtml = function (av, name, size) {
  size = size || 40;
  var st = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.5) + 'px';
  if (av && av.kind === 'img' && av.url) return '<span class="av" style="' + st + '"><img src="' + SD.esc(av.url) + '" alt=""></span>';
  var bg, txt;
  if (av && av.kind === 'emoji') { bg = av.color; txt = av.emoji; }
  else {
    var s = String(name || '?').trim(), h = 0, i;
    for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    bg = SD.AVATAR_COLORS[h % SD.AVATAR_COLORS.length]; txt = (s.charAt(0) || '?').toUpperCase();
  }
  return '<span class="av" style="' + st + ';background:' + SD.esc(bg) + '">' + SD.esc(txt) + '</span>';
};

/* ---------- toasts, level-up, confetti ---------- */
function box() {
  var b = document.getElementById('sd-toasts');
  if (!b) { b = document.createElement('div'); b.id = 'sd-toasts'; document.body.appendChild(b); }
  return b;
}
SD.toast = function (o) {
  var el = document.createElement('div');
  el.className = 'sd-toast ' + (o.kind || '');
  el.innerHTML = '<div class="ic"></div><div class="tx"><b></b><span></span></div>';
  el.querySelector('.ic').textContent = o.icon || '⭐';
  el.querySelector('b').textContent = o.title || '';
  el.querySelector('span').textContent = o.text || '';
  box().appendChild(el);
  requestAnimationFrame(function () { el.classList.add('in'); });
  setTimeout(function () { el.classList.remove('in'); setTimeout(function () { el.remove(); }, 400); }, o.ms || 5200);
};
SD.confetti = function () {
  var c = document.createElement('canvas'); c.className = 'sd-confetti';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  var g = c.getContext('2d'), cols = ['#28e0c5', '#5aa9ff', '#ffc857', '#ff6b7a', '#a78bfa'], P = [];
  for (var i = 0; i < 140; i++) P.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: Math.random() * 4 - 2, vy: 2 + Math.random() * 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: Math.random() * .3 - .15, c: cols[i % cols.length] });
  var t0 = performance.now();
  (function f(t) {
    g.clearRect(0, 0, c.width, c.height);
    P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); g.restore(); });
    if (t - t0 < 3200) requestAnimationFrame(f); else c.remove();
  })(t0);
};
SD.levelUp = function (lvl) {
  var bg = document.createElement('div'); bg.className = 'sd-levelup';
  bg.innerHTML = '<div class="box"><div class="kicker">LEVEL UP!</div><div class="big"></div><div class="rk"></div><p>Keep going. Every drill counts.</p><button class="btn">Continue</button></div>';
  bg.querySelector('.big').textContent = lvl.level;
  bg.querySelector('.rk').textContent = lvl.title;
  bg.querySelector('button').onclick = function () { bg.remove(); };
  document.body.appendChild(bg); SD.confetti();
};

/* Fetch latest rows, compare with what this user has already seen, announce anything new.
   First run per user just stores a baseline (so existing history does not spam toasts). */
SD.check = function (o) {
  o = o || {};
  return SD.fetchRows().then(function (rows) {
    if (!rows) return null;
    var s = SD.compute(rows), uid = SD.uid();
    if (!uid) return s;
    var key = 'sd_seen_' + uid, seen = null;
    try { seen = JSON.parse(localStorage.getItem(key)); } catch (e) {}
    var now = { level: s.lvl.level, xp: s.xp, ach: s.achievements.filter(function (a) { return a.done; }).map(function (a) { return a.id; }) };
    if (seen && seen.ach) {
      var gained = s.xp - seen.xp, d = 0;
      if (o.xp && gained > 0) SD.toast({ icon: '✨', title: '+' + gained + ' XP', text: 'Progress saved to your profile.', kind: 'xp', ms: 3500 });
      s.achievements.filter(function (a) { return a.done && seen.ach.indexOf(a.id) < 0; }).forEach(function (a) {
        setTimeout(function () { SD.toast({ icon: a.icon, title: 'Achievement unlocked: ' + a.name, text: a.desc + '  +' + a.xp + ' XP', kind: 'ach ' + a.tier, ms: 6500 }); }, 600 + (d++) * 900);
      });
      if (s.lvl.level > seen.level) setTimeout(function () { SD.levelUp(s.lvl); }, 500);
    }
    try { localStorage.setItem(key, JSON.stringify(now)); } catch (e) {}
    return s;
  }).catch(function () { return null; });
};
})();

/* ---------- sdIcons: swap emoji for line icons ---------- */
(function () {
  /* sd-redesign */ var I = {
    '📖':'M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 7v14',
    '🎓':'M2 9l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5',
    '🔬':'M6 21h12M10 3h4v10h-4zM12 13v3M8 17a7 7 0 0 0 11-6',
    '✍':'M4 20l4-1L19 8l-3-3L5 16z',
    '💬':'M4 5h16v11H9l-5 4z',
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
  var re = new RegExp('(' + Object.keys(I).join('|') + ')\uFE0F?', 'g');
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

/* sd-offline */
(function () {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (window.parent !== window) return;
  var scr; // sd-offline-screen
  function show() {
    if (navigator.onLine) { if (scr) { scr.remove(); scr = null; } return; }
    if (scr) return;
    scr = document.createElement('div');
    scr.setAttribute('role', 'alertdialog');
    scr.setAttribute('aria-modal', 'true');
    scr.setAttribute('aria-labelledby', 'sd-off-t');
    scr.style.cssText = 'position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:20px;background:rgba(15,23,32,.96)';
    scr.innerHTML = '<div style="max-width:380px;width:100%;box-sizing:border-box;text-align:left;padding:24px;border-radius:12px;background:#17222e;border:1px solid #2a3949;color:#eaf0f6;font:15px/1.5 system-ui,sans-serif">' +
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3cc8b4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l3 3v15H5zM8 13l3 3 5-6"/></svg>' +
      '<h2 id="sd-off-t" style="margin:12px 0 8px;font-size:20px">Your work is saved</h2>' +
      '<p style="margin:0 0 20px;color:#9aabbd">You are offline. Your work is saved on this device, so keep using this browser.</p>' +
      '<button type="button" style="width:100%;min-height:44px;border:0;border-radius:8px;background:#3cc8b4;color:#0f1720;font:700 15px system-ui,sans-serif;cursor:pointer">Continue offline</button></div>';
    document.body.appendChild(scr);
    var b = scr.querySelector('button');
    var box = scr;
    b.onclick = function () { box.style.display = 'none'; };
    b.focus();
  }
  window.addEventListener('online', show);
  window.addEventListener('offline', show);
  show();
})();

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
