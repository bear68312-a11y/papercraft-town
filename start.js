// 開始畫面：選預設角色或上傳自己的角色圖（在瀏覽器裡去背），匯出／匯入存檔。
// 圖片只在玩家自己的瀏覽器裡處理，存在這個瀏覽器的 IndexedDB，不會送到任何伺服器。
import { getLanguage, setLanguage, languageSelect, watchLanguage, t } from './lib/i18n.js';
import { parseSave } from './game-ui.js';

const SAVE_KEY = 'papercraft-town-save-v2';
const DEFAULT_HERO = './assets/hero.png';

// ---- 這個瀏覽器裡的小倉庫（IndexedDB）；私密瀏覽等不能用的情況，就只在這次遊玩中記著 ----
const mem = {};
let dbP = null;
// 有些瀏覽器（部分 iOS Safari、App 內建瀏覽器）的 IndexedDB 會一直沒有回應：每個動作都有時限，逾時就當作不能用
const IDB_MS = 3000;
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' 逾時')), ms))]);
let idbGaveUp = false;
const db = () => (dbP ||= withTimeout(new Promise((res, rej) => {
  const r = indexedDB.open('papercraft-town', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => { const d = r.result; if (idbGaveUp) { d.close(); return; } d.onversionchange = () => { d.close(); dbP = null; }; res(d); };
  r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('IndexedDB 被其他分頁占用'));
}), IDB_MS, 'IndexedDB').catch((e) => { idbGaveUp = true; dbP = Promise.reject(e); dbP.catch(() => {}); throw e; }));
const req = (mode, fn) => db().then((d) => { let t; return withTimeout(new Promise((res, rej) => { t = d.transaction('kv', mode); const q = fn(t.objectStore('kv')); t.oncomplete = () => res(q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('交易中止')); }), IDB_MS, 'IndexedDB').catch((e) => { try { t && t.abort(); } catch (er) { /* 已結束 */ } throw e; }); });
const kvGet = async (k) => { try { return await req('readonly', (s) => s.get(k)); } catch (e) { return mem[k]; } };
const kvSet = async (k, v) => { mem[k] = v; try { await req('readwrite', (s) => s.put(v, k)); return true; } catch (e) { return false; } };
// localStorage 可能整個被封鎖（讀取就拋錯）：讀不到當作沒有存檔，仍然可以開始遊戲
const lsGet = (k) => { try { return window.localStorage.getItem(k); } catch (e) { return null; } };

const blobToDataURL = (b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
const loadImage = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('圖片讀不出來')); im.src = src; });

// ---- 樣式 ----
const css = `
.st-root { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; overflow: auto; padding: 16px; box-sizing: border-box;
  background: radial-gradient(ellipse at 50% 30%, #efe6c8 0%, #d9cfa8 60%, #c9bd94 100%); font: 16px/1.5 var(--game-font); color: #4a3020; }
.st-root * { box-sizing: border-box; }
.st-card .paper-language { display: flex; justify-content: center; align-items: center; gap: 8px; margin: 10px 0; }
.st-card .paper-language select { max-width: 100%; padding: 5px 8px; color: #453125; background: #fff9ec; border: 1px solid #c9ad7e; border-radius: 6px; font: inherit; }
.st-card { width: min(720px, 100%); background: #fbf6e8; border: 2px solid #c9ad7e; border-radius: 14px; padding: 22px 24px; box-shadow: 4px 6px 0 rgba(90,58,42,.25), 0 18px 40px rgba(60,40,20,.18); }
.st-title { margin: 0; font-size: clamp(26px, 6vw, 38px); letter-spacing: .12em; color: #5a3a2a; text-align: center; }
.st-sub { text-align: center; color: #8a6a4a; margin: 2px 0 16px; }
.st-main { display: grid; grid-template-columns: 200px 1fr; gap: 20px; align-items: center; }
@media (max-width: 600px) { .st-main { grid-template-columns: 1fr; } }
.st-hero { height: 240px; border-radius: 12px; border: 2px dashed #c9ad7e; display: grid; place-items: center; background: repeating-conic-gradient(#efe6d2 0 25%, #f8f2e2 0 50%) 0 0 / 22px 22px; }
.st-hero img { max-width: 92%; max-height: 220px; filter: drop-shadow(3px 4px 0 rgba(90,58,42,.25)); }
.st-btns { display: flex; flex-direction: column; gap: 10px; }
.st-btn { font: 700 16px var(--game-font); color: #5a3a2a; background: #f3e2bc; border: 2px solid #a8804a; border-radius: 10px; padding: 10px 14px; cursor: pointer; box-shadow: 2px 3px 0 rgba(90,58,42,.25); text-align: center; }
.st-btn:hover { background: #fff3c4; }
.st-btn:disabled { opacity: .5; cursor: default; }
.st-btn.main { background: #7a4a78; color: #fff8ea; border-color: #4a2a48; font-size: 19px; padding: 12px; }
.st-btn.main:hover { background: #8e5a8c; }
.st-row { display: flex; gap: 10px; flex-wrap: wrap; }
.st-row .st-btn { flex: 1; font-size: 14px; padding: 8px 10px; }
.st-note { font-size: 13px; color: #8a6a4a; margin-top: 14px; border-top: 1px dashed #c9ad7e; padding-top: 10px; }
.st-msg { min-height: 1.4em; font-weight: 700; color: #7a4a78; text-align: center; margin-top: 8px; }
.st-keys { font-size: 13px; color: #6a4a32; margin-top: 8px; }
.st-kbd { display: inline-block; border: 1px solid #a8804a; border-radius: 4px; padding: 0 5px; background: #fff; font-size: 12px; margin: 0 2px; }
/* 去背編輯 */
.st-ed { width: min(1000px, 100%); }
.st-ed h2 { margin: 0 0 4px; color: #5a3a2a; }
.st-ed .help { font-size: 14px; color: #6a4a32; margin-bottom: 10px; }
.st-edgrid { display: grid; grid-template-columns: minmax(0, 1fr) 230px; gap: 16px; }
@media (max-width: 760px) { .st-edgrid { grid-template-columns: minmax(0, 1fr); } }
.st-canvasbox { background: repeating-conic-gradient(#d8d2c4 0 25%, #f4f0e6 0 50%) 0 0 / 20px 20px; border: 2px solid #c9ad7e; border-radius: 10px; display: grid; place-items: center; min-height: 300px; max-height: 64vh; overflow: hidden; touch-action: none; }
.st-canvasbox canvas { max-width: 100%; max-height: 62vh; display: block; cursor: crosshair; }
.st-tools { display: flex; flex-direction: column; gap: 10px; }
.st-tools label { font-size: 14px; font-weight: 700; color: #5a3a2a; display: block; }
.st-tools input[type=range] { width: 100%; }
.st-seg { display: flex; gap: 6px; }
.st-seg .st-btn { flex: 1; font-size: 14px; padding: 7px 4px; }
.st-seg .st-btn.on { background: #7a4a78; color: #fff8ea; border-color: #4a2a48; }
.st-tools .small { font-size: 12px; color: #8a6a4a; font-weight: 400; }
`;

// ---- 去背：從圖的四邊往內灌「背景」，相鄰顏色接近（跟著陰影漸層走）且離邊框顏色不太遠的才算背景 ----
function autoCut(px, w, h, strength) {
  const n = w * h, mask = new Uint8Array(n).fill(1);
  // 已經是透明背景的 PNG：直接用它的透明度
  let border = 0, clear = 0;
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { border++; if (px[(y * w + x) * 4 + 3] < 20) clear++; }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { border++; if (px[(y * w + x) * 4 + 3] < 20) clear++; }
  if (clear / border > 0.5) { for (let i = 0; i < n; i++) mask[i] = px[i * 4 + 3] > 40 ? 1 : 0; return { mask, transparent: true }; }
  const globTol = 25 + strength * 1.1, stepTol = 5 + strength * 0.12;   // strength 0..100
  const bs = [[], [], []];
  const addB = (i) => { for (let c = 0; c < 3; c++) bs[c].push(px[i * 4 + c]); };
  for (let x = 0; x < w; x++) { addB(x); addB((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { addB(y * w); addB(y * w + w - 1); }
  const med = bs.map((a) => a.sort((p, q) => p - q)[a.length >> 1]);
  const far = (i) => { const dr = px[i * 4] - med[0], dg = px[i * 4 + 1] - med[1], db2 = px[i * 4 + 2] - med[2]; return dr * dr + dg * dg + db2 * db2 > globTol * globTol; };
  const q = new Int32Array(n); let qh = 0, qt = 0;
  const seed = (i) => { if (mask[i] && !far(i)) { mask[i] = 0; q[qt++] = i; } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  const st2 = stepTol * stepTol;
  while (qh < qt) {
    const i = q[qh++], x = i % w, y = (i / w) | 0, r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0 || !mask[j] || far(j)) continue;
      const dr = px[j * 4] - r, dg = px[j * 4 + 1] - g, db2 = px[j * 4 + 2] - b;
      if (dr * dr + dg * dg + db2 * db2 < st2) { mask[j] = 0; q[qt++] = j; }
    }
  }
  // 留下主體：去掉很小的碎塊（只留面積到最大塊 3% 以上的）
  const lab = new Int32Array(n), sizes = [0]; let id = 0;
  for (let s = 0; s < n; s++) {
    if (!mask[s] || lab[s]) continue;
    id++; let cnt = 0; qh = qt = 0; q[qt++] = s; lab[s] = id;
    while (qh < qt) { const i = q[qh++], x = i % w, y = (i / w) | 0; cnt++;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && mask[j] && !lab[j]) { lab[j] = id; q[qt++] = j; } }
    sizes.push(cnt);
  }
  const big = sizes.reduce((max, size) => Math.max(max, size), 0);
  for (let i = 0; i < n; i++) if (mask[i] && sizes[lab[i]] < big * 0.03) mask[i] = 0;
  return { mask, transparent: false };
}

// ---- 去背編輯畫面 ----
function editor(root, file) {
  return new Promise(async (done) => {
    let img, source = null;
    try { source = URL.createObjectURL(file); img = await loadImage(source); }
    catch { alert('這個檔案打不開，請換一張 PNG 或 JPG 圖片。'); return done(null); }
    finally { if (source) URL.revokeObjectURL(source); }
    try {
    const MAX = 1100, k = Math.min(1, MAX / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    const src = document.createElement('canvas'); src.width = w; src.height = h;
    const sctx = src.getContext('2d', { willReadFrequently: true }); sctx.drawImage(img, 0, 0, w, h);
    const px = sctx.getImageData(0, 0, w, h).data;
    let strength = 50, cut = autoCut(px, w, h, strength), mask = cut.mask, tool = 'erase', size = 24, ghost = true;
    const undo = [];
    root.innerHTML = `<div class="st-card st-ed"><h2>角色去背</h2>
      <div class="help">${cut.transparent ? '這張圖本來就是透明背景，直接用它的透明部分。' : '已經自動去掉背景了。'}用右邊的<b>橡皮擦</b>擦掉多餘的地方、<b>補回</b>把被誤刪的地方畫回來。淡淡的部分是「已經去掉」的區域。</div>
      <div class="st-edgrid"><div class="st-canvasbox"><canvas></canvas></div>
        <div class="st-tools">
          <div><label>自動去背強度 <span class="small">（背景沒去乾淨就調高，角色被吃掉就調低）</span></label><input type="range" min="0" max="100" value="50" data-k="strength" ${cut.transparent ? 'disabled' : ''}></div>
          <div class="st-seg"><button class="st-btn on" data-tool="erase">🧽 橡皮擦</button><button class="st-btn" data-tool="restore">🖌 補回</button></div>
          <div><label>筆刷大小</label><input type="range" min="4" max="90" value="24" data-k="size"></div>
          <label style="font-weight:400;font-size:14px"><input type="checkbox" checked data-k="ghost"> 顯示已去掉的區域</label>
          <div class="st-seg"><button class="st-btn" data-act="undo">↶ 復原</button><button class="st-btn" data-act="reset">重新自動去背</button></div>
          <button class="st-btn main" data-act="ok">✔ 就用這個角色</button>
          <button class="st-btn" data-act="cancel">取消</button>
          <div class="small">建議：全身、正面或側面、背景越單純越好。圖片只會留在你的瀏覽器裡。</div>
        </div></div></div>`;
    const cv = root.querySelector('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'), out = ctx.createImageData(w, h);
    let queued = false;
    const render = () => { queued = false; const o = out.data; for (let i = 0, n = w * h; i < n; i++) { o[i * 4] = px[i * 4]; o[i * 4 + 1] = px[i * 4 + 1]; o[i * 4 + 2] = px[i * 4 + 2]; o[i * 4 + 3] = mask[i] ? px[i * 4 + 3] : ghost ? Math.min(px[i * 4 + 3], 50) : 0; } ctx.putImageData(out, 0, 0); };
    const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
    render();
    const pushUndo = () => { undo.push(mask.slice()); if (undo.length > 25) undo.shift(); };
    const dab = (cx, cy) => { const r = size * (w / cv.getBoundingClientRect().width) / 2, v = tool === 'restore' ? 1 : 0, r2 = r * r;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) mask[y * w + x] = v; };
    let drawing = false, last = null;
    const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * w / b.width, (e.clientY - b.top) * h / b.height]; };
    cv.addEventListener('pointerdown', (e) => { drawing = true; pushUndo(); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 合成事件 */ } last = at(e); dab(...last); redraw(); });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = at(e), d = Math.hypot(p[0] - last[0], p[1] - last[1]), steps = Math.max(1, Math.ceil(d / 3));
      for (let s = 1; s <= steps; s++) dab(last[0] + (p[0] - last[0]) * s / steps, last[1] + (p[1] - last[1]) * s / steps); last = p; redraw(); });
    const up = () => { drawing = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    root.querySelector('[data-k=strength]').addEventListener('change', (e) => { pushUndo(); strength = +e.target.value; mask = autoCut(px, w, h, strength).mask; render(); });
    root.querySelector('[data-k=size]').addEventListener('input', (e) => { size = +e.target.value; });
    root.querySelector('[data-k=ghost]').addEventListener('change', (e) => { ghost = e.target.checked; render(); });
    root.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => { tool = b.dataset.tool; root.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('on', x === b)); }));
    root.querySelector('[data-act=undo]').addEventListener('click', () => { if (undo.length) { mask = undo.pop(); render(); } });
    root.querySelector('[data-act=reset]').addEventListener('click', () => { pushUndo(); mask = autoCut(px, w, h, strength).mask; render(); });
    root.querySelector('[data-act=cancel]').addEventListener('click', () => done(null));
    root.querySelector('[data-act=ok]').addEventListener('click', async () => { try {
      // 裁到角色的範圍、邊緣收一點再柔化（紙卡的切邊才乾淨），太大就縮小
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0 || (x1 - x0) * (y1 - y0) < 400) { alert('角色幾乎都被擦掉了，請補回來或重新自動去背。'); return; }
      const m = document.createElement('canvas'); m.width = w; m.height = h; const mc = m.getContext('2d'), md = mc.createImageData(w, h);
      for (let i = 0; i < w * h; i++) { const e = mask[i] && (i % w === 0 || mask[i - 1]) && (i % w === w - 1 || mask[i + 1]) && (i < w || mask[i - w]) && (i >= w * (h - 1) || mask[i + w]); md.data[i * 4 + 3] = e ? 255 : 0; }
      mc.putImageData(md, 0, 0);
      const pad = 4, cw = x1 - x0 + 1 + pad * 2, ch = y1 - y0 + 1 + pad * 2, sc = Math.min(1, 900 / ch, 900 / cw);
      const fin = document.createElement('canvas'); fin.width = Math.round(cw * sc); fin.height = Math.round(ch * sc);
      const fc = fin.getContext('2d'); fc.scale(sc, sc); fc.translate(pad - x0, pad - y0);
      fc.drawImage(src, 0, 0);
      fc.globalCompositeOperation = 'destination-in'; fc.filter = 'blur(0.8px)'; fc.drawImage(m, 0, 0);
      fin.toBlob((b) => { if (!b) alert('角色圖片存不起來，請換一張小一點的圖片。'); done(b || null); }, 'image/png');
    } catch (er) { alert('角色圖片處理失敗，請換一張小一點的圖片。'); done(null); } });
    } catch (er) { alert('這張圖片處理失敗（可能太大），請換一張小一點的 PNG 或 JPG。'); done(null); }
  });
}

// ---- 存檔的匯出與匯入（一個 .json 檔：遊戲進度＋自己的角色圖） ----
async function exportSave() {
  const hero = await kvGet('hero'), use = await kvGet('useCustom');
  const data = { game: 'papercraft-town', v: 1, at: new Date().toISOString(), save: lsGet(SAVE_KEY), hero: hero ? await blobToDataURL(hero) : null, useCustom: !!use };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const d = new Date(); a.download = `紙雕小鎮存檔_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importSave(file) {
  const data = JSON.parse(await file.text());
  if (!data || data.game !== 'papercraft-town') throw new Error('這不是紙雕小鎮的存檔檔案');
  if (data.save != null) {
    if (typeof data.save !== 'string') throw new Error('存檔進度格式不對');
    try { parseSave(data.save); }
    catch { throw new Error('存檔資料或版本無法辨識'); }
  }
  let hero = null;
  if (data.hero != null) {
    if (typeof data.hero !== 'string' || !/^data:image\/png;base64,/.test(data.hero)) throw new Error('角色圖片格式不對');
    await loadImage(data.hero);
    hero = await (await fetch(data.hero)).blob();
  }
  if (data.save != null) {
    try { localStorage.setItem(SAVE_KEY, data.save); }
    catch { throw new Error('無法寫入遊戲進度'); }
  }
  if (hero) await kvSet('hero', hero);
  await kvSet('useCustom', !!hero && !!data.useCustom);
}

// ---- 開始畫面 ----
export async function runStart() {
  const q = location.search;
  if (/capture|test/.test(q)) return { src: DEFAULT_HERO, custom: false };
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.className = 'st-root'; document.body.appendChild(root);
  let stopWatching = watchLanguage(root);
  const pickFile = (accept) => new Promise((res) => { const f = document.createElement('input'); f.type = 'file'; f.accept = accept; f.onchange = () => res(f.files[0] || null); f.oncancel = () => res(null); f.click(); });
  let heroBlob = await kvGet('hero'), useCustom = !!(await kvGet('useCustom')) && !!heroBlob, url = null, msg = '';
  return new Promise((finish) => {
    const show = () => {
      if (url) URL.revokeObjectURL(url); url = null;
      if (useCustom) { try { url = URL.createObjectURL(heroBlob); } catch (e) { useCustom = false; } }
      const hasSave = !!lsGet(SAVE_KEY) || !!lsGet('papercraft-town-save-v1');
      root.innerHTML = `<div class="st-card"><h1 class="st-title">紙雕異世界小鎮</h1><div class="st-sub">一座從書頁裡彈起來的冒險者小鎮</div>
        ${languageSelect()}
        <div class="st-main"><div class="st-hero"><img alt="你的角色" src="${url || DEFAULT_HERO}"></div>
          <div class="st-btns">
            <button class="st-btn main" data-act="go">${hasSave ? '▶ 繼續冒險' : '▶ 開始冒險'}</button>
            <button class="st-btn" data-act="upload">📷 上傳自己的角色圖片</button>
            ${heroBlob ? `<button class="st-btn" data-act="toggle">${useCustom ? '改用預設角色' : '改用我上傳的角色'}</button>` : ''}
            <div class="st-row"><button class="st-btn" data-act="export" ${hasSave || heroBlob ? '' : 'disabled'}>💾 匯出存檔</button><button class="st-btn" data-act="import">📂 匯入存檔</button></div>
            ${hasSave ? '<button class="st-btn" data-act="restart">🔄 重新開始（清除遊玩紀錄）</button>' : ''}
            <div class="st-keys"><span class="st-kbd">WASD</span>走動 <span class="st-kbd">Shift</span>奔跑 <span class="st-kbd">左鍵</span>攻擊 <span class="st-kbd">E</span>互動 <span class="st-kbd">B</span>背包 <span class="st-kbd">C</span>裝備 <span class="st-kbd">F</span>能力 <span class="st-kbd">J</span>圖鑑 <span class="st-kbd">Q</span>任務 <span class="st-kbd">1~9</span>快捷鍵</div>
          </div></div>
        <div class="st-msg">${msg}</div>
        <div class="st-note">🔒 你上傳的圖片只在你自己的瀏覽器裡去背、保存，不會上傳到任何伺服器。遊戲進度也存在這個瀏覽器裡：換電腦或清除瀏覽資料前，記得先「匯出存檔」。重新整理網頁就會回到這個畫面。</div></div>`;
      msg = '';
    };
    root.addEventListener('change', (e) => {
      if (!e.target.matches('[data-language]') || e.target.value === getLanguage()) return;
      stopWatching();
      setLanguage(e.target.value);
      show();
      stopWatching = watchLanguage(root);
      root.querySelector('[data-language]').focus();
    });
    show();
    window.__boot?.stage('menu');    // 開始畫面已經可以操作：載入看門狗暫停計時
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]'); if (!b || !root.querySelector('.st-title')) return;
      const act = b.dataset.act;
      if (act === 'go') {
        let src = DEFAULT_HERO, custom = false;
        if (useCustom) { try { src = URL.createObjectURL(heroBlob); custom = true; } catch (er) { /* 自訂圖壞了：用預設角色 */ } }
        if (url) URL.revokeObjectURL(url); stopWatching(); root.remove(); style.remove(); finish({ src, custom });
      }
      else if (act === 'toggle') { useCustom = !useCustom; await kvSet('useCustom', useCustom); show(); }
      else if (act === 'upload') {
        const f = await pickFile('image/png,image/jpeg,image/webp'); if (!f) return;
        if (f.size > 25 * 1024 * 1024) { msg = '圖片太大了（超過 25MB），請換一張小一點的。'; return show(); }
        const blob = await editor(root, f);
        if (blob) { heroBlob = blob; useCustom = true; const ok = (await kvSet('hero', blob)) && (await kvSet('useCustom', true)); msg = ok ? '角色已經存好了！' : '（這個瀏覽器不能長期保存圖片，這次遊玩可以用，下次要重新上傳）'; }
        show();
      } else if (act === 'export') { await exportSave(); msg = '存檔已經下載了，請好好保管這個 .json 檔。'; show(); }
      else if (act === 'restart') {
        // 清除遊玩紀錄：從第一章開場重新開始；角色圖片保留。原本的進度先備份一份（papercraft-town-save-v2-backup-restart），不會直接消失
        if (!confirm('要清除這個瀏覽器裡的遊玩紀錄，從第一章開場重新開始嗎？\n（金錢、道具、魔法、委託都會歸零；你上傳的角色圖片會保留。舊進度會另外備份一份。）')) return;
        try {
          const old = lsGet(SAVE_KEY);
          if (old) localStorage.setItem(SAVE_KEY + '-backup-restart', old);
          const v1 = lsGet('papercraft-town-save-v1');
          if (v1) localStorage.setItem('papercraft-town-save-v1-backup-restart', v1);
          localStorage.removeItem(SAVE_KEY); localStorage.removeItem('papercraft-town-save-v1');
          msg = '遊玩紀錄已清除，按「開始冒險」從第一章開始。';
        } catch (er) { msg = '這個瀏覽器不允許清除紀錄（可能是無痕模式或封鎖了網站資料）。'; }
        show();
      }
      else if (act === 'import') {
        const f = await pickFile('application/json,.json'); if (!f) return;
        if (lsGet(SAVE_KEY) && !confirm(t('匯入會覆蓋這個瀏覽器裡現在的進度，確定嗎？'))) return;
        try { await importSave(f); heroBlob = await kvGet('hero'); useCustom = !!(await kvGet('useCustom')) && !!heroBlob; msg = '存檔匯入完成！'; } catch (er) { msg = er instanceof SyntaxError ? '匯入失敗：檔案格式不對' : '匯入失敗：' + (er.message || '檔案格式不對'); }
        show();
      }
    });
  });
}
