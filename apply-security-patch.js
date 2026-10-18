// apply-security-patch.js  (v2 - works with Windows line endings and slightly different server.js text)
// Run from the folder that contains server.js, render.yaml, supabase.sql and supabase-profiles.sql:
//     node apply-security-patch.js
// Fix 1 - server.js: admin rights come ONLY from the "role" column in the users table (ADMIN_EMAILS is ignored).
// Fix 2 - supabase.sql / supabase-profiles.sql: row level security ENABLED (run supabase-security.sql on the live database too).
// Fix 4 - server.js: refuses to start in production when JWT_SECRET is missing/short; no known default secret.
// Originals are backed up in ./backup-before-security/. Safe to run twice.

const fs = require('fs');
const path = require('path');

const backupDir = path.join(process.cwd(), 'backup-before-security');
let problems = 0;

function backup(file, original) {
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  const dest = path.join(backupDir, file);
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, original);
}

// edits: [regex or exact string, replacement]. Each must match exactly once. Line endings (LF/CRLF) are preserved.
function patch(file, isDone, edits) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const original = fs.readFileSync(file, 'utf8');
  if (isDone(original)) { console.log('OK    ' + file + ' (already patched)'); return; }
  const crlf = original.includes('\r\n');
  let src = original.replace(/\r\n/g, '\n');
  for (const [pat, repl] of edits) {
    const re = pat instanceof RegExp ? new RegExp(pat.source, pat.flags.replace('g', '') + 'g') : null;
    const count = re ? (src.match(re) || []).length : src.split(pat).length - 1;
    if (count !== 1) {
      console.log('FAIL  ' + file + ': expected 1 match, found ' + count + ' for: ' + String(pat).slice(0, 80));
      src.split('\n').forEach(function (l, i) { if (/ADMIN_EMAILS|JWT_SECRET/.test(l)) console.log('      line ' + (i + 1) + ': ' + l.trim().slice(0, 110)); });
      problems++; return;
    }
    src = re ? src.replace(re, function () { return repl; }) : src.replace(pat, function () { return repl; });
  }
  if (crlf) src = src.replace(/\n/g, '\r\n');
  backup(file, original);
  fs.writeFileSync(file, src);
  console.log('SAVED ' + file);
}

patch('server.js', function (s) { return s.includes('Refusing to start'); }, [
  [/const SECRET = process\.env\.JWT_SECRET \|\| [^;\n]*;/,
   "// The signing secret must be set in production. A missing or known secret would let anyone forge login tokens (even admin ones).\n" +
   "let SECRET = process.env.JWT_SECRET;\n" +
   "if (!SECRET || SECRET.length < 16) {\n" +
   "  if (process.env.RENDER || process.env.NODE_ENV === 'production') {\n" +
   "    console.error('FATAL: JWT_SECRET is missing or too short (16+ characters needed). Refusing to start.');\n" +
   "    process.exit(1);\n" +
   "  }\n" +
   "  SECRET = crypto.randomBytes(32).toString('hex');\n" +
   "  console.warn('JWT_SECRET not set - using a random secret for this run only (everyone is logged out when the server restarts).');\n" +
   "}"],
  [/^[ \t]*const ADMIN_EMAILS\s*=.*$/m,
   "// Admin (teacher) rights come ONLY from the \"role\" column in the users table. Emails are not verified at sign-up,\n" +
   "// so granting admin by email address would let anyone register a teacher's email and take over the dashboard.\n" +
   "// Make a teacher in Supabase: update users set role = 'admin' where lower(email) = lower('teacher@school.com');\n" +
   "if (process.env.ADMIN_EMAILS) console.warn('ADMIN_EMAILS is no longer used and is ignored. Set the role in the users table instead.');"],
  [/^[ \t]*if \([^\n]*ADMIN_EMAILS\.includes\([^\n]*\n/m, '']
]);

patch('render.yaml', function (s) { return !s.includes('ADMIN_EMAILS'); }, [
  [/^[ \t]*# Teacher accounts:[^\n]*\n[ \t]*- key: ADMIN_EMAILS\n[ \t]*sync: false\n/m, '']
]);

patch('supabase.sql', function (s) { return /alter table users enable row level security/i.test(s); }, [
  [/alter table users disable row level security;/i, 'alter table users enable row level security;']
]);
patch('supabase-profiles.sql', function (s) { return /alter table profiles enable row level security/i.test(s); }, [
  [/alter table profiles disable row level security;/i, 'alter table profiles enable row level security;']
]);

console.log(problems
  ? '\nFinished with ' + problems + ' problem(s). Files with problems were left untouched.'
  : '\nAll done. Originals are in backup-before-security/.\n' +
    'NEXT: 1) run supabase-security.sql in Supabase (set your teacher email in step 3)  2) delete ADMIN_EMAILS in Render  3) push and test.');
