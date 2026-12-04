import { t, watchLanguage } from './lib/i18n.js';

window.__paperTranslate = t;
const loading = document.getElementById('loading');
if (loading) watchLanguage(loading);

// 遊戲入口：依序載入開始畫面 → 等玩家開始 → 3D 場景。每個階段回報給 index.html 的看門狗，
// 任何一步失敗都在載入畫面上顯示原因與「重新載入」，不會永遠停在「正在剪紙、摺紙中」。
const boot = window.__boot || { stage() {}, fail() {} };
const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);

try {
  // Canvas signs are painted once. Give their glyphs a bounded head start (never wait more than 1 s for the font).
  const signGlyphs = '出口冒險者公會旅館綿羊亭本日早餐烤吐司荷包蛋熱牛奶失物招領客房小標準套武器店食品店魔石店裁縫店迷夢森林甲蟲平原紫晶礦坑危險風鈴鎮0123456789F';
  let signFontReady = Promise.resolve();
  try { if (document.fonts && document.fonts.load) signFontReady = timeout(document.fonts.load('16px Huninn', signGlyphs).catch(() => {}), 1000); } catch (e) { /* 沒有字體 API：用系統字體 */ }

  boot.stage('start');
  const { runStart } = await import('./start.js');
  window.__hero = await runStart();

  boot.stage('size');
  // the world is filled by what the camera can see: wait until the window has a size before building it
  await new Promise((r) => {
    const ok = () => innerWidth > 0 && innerHeight > 0;
    if (ok()) return r();
    const f = () => { if (ok()) { removeEventListener('resize', f); document.removeEventListener('visibilitychange', f); clearInterval(t); r(); } };
    const t = setInterval(f, 100); addEventListener('resize', f); document.addEventListener('visibilitychange', f);
  });
  await signFontReady;

  boot.stage('engine');
  await import('./scene.js');
} catch (e) {
  const msg = String((e && e.message) || e || '');
  const net = /three|jsdelivr|unpkg|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(msg);
  // 3D 引擎的來源探測通過、實際下載卻失敗：自動換另一個來源重新載入一次（網址帶 cdn= 代表已經換過，不再自動換）
  // （兩個來源的探測都失敗時，換來源也沒用，直接說明）
  if (net && !window.__threeProbeFailed && !new URLSearchParams(location.search).has('cdn') && boot.retry) boot.retry();
  else boot.fail(net ? '程式或 3D 引擎下載失敗（網路可能擋住了 cdn.jsdelivr.net 或 unpkg.com）'
    : /WebGL|3D 畫面/.test(msg) ? '無法開啟 3D 畫面' : '遊戲啟動時發生錯誤', e);
}
