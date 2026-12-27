// apply-offline-screen.js - run AFTER apply-offline-patch.js:  node apply-offline-screen.js
// Replaces the small offline notice with a full screen. Safe to run twice.
const fs = require('fs');
const CODE = `  var scr; // sd-offline-screen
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
  show();`;
let problems = 0;
['game.js', 'drill-tools.js'].forEach(function (file) {
  if (!fs.existsSync(file)) { console.log('SKIP  ' + file + ' (not found)'); problems++; return; }
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes('sd-offline-screen')) { console.log('OK    ' + file + ' (already patched)'); return; }
  const re = /  var bar;\r?\n  function show\(\) \{[\s\S]*?if \(!navigator\.onLine\) show\(\);/;
  if (!re.test(src)) { console.log('FAIL  ' + file + ': run apply-offline-patch.js first'); problems++; return; }
  fs.writeFileSync(file, src.replace(re, () => CODE));
  console.log('SAVED ' + file);
});
console.log(problems ? '\nFinished with ' + problems + ' problem(s).' : '\nAll done. Commit and push.');
