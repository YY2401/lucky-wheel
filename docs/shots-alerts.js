'use strict';
/* 說明書第 16 章的兩張提醒截圖：沒連試算表（紅）、快跨年（黃）。真的 twitch.html，Twitch／試算表換成模擬資料。
   執行：node docs/shots-alerts.js */
const path = require('node:path');
const H = require('../test/e2e/helpers');
const { installMocks } = require('../test/e2e/twitch-mocks');

const URL_OK = 'https://script.google.com/macros/s/AKfycb-example/exec';
const pending = { id: 'a1', time: '2026-12-29T04:00:00Z', date: '2026-12-29', login: 'xiaomei', display: '小美', prize: '3點', column: '3點', color: '#22a06b', status: 'pending', tw: '' };
const JOBS = [
  { name: 'alert-no-sheet', scriptUrl: '', records: [pending], want: /沒有連接試算表/ },
  { name: 'alert-new-year', scriptUrl: URL_OK, records: [], want: /快跨年了/ },
];

(async () => {
  const srv = await H.serve(); const browser = await H.launch();
  for (const j of JOBS) {
    const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
    await page.setViewport({ width: 1100, height: 420, deviceScaleFactor: 2 });
    await page.evaluateOnNewDocument(installMocks);
    // 日期固定在 2026-12-29，任何時候重拍都一樣
    await page.evaluateOnNewDocument(() => { const R = Date; const gap = new R(2026, 11, 29, 12).getTime() - R.now(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + gap); } static now() { return R.now() + gap; } }; });
    await page.goto(`${srv.url}/twitch.html`, { waitUntil: 'networkidle0' });
    await H.seed(page, { 'tw.records': j.records, 'tw.queue': [], 'tw.auth': { token: 'tok', clientId: 'cid' }, 'tw.config': { clientId: 'cid', sync: false, setupDone: true, theme: 'light', rewardIds: ['rw1'], scriptUrl: j.scriptUrl, sheetOk: j.scriptUrl } });
    await page.evaluate(() => localStorage.setItem('mock.year', JSON.stringify('need')));
    await page.reload({ waitUntil: 'networkidle0' }); await H.sleep(1200);
    const text = await page.$eval('#alertText', (e) => e.textContent);
    if (!j.want.test(text)) throw new Error(`${j.name}：提醒內容不對（${text}）`);
    const bottom = await page.$eval('#alert', (e) => Math.ceil(e.getBoundingClientRect().bottom));
    await page.screenshot({ path: path.join(__dirname, 'img', `${j.name}.png`), clip: { x: 0, y: 0, width: 1100, height: bottom } });
    console.log('shot', j.name); await ctx.close();
  }
  await browser.close(); srv.server.close();
})().catch((e) => { console.error(e); process.exit(1); });
