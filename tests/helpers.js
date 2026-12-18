// Shared test helpers: a tiny static server for the app folder and a page with a signed-in user.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.svg':'image/svg+xml' };

function startServer(){
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if(p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if(!f.startsWith(ROOT) || /[\\/](tests|\.git)[\\/]/.test(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, url: 'http://127.0.0.1:' + srv.address().port + '/' })));
}

async function launch(){ return chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}); }

// Opens the app on a phone-sized screen. `user` signs that user in; `state` pre-fills the app's saved data.
// Outside requests (fonts, Google Sheets) are blocked so tests are fast and offline.
async function openApp(browser, url, { user = 'حمد', state = null, width = 360, height = 780 } = {}){
  const ctx = await browser.newContext({ viewport: { width, height }, locale: 'ar' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  await ctx.addInitScript(([user, state]) => {
    if(sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    if(user) localStorage.setItem('waynak2_session', user);
    if(state) localStorage.setItem('waynak2_proto_v3', JSON.stringify(state));
  }, [user, state]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(url);
  await page.waitForSelector('#app > *', { timeout: 10000 });
  return { ctx, page, errors };
}

module.exports = { startServer, launch, openApp, ROOT };
