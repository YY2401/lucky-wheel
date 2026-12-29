'use strict';
/* 圖文「更新試算表程式」：Google 的畫面用實際截圖（docs/script-update/，空白測試試算表），轉盤網頁用真的 twitch.html 配模擬資料。
   執行：node docs/build-script-update.js → docs/更新試算表程式.png、docs/update-script.html（同一份內容的網頁版） */
const path = require('node:path');
const fs = require('node:fs');
const H = require('../test/e2e/helpers');
const { installMocks } = require('../test/e2e/twitch-mocks');

const URL_OK = 'https://script.google.com/macros/s/AKfycb-example/exec';
const file = (n) => { const b = fs.readFileSync(path.join(__dirname, 'script-update', n)); return { shot: true, src: `data:image/png;base64,${b.toString('base64')}`, w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

(async () => {
  const srv = await H.serve(); const browser = await H.launch();
  const page = H.autoTab(await browser.newPage());
  await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 3 });
  await page.evaluateOnNewDocument(installMocks);
  await page.goto(`${srv.url}/twitch.html`, { waitUntil: 'networkidle0' });
  await H.seed(page, { 'tw.records': [], 'tw.queue': [], 'tw.auth': { token: 'tok', clientId: 'cid' }, 'tw.config': { clientId: 'cid', sync: false, theme: 'light', rewardIds: ['rw1'], scriptUrl: URL_OK, sheetOk: URL_OK, setupDone: false } });
  await page.reload({ waitUntil: 'networkidle0' }); await H.sleep(800);
  // 截網頁元素；回傳圖和要框起來的按鈕位置
  const web = async (sel, btn) => {
    await H.showTab(page, sel); const el = await page.$(sel);
    const src = `data:image/png;base64,${await el.screenshot({ encoding: 'base64' })}`;
    return page.evaluate((s, b, src) => { const r = document.querySelector(s).getBoundingClientRect(); const q = document.querySelector(b).getBoundingClientRect(); return { src, w: r.width, h: r.height, boxes: [[q.x - r.x, q.y - r.y, q.right - r.x, q.bottom - r.y]] }; }, sel, btn, src);
  };
  const copy = await web('#step3 .tw-howto li:nth-child(2)', '#copyScript');
  await page.click('#testSheet'); await page.waitForFunction(() => document.querySelector('#sheetResult').classList.contains('ok'));
  const test = await web('#step3 .tw-howto li:last-child', '#testSheet');

  const steps = [
    { t: '轉盤網頁：設定 →「3 試算表」，按<b>「複製程式碼」</b>。', s: '要在平常開台用的那一邊按（瀏覽器或 OBS 面板），兩邊的暗號不一樣。', ...copy },
    { t: '打開你的轉盤試算表，上方選單按<b>「擴充功能」→「Apps Script」</b>。', ...file('1-menu.png'), boxes: [[785, 68, 912, 110], [785, 249, 1380, 301]] },
    { t: '在程式碼上點一下，按 <b>Ctrl+A</b> 全選、<b>Ctrl+V</b> 貼上，再按上方的<b>「儲存」</b>圖示。', s: '貼好後，第 2 行會看到「忠誠點轉盤 → Google 試算表 接收器」。', ...file('2-code.png'), boxes: [[862, 174, 908, 216], [842, 344, 1410, 378]] },
    { t: '按右上角藍色的<b>「部署」→「管理部署作業」</b>。', s: '不要按「新增部署作業」，那樣網址會變。', ...file('3-deploy.png'), boxes: [[574, 35, 789, 114], [592, 290, 806, 336]] },
    { t: '跳出的視窗右上角，按<b>鉛筆圖示</b>。', ...file('4-pencil.png'), boxes: [[1256, 126, 1292, 162]] },
    { t: '點「版本」，選<b>「建立新版本」</b>，再按右下角<b>「部署」</b>。', s: '最容易漏的一步：沒選「建立新版本」，跑的還是舊程式。如果 Google 要你授權，按「授權存取」照畫面同意就好。', key: true, ...file('5-version.png'), boxes: [[360, 327, 1165, 372], [1085, 893, 1204, 953]] },
    { t: '回到轉盤網頁，按<b>「測試連線」</b>，出現「連線成功」就完成了。', s: '網址沒有變，不用重新貼。', ...test },
  ];
  const card = await browser.newPage(); await card.setViewport({ width: 860, height: 900, deviceScaleFactor: 2 });
  const html = steps.map((x, i) => {
    const k = x.shot ? Math.min(752 / x.w, 1 / 1.6) : Math.min(1.25, 750 / x.w); // 截圖盡量照原始像素放，不硬放大
    return `<div class="step${x.key ? ' key' : ''}"><div class="t"><i>${i + 1}</i><div>${x.t}${x.s ? `<small>${x.s}</small>` : ''}</div></div>
      <div class="im" style="width:${x.w * k}px;height:${x.h * k}px"><img src="${x.src}">${x.boxes.map(([a, b, c, d]) => `<span style="left:${a * k - 5}px;top:${b * k - 5}px;width:${(c - a) * k + 10}px;height:${(d - b) * k + 10}px"></span>`).join('')}</div></div>`;
  }).join('');
  const doc = `<!DOCTYPE html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=860"><title>更新試算表程式</title><style>*{box-sizing:border-box}html{background:#f4efe4}body{margin:0 auto;width:860px;padding:32px 36px;background:#f4efe4;color:#141414;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif}
    h1{display:inline-block;margin:0;background:#ffcf33;border:3px solid #141414;border-radius:12px;padding:4px 18px;font-size:32px;box-shadow:4px 4px 0 #141414}.sub{font-size:18px;color:#5c5850;margin:16px 0 20px;line-height:1.6}
    .step{background:#fffdf7;border:2.5px solid #141414;border-radius:14px;padding:16px 16px 18px;margin-bottom:18px}.key{background:#fff0d0;box-shadow:5px 5px 0 #e63b3b}.t{display:flex;gap:12px;font-size:20px;line-height:1.5;font-weight:500;margin-bottom:12px}
    .t i{flex:none;width:36px;height:36px;border-radius:50%;background:#ffcf33;border:2.5px solid #141414;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:900}.t small{display:block;font-size:16px;color:#5c5850;margin-top:3px}
    .im{position:relative;margin:0 auto;outline:2px solid #141414;background:#fff}.im img{display:block;width:100%;height:100%}.im span{position:absolute;border:4px solid #e63b3b;border-radius:8px}
    .foot{background:#141414;color:#fffdf7;border-radius:12px;padding:14px 18px;font-size:17px;line-height:1.7}</style>
    <h1>更新試算表程式</h1><p class="sub">畫面提醒「要先更新試算表程式」時做一次，大約 3 分鐘。試算表裡的資料不會被改到，網址也不會變。</p>${html}
    <div class="foot">要開新年度的話：先到試算表按「檔案 → 建立副本」留一份備份，再回轉盤網頁按「開新年度」。</div></html>`;
  fs.writeFileSync(path.join(__dirname, 'update-script.html'), doc);
  await card.setContent(doc, { waitUntil: 'load' });
  await H.sleep(300);
  await card.screenshot({ path: path.join(__dirname, '更新試算表程式.png'), fullPage: true });
  await browser.close(); srv.server.close(); console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
