// End-to-end checks of the تزكية app as people use it, on a phone-sized screen.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, launch, openApp } = require('./helpers');

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.srv.close(); });

const SECTIONS = [['task','مهمة'], ['tz','تزكية'], ['inv','ورشة'], ['learn','فكرة'], ['blagh','مصابرة'], ['sb','سَبَبًا']];

test('signed-out visitor sees the sign-in screen', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url, { user: null });
  await page.waitForSelector('#lf input[name="p"]', { timeout: 15000 });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('home lists every section and each one opens without errors', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url);
  for(const [k, name] of SECTIONS){
    const row = page.locator(`.hrow[data-v="${k}"]`);
    assert.equal(await row.count(), 1, `home row ${name}`);
    await row.click();
    await page.waitForTimeout(150);
    const text = await page.locator('main').innerText();
    assert.ok(text.trim().length > 0, `${name} shows content`);
    await page.locator('[data-act="gohome"]').click();
    await page.waitForSelector('.hrows');
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('bottom tabs, notifications and settings open without errors', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url);
  await page.locator('.hrow[data-v="task"]').click();
  for(const b of await page.locator('#tabs button').all()){ await b.click(); await page.waitForTimeout(100); }
  await page.locator('[data-act="tab"][data-v="notif"]').click();
  await page.waitForTimeout(100);
  await page.locator('[data-act="settings"]').click();
  await page.waitForSelector('#layer form, #layer .sheet');
  assert.match(await page.locator('#layer').innerText(), /تسجيل الخروج/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('سَبَبًا tabs (month, debts, log) open for the admin', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url);
  await page.locator('.hrow[data-v="sb"]').click();
  for(const k of ['m','d','l']){
    await page.locator(`[data-act="sb_tab"][data-v="${k}"]`).click();
    await page.waitForTimeout(100);
  }
  assert.match(await page.locator('main').innerText(), /الميزانية/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a restricted user (فهد) sees only سَبَبًا', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url, { user: 'فهد' });
  assert.equal(await page.locator('.hrow').count(), 0, 'no home rows');
  assert.equal(await page.locator('[data-act="settings"]').count(), 0, 'no settings');
  assert.equal(await page.locator('[data-act="sb_tab"][data-v="l"]').count(), 0, 'no log tab');
  assert.ok(await page.locator('[data-act="sb_tab"][data-v="d"]').count() === 1, 'debts tab');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a new task is saved and still there after reopening the app', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url);
  await page.locator('.hrow[data-v="task"]').click();
  await page.locator('[data-act="mh_new"]').first().click();
  await page.locator('#layer input[name="title"]').fill('مهمة اختبار الحفظ');
  await page.locator('#layer button[type="submit"], #layer .btn.primary').first().click();
  await page.waitForTimeout(200);
  assert.match(await page.locator('main').innerText(), /مهمة اختبار الحفظ/);
  await page.reload();
  await page.waitForSelector('#app > *');
  await page.locator('.hrow[data-v="task"]').click();
  assert.match(await page.locator('main').innerText(), /مهمة اختبار الحفظ/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('saved data from before the update still loads', async () => {
  const state = { v:4, seq:200, role:'admin', customers:[], vac:[], mat:[], reqs:[], moves:[], warrantyMonths:null,
    mh: { 'حمد': [{ id:'m1', type:'general', title:'مهمة قديمة محفوظة', date:'2026-12-01', done:false, checks:[] }] } };
  const { ctx, page, errors } = await openApp(browser, server.url, { state });
  await page.locator('.hrow[data-v="task"]').click();
  await page.waitForSelector('[data-act="mh_new"]');
  assert.match(await page.locator('main').innerText(), /مهمة قديمة محفوظة/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('every file the offline copy needs exists', () => {
  const fs = require('fs'), path = require('path');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const files = JSON.parse(sw.match(/const APP_FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  for(const f of files){ if(f === '/') continue; assert.ok(fs.existsSync(path.join(__dirname, '..', f)), 'missing ' + f); }
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for(const m of html.matchAll(/(?:src|href)="(\/(?:js|css)\/[^"]+)"/g)) assert.ok(files.includes(m[1]), 'not in offline copy: ' + m[1]);
});

test('after one visit the app opens without internet', async () => {
  const { ctx, page, errors } = await openApp(browser, server.url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).includes('tazkiya-v1') && (await (await caches.open('tazkiya-v1')).keys()).length >= 10);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('.hrows', { timeout: 10000 });
  await page.locator('.hrow[data-v="sb"]').click();
  assert.match(await page.locator('main').innerText(), /الفائض|الدخل/);
  assert.deepEqual(errors.filter(e => !/net::|Failed to fetch/.test(e)), []);
  await ctx.close();
});
