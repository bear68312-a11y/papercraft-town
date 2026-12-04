import { EXTRA_SPELLS } from './magic-research.js';

const svg = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" aria-hidden="true" focusable="false">${body}</svg>`;
const paper = (edge, body) => svg(64, `<path fill="${edge}" opacity=".26" d="M32 5 58 18v28L33 62 7 48V19Z"/>
  <path fill="#fff2d1" stroke="${edge}" stroke-width="1.6" d="M32 2 57 16v29L32 59 7 45V16Z"/>
  <path fill="none" stroke="${edge}" opacity=".35" d="M32 6 53 18v25L32 55 11 43V18Z"/>
  <g transform="translate(5 4) scale(.84)" stroke="${edge}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">${body}</g>
  <path fill="${edge}" d="m32 3 3 3-3 3-3-3Zm0 48 3 3-3 3-3-3Z"/>`);

const spellPaperColors = {
  木: ['#345035', '#84a36d', '#d9e4a2'], 水: ['#2d607b', '#76b3c9', '#d4eef2'],
  雷: ['#53407d', '#a48ac1', '#f3e4af'], 火: ['#843b2b', '#d77951', '#ffd79b'],
  風: ['#36655d', '#97c3a7', '#e5f3dc'], 土: ['#704e38', '#bc9067', '#f1cb93'],
  金: ['#465661', '#9aaeb9', '#e8eff0'],
};
const elementShapes = {
  木: 'M12 49Q7 10 53 10Q54 49 16 51L9 57Z',
  水: 'M32 7C38 20 53 31 53 42A21 16 0 0 1 11 42C11 30 27 18 32 7Z',
  雷: 'M29 7H49L38 26H51L21 57L27 34H15Z',
  火: 'M31 7Q49 18 46 30L53 25Q64 54 35 57Q5 57 12 31L21 35Q31 23 31 7Z',
  風: 'M8 30Q32 8 57 19Q54 45 17 49Q34 41 40 27Q28 22 8 30Z',
  土: 'M8 44L22 21L42 11L55 40L47 54H19Z',
  金: 'M32 7L56 26L47 49L32 57L11 43L8 24Z',
};
export const ELEMENT_ICONS = Object.freeze(Object.fromEntries(Object.entries(elementShapes).map(([element, path]) => {
  const [edge, ink, fold] = spellPaperColors[element];
  return [element, paper(edge, `<path fill="${ink}" d="${path}"/><path fill="${fold}" stroke="none" d="m25 35 12-14-3 17-13 9Z"/>`)];
})));

// 各屬性保留紙色。中心的剪影以術式形狀為主，角落折紙沿用元素輪廓。
const spellSilhouettes = {
  木: ['M8 51 51 12 38 40Z', 'M12 35Q32 5 52 35L32 53Z', 'M7 47 14 21 24 38 33 12 42 37 53 22 57 47Z',
    'M14 12H49L52 35 43 50 32 58 19 47 12 30Z', 'M9 50 21 33 17 15 28 28 36 11 35 35 53 19 44 39 55 50 34 44Z',
    'M8 39Q4 24 23 23Q30 4 43 22Q60 23 57 41Q54 53 33 52Q17 55 8 39Z'],
  水: ['M32 8Q51 30 51 41Q44 58 32 56Q14 55 13 41Q15 29 32 8Z', 'M7 36Q15 20 29 30Q44 10 56 28L58 39 49 45H12Z',
    'M8 43Q18 28 56 18L53 31 27 44Z', 'M11 19Q32 5 53 19L49 42 32 55 15 42Z', 'M9 23Q6 11 24 10Q45 4 56 21L53 29H13Z M16 34H24L17 51H9Z M47 34H55L47 51H39Z',
    'M8 46Q17 35 24 42Q18 32 29 18Q28 30 35 36Q45 35 54 45Q42 56 30 52Z'],
  雷: ['M8 42 26 26 22 36 56 19 38 39 42 28 8 50Z', 'M8 26 21 12 44 13 57 27 53 44 40 52 16 51 7 37Z M20 30 26 23H40L46 31 39 41H24Z',
    'M9 46 23 28 34 29 51 10 55 17 42 35 30 34 15 49Z', 'M8 17H55V49H8Z M16 40H43V24H16Z',
    'M6 45 15 23 26 35 39 13 52 24 58 42 47 48 39 30 28 49 18 37Z', 'M6 49 34 20 52 10 48 25 57 25 29 52 35 36Z'],
  火: ['M8 47 29 27 41 29 46 13Q65 37 49 48Q35 58 25 44Z', 'M11 22 24 16 28 7 45 13 53 24 50 45 31 55 14 45Z',
    'M7 47 18 25 22 36 31 15 40 34 46 23 58 47 44 55 19 54Z', 'M7 35 22 24 37 26 57 11 52 35 43 46 19 48 19 42 7 44Z',
    'M8 48 10 35 25 38 32 27 43 37 57 34 57 49 45 54H20Z M33 6 46 19 35 25 22 20Z', 'M10 20 20 19 30 7 42 20 54 18 53 40 42 53 30 58 15 45Z'],
  風: ['M8 15Q40 8 57 26Q54 44 19 50L33 37Q27 23 8 27Z', 'M7 43Q24 31 58 23L54 33Q25 49 7 49Z M12 34Q30 20 51 18L33 24Z',
    'M9 27Q25 13 49 20L54 30 47 49H16Z M20 32 24 42H41L45 29Z', 'M7 18Q31 12 53 26L57 37Q29 24 9 28Z M8 37Q40 31 49 15L53 20Q42 46 15 49Z',
    'M9 29Q15 12 42 12L55 23 49 47 34 54 17 49 7 40Z M18 30L22 40 40 43 47 31 39 22 26 24Z', 'M7 22Q24 5 52 16L55 25Q35 15 14 27Z M9 37Q33 18 55 30L53 39Q31 34 15 42Z M16 47Q30 38 51 45L42 52H16Z'],
  土: ['M12 17 28 11 37 16 51 14 53 37 43 50 32 57 16 46 10 33Z', 'M7 47 20 35 19 27 32 24 42 10 48 27 55 30 52 43 37 51Z',
    'M6 46 18 29 27 37 38 14 46 27 49 20 58 48 36 54Z', 'M8 38 18 24 36 18 49 26 57 42 45 51 23 51Z M19 39 32 44 47 38 35 32Z',
    'M8 43 20 20 33 14 50 18 56 42 45 52 34 48 24 56Z', 'M9 14H21V22H27V14H38V22H44V14H55V45L43 54 32 58 16 49 9 38Z'],
  金: ['M8 46 44 11 50 15 29 42Z M33 51 54 26 59 29 48 48Z', 'M11 17 32 10 54 17 50 37 41 50 33 55 19 47 13 36Z',
    'M8 14 51 30 57 47 43 42 8 25Z M8 47 44 19 55 16 52 28 18 53Z', 'M23 10 51 21 43 50 13 43Z M9 35 20 47 14 54 6 51Z',
    'M8 46 17 19 25 24 20 44Z M26 46 35 10 43 21 36 51Z M43 49 52 16 58 23 51 50Z', 'M7 20 24 12 33 18 43 12 57 20 52 44 33 57 15 48Z'],
};
const researchSpellIcons = Object.fromEntries(Object.entries(EXTRA_SPELLS).map(([id, spell]) => {
  const { element, icon, kind } = spell;
  const [edge, ink, fold] = spellPaperColors[element];
  const accent = kind === 'heal' ? 'M32 27v16m-8-8h16' : kind === 'ward' ? 'M20 24l12-5 12 5m-12 1v22' :
    kind === 'line' ? 'M16 46 43 25' : kind === 'pulse' ? 'M20 49q12-12 24-4' : 'M22 38q12-9 22-5';
  return [id, paper(edge, `<path fill="${ink}" fill-rule="evenodd" d="${spellSilhouettes[element][icon]}"/><path fill="none" stroke="${fold}" stroke-width="3" d="${accent}"/><path transform="translate(43 42) scale(.26)" fill="${fold}" d="${elementShapes[element]}"/>`)];
}));

export const SPELL_ICONS = Object.freeze({
  ...researchSpellIcons,
  vine: paper('#345035', `<path fill="#6f9355" d="M14 56 9 50c7-1 13-5 14-13 1-7-2-15 4-21 6-7 17-8 23-2 7 7 2 17-5 18-6 1-10-4-8-10 1 4 5 4 7 1 2-4-3-7-7-5-7 3-5 12-6 20-1 9-7 15-17 18Z"/>
    <path fill="#c0ce77" d="M28 38c6-7 15-9 25-7-4 11-13 16-25 7ZM24 29C13 30 9 22 8 14c10 0 17 5 16 15Z"/><path fill="none" stroke="#edf0ad" d="m32 37 13-3M13 19l7 7"/>`),
  waterBolt: paper('#2d607b', `<path fill="#589bbd" d="M33 8c7 9 24 19 24 32 0 12-11 17-22 17-11 0-22-6-22-17 0-11 13-24 20-32Z"/>
    <path fill="#99d8df" stroke="none" d="M34 15c8 9 17 17 17 24-3 9-17 13-28 5 9 2 18-1 19-8 0-6-5-13-8-21Z"/><path fill="none" stroke="#edfaff" stroke-width="4" d="M23 37q1-6 7-10"/><path fill="#97d6df" d="M10 31Q1 27 8 20q6 6 2 11Z"/>`),
  lightning: paper('#53407d', `<path fill="#ae9bdf" d="m32 6 18 1-9 18 13-2L23 59l7-24-12 3Z"/>
    <path fill="#f3e1a5" stroke="none" d="m38 10 8-1-11 20 11-3-18 23 7-19-12 4Z"/><path fill="none" stroke="#8466ac" d="m13 16-5 7 5 1-5 8m47 8-6 6 5 1-5 7"/>`),
  fireball: paper('#843b2b', `<path fill="#ce6945" d="M10 40c-1-10 5-18 11-21l-1 10c7-6 13-13 13-24 9 6 12 13 11 20l7-5-1 12c11 12 5 26-13 27C21 61 12 54 10 40Z"/>
    <path fill="#f3b765" stroke="none" d="M24 48c-2-6 6-11 9-20 5 4 6 9 5 14l5-3c5 6 0 14-8 15-5 0-9-2-11-6Z"/><path fill="#fff0ab" stroke="none" d="m32 49 4-9 3 7-2 5Z"/>`),
  windBlade: paper('#36655d', `<path fill="#91cabc" d="M5 27C19 10 44 6 58 18c-6 18-25 30-47 29 17-7 25-13 30-23-10-4-22-2-36 3Z"/>
    <path fill="none" stroke="#e2f4d3" d="M13 24q23-12 40-6M20 44q19-7 28-18"/><path fill="none" stroke="#679f96" d="M27 53q16-2 25-14M5 35l12-4"/>`),
  earthSpike: paper('#704e38', `<path fill="#ad7955" d="m11 47 13-20L40 7l7 24 9 17-12 8-17-5-11 4Z"/>
    <path fill="#e0b481" d="M40 7 34 37l-7 14-16-4 13-20Z"/><path fill="#8c604a" d="m47 31 9 17-12 8 1-17Z"/><path fill="#d0a078" d="m4 42 5-8 7 2-5 8ZM46 56l11-5 3 6-11 2Z"/>`),
  metalBlade: paper('#465661', `<path fill="#879ba7" d="M8 48 23 27 55 10 51 24 30 48 13 56Z"/>
    <path fill="#e9eff0" d="M8 48 29 35 55 10 23 27Z"/><path fill="none" stroke="#fbefc2" d="M47 43v12m-6-6h12M15 11v10m-5-5h10"/>`),
  herbPull: paper('#4b6651', `<path fill="#83a371" d="M31 47C17 45 10 37 11 24c12 1 22 7 23 15 1-10 7-16 19-19-1 13-7 22-19 27Z"/>
    <path fill="none" stroke="#e8ebae" d="m19 31 12 12m5-1 10-14"/><path fill="#efd898" d="M31 26c-7 0-12-7-7-11 3-2 6-1 8 2 0-5 3-9 7-7 6 2 4 10-1 14Z"/><path fill="none" stroke="#6b9d94" stroke-width="3" d="M10 47q7 11 27 7m4 0 9-4"/>`),
});

export const STATUS_ICONS = Object.freeze({
  bind: svg(24, '<path fill="#779850" stroke="#344830" stroke-width="1.4" d="M3 19c4 1 6-1 7-6-4 0-7-3-7-7 5 0 8 2 9 5 1-5 5-8 10-7-1 6-4 9-9 9-1 6-4 10-10 8Z"/>'),
  wet: svg(24, '<path fill="#78c4db" stroke="#305b79" stroke-width="1.5" d="M12 2c3 5 8 9 8 13a8 7 0 0 1-16 0c0-4 5-9 8-13Z"/><path d="M8 15q0-3 2-4" stroke="#edffff" stroke-width="2" fill="none"/>'),
  burn: svg(24, '<path fill="#d76244" stroke="#7c392e" stroke-width="1.4" d="M5 19C1 14 6 9 9 7v5c4-4 5-7 4-10 6 4 5 8 5 9l2-2c4 7 1 13-7 13-4 0-6-1-8-3Z"/><path fill="#ffd47e" d="M10 20c-3-3 1-5 3-8 0 3 5 5 2 8Z"/>'),
  break: svg(24, '<path fill="#bf9367" stroke="#684936" stroke-width="1.5" d="M3 8 11 3l8 3 3 10-7 5-11-3Z"/><path fill="none" stroke="#644734" stroke-width="2" d="m10 4 4 7-5 3 5 7"/>'),
  shock: svg(24, '<path fill="#b69ae7" stroke="#59407d" stroke-width="1.5" d="M11 2h9l-6 8 6-1L7 22l3-9-6 1Z"/>'),
});

export const WHEEL = Object.freeze({ outer: 166, inner: 52, center: 48 });

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const spacing = Math.PI * 2 / 7;
const radial = (r, a) => [WHEEL.outer + r * Math.cos(a), WHEEL.outer + r * Math.sin(a)];
const sectorPaths = Array.from({ length: 7 }, (_, i) => {
  const angle = -Math.PI / 2 + i * spacing;
  const a = angle - spacing / 2;
  const b = angle + spacing / 2;
  const { outer, inner } = WHEEL;
  return {
    path: `M${radial(outer, a)} A${outer},${outer} 0 0 1 ${radial(outer, b)} L${radial(inner, b)} A${inner},${inner} 0 0 0 ${radial(inner, a)} Z`,
    position: radial(112, angle),
  };
});

export function wheelHTML(state) {
  try {
    const pageLabel = ['Ⅰ', 'Ⅱ', 'Ⅲ'].includes(state?.pageLabel) ? state.pageLabel : (['Ⅰ', 'Ⅱ', 'Ⅲ'][state?.page] ?? 'Ⅰ');
    const selected = sectorPaths.findIndex((_, i) => state?.slots?.[i]?.selected);
    const orderedPaths = [];
    const labels = [];
    for (const [i, { path, position: [x, y] }] of sectorPaths.entries()) {
      const slot = state?.slots?.[i];
      const empty = slot?.id == null;
      const cd = !empty && Number.isFinite(slot.cooldown) && slot.cooldown > 0;
      const modifiers = (i === selected ? ' sel' : '') + (cd ? ' cd' : '') + (empty ? ' empty' : '');
      const shape = `<path class="pc-wheel-slot${modifiers}" data-slot="${i}" d="${path}"/>`;
      orderedPaths.push(shape);
      const seconds = cd ? (slot.cooldown >= 10 ? Math.ceil(slot.cooldown) : (Math.ceil(slot.cooldown * 10) / 10).toFixed(1)) : '';
      labels.push(`<div class="pc-wheel-label${modifiers}" style="left:${x}px;top:${y}px">${empty
        ? '<span class="pc-wheel-plus">＋</span>'
        : `<span class="pc-wheel-ico">${typeof slot.icon === 'string' ? slot.icon : ''}${cd ? `<span class="pc-wheel-time">${seconds}秒</span>` : ''}</span><b>${escapeHTML(slot.name)}</b>`}</div>`);
    }
    // 最後繪製選取扇形，使加粗邊框完整蓋在共用分隔線上。
    return `<div class="pc-wheel" style="--pc-wheel-size:${WHEEL.outer * 2}px;--pc-wheel-center:${WHEEL.center * 2}px"><svg class="pc-wheel-rim" viewBox="0 0 ${WHEEL.outer * 2} ${WHEEL.outer * 2}" aria-hidden="true">${orderedPaths.filter((_, i) => i !== selected).join('')}${orderedPaths[selected] ?? ''}</svg>${labels.join('')}<button type="button" class="pc-wheel-center" data-wheel-center><strong>${pageLabel}</strong><small>點擊切換</small></button></div>`;
  } catch {
    return '';
  }
}

export const UI_CSS = `
.pc-wheel { position:fixed; z-index:30; width:var(--pc-wheel-size,332px); height:var(--pc-wheel-size,332px); transform:translate(-50%,-50%); overflow:visible; color:#fff5da; font-family:inherit; user-select:none; pointer-events:none; }
.pc-wheel-rim { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
.pc-wheel-slot { fill:#362824; fill-opacity:.5; stroke:#ebd4a9; stroke-opacity:.77; stroke-width:1.3; }
.pc-wheel-slot.cd { fill:#211c1b; }
.pc-wheel-slot.sel { fill:#f2c961; fill-opacity:.95; stroke:#ffe9a6; stroke-width:3; stroke-opacity:1; stroke-linejoin:round; }
.pc-wheel-label { position:absolute; width:86px; text-align:center; transform:translate(-50%,-50%); display:grid; justify-items:center; gap:2px; font-size:12px; color:#fff6de; text-shadow:0 1px 2px #20150e,0 0 4px #211507; }
.pc-wheel-label b { max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pc-wheel-label.sel { color:#3a2412; text-shadow:0 1px #ffe8a8; }
.pc-wheel-ico { position:relative; display:grid; place-items:center; width:38px; height:38px; }
.pc-wheel-ico svg, .pc-spellchip .ico svg, .pc-pickup .ico svg, .pc-stico svg { display:block; width:100%; height:100%; }
.pc-wheel-time { position:absolute; inset:0; display:grid; place-items:center; border-radius:9px; background:#292126a6; color:#fff5d4; font-size:11px; font-weight:800; text-shadow:0 1px #321d12; white-space:nowrap; }
.pc-wheel-plus { font-size:24px; }
.pc-wheel-center { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:var(--pc-wheel-center,96px); height:var(--pc-wheel-center,96px); box-sizing:border-box; display:grid; place-content:center; gap:2px; border:2px solid #d4b980; border-radius:50%; background:#382b25e8; color:#fff0cb; font:inherit; text-align:center; cursor:pointer; pointer-events:auto; }
.pc-wheel-center strong { font-size:27px; line-height:1; }
.pc-wheel-center small { font-size:11px; }
.pc-wheel-center:hover { background:#594135; }
.pc-spellchip,.pc-pickup,.pc-discard { box-sizing:border-box; border:1.5px solid var(--edge,#624432); border-radius:9px; color:var(--ink,#3a2412); background:repeating-linear-gradient(0deg,#795b2910 0 1px,transparent 1px 5px),var(--paper,#f6ecd4); box-shadow:0 2px 0 #583d2640; }
.pc-spellchip,.pc-pickup { display:inline-flex; align-items:center; gap:7px; padding:4px 8px; font-size:13px; max-width:100%; }
.pc-spellchip b,.pc-pickup b { min-width:0; overflow-wrap:anywhere; }
.pc-spellchip .ico,.pc-pickup .ico { display:grid; place-items:center; width:25px; height:25px; flex:none; }
.pc-spellchip .cd:empty,.pc-spellchip.none .ico:empty { display:none; }
.pc-spellchip.cooling .cd,.pc-pickup .key { padding:2px 5px; border-radius:4px; background:#594235; color:#fff0cd; font-weight:700; white-space:nowrap; }
.pc-spellchip.none { color:#705747; }
.pc-stico { display:inline-block; width:15px; height:15px; vertical-align:middle; filter:drop-shadow(0 0 1px #fff4d2); }
.pc-pickup { position:fixed; z-index:23; transform:translate(-50%,-100%); pointer-events:none; max-width:calc(100vw - 12px); white-space:normal; }
.pc-pickup .n { color:#6f4d32; white-space:nowrap; }
.pc-discard { width:min(100%,420px); padding:12px; }
.pc-discard .t { font-weight:800; margin-bottom:8px; overflow-wrap:anywhere; }
.pc-discard .row { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.pc-discard label { display:flex; gap:4px; align-items:center; }
.pc-discard input { width:4.4em; box-sizing:border-box; padding:6px 3px 6px 5px; background:#fff7e2; color:inherit; border:1px solid #a88b66; border-radius:5px; font:inherit; }
.pc-discard button,.pc-wcfg-spell { padding:6px 8px; font:inherit; font-weight:700; color:inherit; background:var(--paper2,#ecdcb8); border:1px solid #a78b63; border-radius:6px; cursor:pointer; }
.pc-discard .warn { color:#82392a; font-size:13px; margin:8px 0; overflow-wrap:anywhere; }
.pc-discard .warn:empty { margin:0; }
.pc-discard [data-dc="ok"] { background:#973f2e; color:#fff6df; border-color:#753021; }
.pc-veil.research .pc-panel:has(.pc-wheelcfg) { display:flex; flex-direction:column; overflow:hidden; }
.pc-panel:has(.pc-wheelcfg) .pc-magic-panel { display:flex; flex-direction:column; min-height:0; }
.pc-wheelcfg { display:grid; min-height:0; grid-template-rows:auto minmax(0,1fr); grid-template-columns:minmax(0,1fr) minmax(0,2.2fr); gap:10px 14px; align-items:start; width:100%; box-sizing:border-box; min-width:0; }
.pc-wheelcfg > :is(p,h4) { grid-column:1/-1; margin:0; }
.pc-wheelcfg > p { padding-top:10px; }
.pc-wcfg-library,.pc-wcfg-layout { min-width:0; }
.pc-wcfg-library { display:flex; flex-direction:column; min-height:0; max-height:100%; }
.pc-wcfg-filter { flex:none; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; margin-bottom:6px; }
.pc-wcfg-filter input { grid-column:1/-1; }
.pc-wcfg-filter :is(input,select) { min-width:0; padding:5px; }
.pc-wcfg-list { display:grid; gap:5px; min-width:0; min-height:0; max-height:min(410px,48dvh); overflow-y:auto; overscroll-behavior:contain; }
.pc-wcfg-layout h4 { margin:3px 0; }
.pc-wcfg-hot { margin-bottom:7px; }
.pc-wcfg-pages { display:grid; gap:10px; min-width:0; }
.pc-wcfg-spell { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; text-align:left; gap:1px 6px; min-height:40px; min-width:0; overflow-wrap:anywhere; }
.pc-wcfg-spell > small { grid-column:2; }
.pc-wcfg-spell:has(> small) > svg { grid-row:span 2; }
.pc-wcfg-spell small { font-size:11px; color:#694c37; }
.pc-wcfg-spell.picked,.pc-wcfg-slot.picked,.pc-wcfg-hslot.picked { background:#f4d37e; outline:2px solid #9c692c; outline-offset:-2px; }
.pc-wcfg-page { min-width:0; }
.pc-wcfg-page h4 { margin:0 0 5px; font-size:13px; }
.pc-wcfg-slots,.pc-wcfg-hot { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:4px; }
.pc-wcfg-hot { grid-column:1/-1; grid-template-columns:repeat(9,minmax(0,1fr)); }
.pc-wcfg-slot,.pc-wcfg-hslot { display:grid; place-items:center; min-width:0; min-height:40px; padding:2px; box-sizing:border-box; text-align:center; overflow-wrap:anywhere; color:var(--ink,#3a2412); background:#fff4d8; border:1px dashed #ad895c; border-radius:6px; cursor:pointer; font-size:12px; }
.pc-wcfg-slot > span,.pc-wcfg-hslot > span { max-width:100%; }
.pc-wcfg-slot.over,.pc-wcfg-hslot.over { border:2px solid #46756b; background:#dbe8c8; }
.pc-wcfg-spell svg,.pc-wcfg-slot svg,.pc-wcfg-hslot svg { display:block; width:24px; height:24px; flex:none; max-width:100%; }
.pc-wheel-center:focus-visible,.pc-discard button:focus-visible,.pc-wcfg-spell:focus-visible,.pc-wcfg-slot:focus-visible,.pc-wcfg-hslot:focus-visible { outline:2px solid #427d77; outline-offset:2px; }
@media (max-width:610px) {
  .pc-wheelcfg { grid-template-columns:minmax(0,1fr); grid-template-rows:auto auto minmax(0,1fr); gap:6px; }
  .pc-wcfg-layout { grid-row:2; }
  .pc-wcfg-pages { gap:3px; }
  .pc-wcfg-slot,.pc-wcfg-hslot { min-height:34px; padding:0; font-size:9px; }
  .pc-wcfg-slot > span:not(.plus),.pc-wcfg-hslot > span:not(.plus) { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .pc-wcfg-slot svg,.pc-wcfg-hslot svg { width:16px; height:16px; }
  .pc-wcfg-hslot { position:relative; }
  .pc-wcfg-hslot b { position:absolute; top:1px; left:2px; }
  .pc-wcfg-list { grid-template-columns:repeat(2,minmax(0,1fr)); max-height:clamp(80px,calc(100dvh - 490px),260px); }
}
`;

// 月露薄荷紙片：銀綠鋸齒葉、成對葉序與淡紫色花穗。
export const MINT_LEAF = [[0,0],[4,-2],[8,-5],[9,-4],[13,-6],[13,-4],[17,-5],[16,-3],[21,-3],[20,-1],[25,0],[20,2],[21,3],[16,4],[17,5],[12,5],[13,6],[8,5],[5,3]];
export const MINT_STEMS = [[23,44.1],[24,33],[22,23],[26,10],[28,4]];
export const MINT_LEAVES = [[24,36,-153,.72],[24,33,-24,.82],[23,27,-156,.88],[23,24,-17,.86],[25,18,-157,.66],[26,14,-26,.62],[27,8,-115,.36]];
export const MINT_FLOWERS = [[26,11,1],[29,7,.82],[24,6,.78],[29,3,.55],[21,10,.68]];
const leafPoints = MINT_LEAF.map((xy) => xy.join(',')).join(' ');
const mintLeaf = (x,y,a,k) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><polygon points="${leafPoints}" fill="#79ac8d" stroke="#405f53" stroke-width=".8"/><path d="M1 0H22 M7 0l5 -3m0 3 5 2m-1 -2 4 -2" stroke="#d0dfa0" stroke-width=".8" fill="none"/><ellipse cx="16" cy="1.7" rx="1.6" ry="1" fill="#d9f5ea"/></g>`;
const mintFlower = (x,y,k) => `<g transform="translate(${x} ${y}) scale(${k})">${Array.from({length:5}, (_,i) => `<ellipse cy="-2" rx="1.35" ry="2" transform="rotate(${i*72})" fill="#e5d8f1" stroke="#a596be" stroke-width=".45"/>`).join('')}<circle r=".8" fill="#e0bf7d"/></g>`;
export const UPDATE8_ICONS = {
  mint: `<polyline points="${MINT_STEMS.map((xy) => xy.join(',')).join(' ')}" fill="none" stroke="#4b774f" stroke-width="2"/>${MINT_LEAVES.map((xy) => mintLeaf(...xy)).join('')}${MINT_FLOWERS.map((xy) => mintFlower(...xy)).join('')}`,
  mintLeaves: `<g stroke-linejoin="round">${[[12,34,-36,.9],[33,32,-147,1],[21,23,8,.64],[14,27,-16,.7],[26,34,-163,.55]].map((xy) => mintLeaf(...xy)).join('')}</g>`,
  mintSachet: '<g stroke="#67475f" stroke-width="1.5" stroke-linejoin="round"><path fill="#d5bfdf" d="M19 16 14 7l6 2 5-4 5 4 6-2-5 10c1 7 10 13 10 20-4 8-30 8-34 0 0-8 9-15 12-21z"/><path fill="#f0ddea" stroke="none" d="M20 22q-7 9-7 15l8 3q-4-5 1-17z"/><path fill="none" stroke="#a2763f" stroke-width="2" d="M17 16q7 4 15 0m-7 2c-22-17-15 8 0 0 19-17 19 7 0 0l-6 12m6-12 8 11"/></g>',
  manaStabilizer: `<g stroke="#554559" stroke-width="1.5"><path d="M18 12h12v7q12 7 12 15a18 12 0 0 1-36 0q0-8 12-15z" fill="#deedee"/><path d="M9 30q15 4 30 0v6q-3 9-15 9T9 36z" fill="#b4c769"/><path d="M17 6q7-3 14 0l-1 8H18z" fill="#b78b61"/><path d="M12 28q3-5 8-7" stroke="#fff" stroke-width="2" fill="none"/></g>${mintLeaf(17,39,-21,.58)}`,
  mintTea: `<g stroke="#6a5261" stroke-width="1.4"><ellipse cx="25" cy="38" rx="21" ry="5" fill="#e5d4e7"/><path d="M34 20q14-5 10 6-3 6-11 4" fill="none" stroke-width="3"/><path d="M6 20h31q-1 17-15 17T6 20" fill="#e1eacb"/><ellipse cx="21.5" cy="20" rx="15.5" ry="4" fill="#dcca74"/><path d="M17 13q-5-4 0-9m8 9q-5-4 0-9" fill="none" stroke="#ac8f9e"/></g>${mintLeaf(17,21,-12,.46)}`,
  dimensionBox: '<g stroke="#604453" stroke-width="1.5" stroke-linejoin="round"><path d="m5 20 23-13 15 9-23 15z" fill="#fbecd0"/><path d="M5 20v13l15 10V31z" fill="#a898c4"/><path d="M20 31l23-15v13L20 43z" fill="#736ca5"/><path d="m5 24 15 10 23-15M5 30l15 10 23-15" fill="none" stroke="#d9ac62" stroke-width="2"/><path d="m16 20 12-8 7 4-12 9z" fill="#b3d9fa" stroke="#9e7546"/><path d="m22 20 6-7 1 5-6 5z" fill="#fff5d8" stroke="none"/><path d="M26 34l5-3v4l-5 3z" fill="#edd18a"/></g>',
};
