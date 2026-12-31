// Renames "Science Drills" to "Carepoint LET Drills" in every page and in the server's emails.
// Put this file in your website folder, then run:  node rename-to-carepoint.js
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') || f === 'server.js');
let total = 0;
for (const f of files) {
  const file = path.join(dir, f);
  const before = fs.readFileSync(file, 'utf8');
  let n = 0;
  // "General Science Drills" is a subject name, so it is left alone.
  const after = before.replace(/(?<!General )Science Drills/g, () => { n++; return 'Carepoint LET Drills'; });
  if (n) { fs.writeFileSync(file, after); console.log(f + ': ' + n); total += n; }
}
console.log('Done. ' + total + ' replacement(s).');
