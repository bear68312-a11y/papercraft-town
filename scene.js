import { t } from './lib/i18n.js';
// 紙雕異世界小鎮 — a pop-up isekai market town; the heroine is the user's own character art as a laminated cutout.
//
// PAPER SPEC
// BRIEF    a fantasy ("isekai") town in pop-up papercraft; the heroine walks it with WASD; her art is the user's PNG
// SUBJECT  a crystal fountain on a plaza printed with a lilac magic circle, ringed by timber-frame guild houses, a mage
//          tower and four shops in its houses; the reader looks first at the heroine on the cobbled road at the plaza's edge
// STOCK    cream cardstock, quiet fibre (0.35 felt); the heroine: a laminated cutout of her art with a printed cut edge
// PALETTE  ground #cdc9a6 / #b9bd93 / #d8cfae, road #e8dcc0 + cobble #b9a585, lead family the roofs: teal #3f7f80,
//          brick-red #b4523c, indigo #4c5996, plum #7a4a78; plaster #efe2c4, timber #5a3a2a; accents gold #e0b24a,
//          crystal #7fd2d6, lilac #a996d0; ink #2e1f2a; shadows warm amber (the day leak), muted sage greens
// LIGHT    the harness day key (warm, from the upper left), frontal fill ~1/3, panes glow 0.35 by day
// LENS     fov 26, pitch 47, sharp band over the plaza, big blurred trees / bushes over the bottom edge
// GROUND   pale sage paper, a torn cobbled road (bends twice in frame) and a cross lane, a round cobbled plaza with a
//          printed magic circle; grass ticks and tiny flowers in drifts
// LAYOUT   road from the lower right through the plaza to the top left; houses round the plaza, the tower behind it to
//          the left, shop signs by four house doors, a quest board by the road; woods and crystal groups outside the town
// TYPES    houses: box folds; tower: 10-sided prism with a cone; fountain: octagon prism + crossed crystal; trees: crosses;
//          bushes: layered cards; props / critters: facing cards; far castle: a backdrop flat on stepped hill sails
// LIFE     drifting petals, butterflies at the flower beds, a flock of birds, cloud shadows, slimes that hop and shy away
// SOUND    the harness's soft flaps and footsteps only
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { layeredCard, clusterLayout, boxFold, prismFold, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { MINT_LEAF, MINT_STEMS, MINT_LEAVES, MINT_FLOWERS } from './ui-art.js';
import { createCharacterCards } from './lib/character-directions.js';
import { createStaffNavigation } from './lib/staff-navigation.js';
import { initGame, HOURS, SHOPS } from './game-ui.js';

// the heroine: the default picture, or the player's own one from the start screen (a blob URL kept in this browser)
const HERO_SRC = (window.__hero && window.__hero.src) || './assets/hero.png';
window.__boot?.stage('images');
// 圖片載入：用 onload／onerror 判斷（不單靠 decode()，Safari 的 decode() 偶爾無故失敗），有時限、失敗重試一次，
// 最後仍失敗就說出是哪個檔案（載入畫面會顯示），不會無聲無息地卡住
function loadImg(src, tries = 2) {
  return new Promise((res, rej) => {
    const im = new Image(); let timer = 0, over = false;
    const fail = (why) => {
      if (over) return; over = true; clearTimeout(timer); im.onload = im.onerror = null;
      if (tries > 1) { const again = src.startsWith('blob:') ? src : src + (src.includes('?') ? '&' : '?') + 'retry=' + Date.now(); loadImg(again, tries - 1).then(res, rej); }
      else rej(new Error('圖片載入失敗：' + src.replace(/[?#].*$/, '').replace(/^.*\//, '') + '（' + why + '）'));
    };
    im.onload = () => {
      if (over) return; over = true; clearTimeout(timer);
      if (!im.naturalWidth) { over = false; return fail('檔案損壞'); }
      // 先解碼好再用（最多等 3 秒；解碼失敗也沒關係，onload 已經代表圖片可以畫）
      const dec = im.decode ? im.decode().catch(() => {}) : Promise.resolve();
      Promise.race([dec, new Promise((r) => setTimeout(r, 3000))]).then(() => res(im));
    };
    im.onerror = () => fail('讀不到');
    timer = setTimeout(() => fail('逾時'), 20000);
    im.src = src;
  });
}
let heroImg;
try { heroImg = await loadImg(HERO_SRC, HERO_SRC.startsWith('blob:') ? 1 : 2); }
catch (e) { if (HERO_SRC === './assets/hero.png') throw e; heroImg = await loadImg('./assets/hero.png'); }
window.__boot?.stage('build');

// ---- 1. palette (derived from the brief and the heroine: lilac, gold and cream; the roofs carry the colour) --------
const C = {
  ground: '#cdc9a6', washA: '#b9bd93', washB: '#d8cfae', road: '#e8dcc0', cobble: '#b9a585', plaza: '#e3d6b8',
  leafA: '#7f9a5a', leafB: '#5f7f50', leafC: '#9aa865', gold: '#e0b24a', blossom: '#e2a6bf', lilac: '#a996d0',
  plaster: '#efe2c4', plasterB: '#ead1ab', timber: '#5a3a2a', stone: '#b8ab94', ink: '#2e1f2a', window: '#ffc85e',
  teal: '#3f7f80', red: '#b4523c', indigo: '#4c5996', plum: '#7a4a78', crystal: '#7fd2d6', crystalDeep: '#3f8fa0',
};
const D = P2.draw2;

// ---- 2. layout: the road, the lane and the plaza --------------------------------------------------------------------
const roadX = (z) => 3 + z * 0.55 + Math.sin(z * 0.15) * 2.4 + Math.sin(z * 0.23 + 1) * 1.8;
const PL = { x: roadX(-10), z: -10, r: 7.5 };
const laneZ = (x) => PL.z + Math.sin((x - PL.x) * 0.11) * 2.2 + (x - PL.x) * 0.12;
const lanePts = Array.from({ length: 181 }, (_, i) => { const x = -85 + i * 0.75; return [x, laneZ(x)]; });   // ends before the guild's backstage
// west of the town: 迷夢森林 (forest), 甲蟲平原 (plains), 紫晶礦坑 (mine); the lane runs on as a dirt road
const DORMANT_WEST = false;
const REGION = { forest: [-97, -50], plains: [-142, -97], mine: [-180, -142] };
const regionOf = (x) => (x < REGION.mine[1] ? 'mine' : x < REGION.plains[1] ? 'plains' : x < REGION.forest[1] ? 'forest' : 'town');
const westPts = Array.from({ length: DORMANT_WEST ? 181 : 72 }, (_, i) => { const x = (DORMANT_WEST ? -178 : -96) + i * 0.75; return [x, laneZ(x)]; });
const HERO_AT = [roadX(1.5) - 0.3, 1.5];
// the town the heroine may walk (extended: west woods, east meadow, the north road), and the guild hall's INSIDE: a
// pop-up room built on a far corner of the same page, ringed by dark backstage paper; the door takes her there
const TOWN = { x0: DORMANT_WEST ? -176 : -96, x1: 46, z0: -48, z1: 15 };   // x0: the far end of the mine (the town itself ends near x -46)
const ROOM = { x: 112, z: 0, w: 26, d: 16 };            // centre, width (x), depth (z): back wall at z - d/2 + 1
const INN = { x: 112, z: -38, w: 28, d: 18 };            // the inn 綿羊亭's inside, further along the same backstage
const inR = (R, x, z, m = 0) => Math.abs(x - R.x) < R.w / 2 - 1 - m && z > R.z - R.d / 2 + 1.4 + m && z < R.z + R.d / 2 - m;
// the inn's 2F: a corridor with three doors, and the three guest rooms (one per room tier), further south on the backstage
const INN2 = { x: 112, z: 27, w: 30, d: 10 };
const ROOMS2 = { small: { x: 90, z: 62, w: 14, d: 12 }, std: { x: 112, z: 62, w: 16, d: 12 }, suite: { x: 134, z: 62, w: 18, d: 12 } };
// the four shops (更新項目 08): each opens from a plaza house; their insides stand in a row on the backstage's north end
// (a 2 x 2 grid, far enough apart that the room's camera never sees the next shop)
const SHOPR = {
  weapon: { x: 82, z: -74, w: 26, d: 18 }, food: { x: 116, z: -74, w: 26, d: 18 },
  stone: { x: 82, z: -106, w: 26, d: 18 }, tailor: { x: 116, z: -106, w: 26, d: 18 },
};
const SHOP_INFO = {
  weapon: { name: '武器店', sign: ['武器', '鍛冶'], col: '#7a3a2e', wall: ['#e6d6c2', '#c8b29a'], img: 'npc_weapon', h: 5.3, home: 12, floor: ['#a08a72', '#8e7862', '#7a3a2e', C.gold] },
  food:   { name: '食品店', sign: ['食品', '麵包'], col: '#8a5a2a', wall: ['#f4e4c4', '#dcc49c'], img: 'npc_food', h: 4.8, home: 11, floor: ['#c8a070', '#b48a5c', '#a8503a', '#f3e6c8'] },
  stone:  { name: '魔石店', sign: ['魔石', '研磨'], col: '#3f4f7a', wall: ['#dcd6ec', '#b4aad0'], img: 'npc_stone', h: 5.2, home: 0, floor: ['#9a8a9e', '#887890', '#3f4f7a', C.gold] },
  tailor: { name: '裁縫店', sign: ['裁縫', '布料'], col: '#a85a78', wall: ['#f6e2e4', '#dcbec4'], img: 'npc_tailor', h: 5.0, home: 3, floor: ['#d0aa80', '#bc966c', '#c87890', '#f3e6c8'] },
};
const inRoom = (x, z, m = 0) => inR(ROOM, x, z, m) || inR(INN, x, z, m) || inR(INN2, x, z, m) || Object.values(ROOMS2).some((R) => inR(R, x, z, m)) || Object.values(SHOPR).some((R) => inR(R, x, z, m));
const VIEW_TOWN = 50, VIEW_ROOM = 38;
const ZOOM = { min: .7, max: 2.5, rate: .0012, damping: 12 };
let zoomTarget = 1, zoomScale = 1;                   // camera distance outside / inside

// autoOpen false: the world never folds on a click; pieces rise as the heroine comes near them (section 7)
const H = createHarness({ ground: C.ground, view: { pitch: 47, dist: VIEW_TOWN, target: [PL.x + 1, 1.5, -7] }, bounds: { x0: -200, x1: 150, z0: -126, z1: 80 }, play: true, autoOpen: false,
  walkArea: { x0: TOWN.x0, x1: 145, z0: -114, z1: 70 }, subject: HERO_AT });
const { walk, flags } = H;
const directionKeys = [
  'hero', 'receptionist', 'rosanna', 'npc_weapon', 'npc_food', 'npc_stone', 'npc_tailor',
  'bear_calm', 'bear_rage', 'spirit_front', 'slime_blue', 'slime_teal', 'slime_metal',
];
const directionAtlases = Object.fromEntries(await Promise.all(directionKeys.map(async (key) => [
  key, await loadImg(`./assets/${key}_directions.webp`, 1).catch(() => loadImg(`./assets/${key}_directions.png`,1).catch(() => null)),
])));
const characters = createCharacterCards(H, directionAtlases);
H.beforeRender = characters.update;
const stageActors = new Map(), staff = [], staffNav = createStaffNavigation(walk);
const outdoorStaffBounds = ([x,z]) => x >= -35 && x <= TOWN.x1 - 1 && z >= -39 && z <= TOWN.z1 - 1;
const staffNames = { erin:'艾琳', rosanna:'露珊娜', weapon:'德坎', food:'瑪芮', stone:'賽洛斐爾', tailor:'妮珂' };
const staffMarker = (key, height, street = false) => ({
  kind:'npc', id: key === 'erin' || key === 'rosanna' ? key : 'shop_' + key,
  shop: SHOP_INFO[key] ? key : undefined, staffKey:key, street, x:0, z:0, y:height+1, r:2.7,
  label:'和' + staffNames[key] + '說話',
});
function staffStation(key, handle, art, height, room, rounds) {
  const service = INTER.find((it) => it.kind === 'npc' && it.id === staffMarker(key,height).id);
  const home = handle.group.position;
  staff.push({ key, handle, art, height, room, rounds, service, marker:staffMarker(key,height),
    home:[home.x,home.z], contains:([x,z]) => inR(room,x,z), idle:2, round:0, pace:0 });
}
walk.block((x, z) => x > TOWN.x1 && !inRoom(x, z));     // between the town and the room: nothing to walk on
walk.block((x, z) => x <= TOWN.x1 && z > TOWN.z1);       // the town's own south edge (the walk area runs further south for the inn's 2F)
walk.block((x, z) => x <= TOWN.x1 && z < TOWN.z0);       // and its north edge (the walk area runs further north for the shops)
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

const roadDist = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.25) d = Math.min(d, Math.hypot(x - roadX(z + s), s)); return d; };
const laneDist = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.25) d = Math.min(d, Math.hypot(s, z - laneZ(x + s))); return d; };
const plazaDist = (x, z) => Math.hypot(x - PL.x, z - PL.z) - PL.r;

H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, bandOf, drifts }) => {
  washes([C.washA, C.washA, C.washB, C.washB, '#c4c39a']);
  // the west: a torn region of paper for each area (forest moss, golden plains, dark mine slate), then their marks
  const regionPts = (x0, x1) => { const pts = []; for (let z = -95; z <= 45; z += 3) pts.push([x1 + Math.sin(z * 0.21) * 2.6 + Math.sin(z * 0.5) * 0.8, z]); for (let z = 45; z >= -95; z -= 3) pts.push([x0 + Math.sin(z * 0.17 + 1) * 2.6, z]); return pts; };
  torn(regionPts(REGION.forest[0], REGION.forest[1]), P2.rgba('#7a9064', 0.6));
  if (DORMANT_WEST) torn(regionPts(REGION.plains[0], REGION.plains[1]), P2.rgba('#dccf96', 0.75));
  if (DORMANT_WEST) torn(regionPts(-205, REGION.mine[1]), '#5c5668');
  for (let k = 0; k < 1500; k++) { const x = REGION.forest[0] + rnd() * 47, z = -95 + rnd() * 140; g.fillStyle = P2.rgba(['#5f7a4a', '#8a6a3a', '#a8783a', '#6a8a52'][Math.floor(rnd() * 4)], 0.55); g.beginPath(); g.ellipse(X(x), Z(z), (0.15 + rnd() * 0.2) * ppu, (0.08 + rnd() * 0.1) * ppu, rnd() * 3, 0, 7); g.fill(); }   // leaf litter
  if (DORMANT_WEST) for (let k = 0; k < 14; k++) { const x = -126 + rnd() * 18, z = laneZ(-118) - 18 + rnd() * 16, r = (1 + rnd() * 2.2) * ppu; const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r); gr.addColorStop(0, 'rgba(40,24,16,0.75)'); gr.addColorStop(0.6, 'rgba(90,60,30,0.45)'); gr.addColorStop(1, 'rgba(90,60,30,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); }   // scorch marks of the beetle king's shells
  for (let k = 0; k < 2600; k++) { const x = -205 + rnd() * 63, z = -95 + rnd() * 140; g.fillStyle = P2.rgba(rnd() < 0.5 ? '#46404f' : '#726a7e', 0.6); g.beginPath(); g.ellipse(X(x), Z(z), (0.2 + rnd() * 0.35) * ppu, (0.12 + rnd() * 0.2) * ppu, rnd() * 3, 0, 7); g.fill(); }   // rubble on the mine floor
  for (let k = 0; k < 160; k++) { const x = -190 + rnd() * 46, z = -70 + rnd() * 90; g.fillStyle = P2.rgba('#c8a8f0', 0.75); g.beginPath(); g.moveTo(X(x), Z(z) - 0.25 * ppu); g.lineTo(X(x) + 0.12 * ppu, Z(z)); g.lineTo(X(x), Z(z) + 0.25 * ppu); g.lineTo(X(x) - 0.12 * ppu, Z(z)); g.fill(); }   // crystal glints
  { const rails = westPts.filter(([x]) => x < -146).map(([x, z]) => [x, z + 2.6]); for (const off of [-0.45, 0.45]) { g.strokeStyle = '#2e2a34'; g.lineWidth = 0.14 * ppu; g.beginPath(); rails.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z + off)) : g.moveTo(X(x), Z(z + off)))); g.stroke(); }
    g.fillStyle = '#7a5a3a'; for (let i = 0; i < rails.length; i += 2) { const [x, z] = rails[i]; g.fillRect(X(x) - 0.12 * ppu, Z(z) - 0.7 * ppu, 0.24 * ppu, 1.4 * ppu); } }
  if (DORMANT_WEST) { const cx = -160, cz = laneZ(-160) - 8; g.strokeStyle = 'rgba(220,210,255,0.55)'; g.lineWidth = 0.06 * ppu; for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(X(cx), Z(cz)); g.lineTo(X(cx + Math.cos(a / 12 * 6.283) * 9), Z(cz + Math.sin(a / 12 * 6.283) * 7)); g.stroke(); } for (let r = 1.5; r < 9; r += 1.4) { g.beginPath(); for (let a = 0; a <= 12; a++) { const t = a / 12 * 6.283; (a ? g.lineTo : g.moveTo).call(g, X(cx + Math.cos(t) * r), Z(cz + Math.sin(t) * r * 0.78)); } g.stroke(); } }   // the spider's web on the floor
  // the dirt road west, past the town's cobbles
  torn(bandOf(westPts.filter(([x]) => x < -44), 1.7), '#b8a07a'); torn(bandOf(westPts.filter(([x]) => x < -44), 1.35), '#d2bc90');
  // the lane and the road: torn pale strips with a darker worn fringe and printed cobbles
  torn(bandOf(lanePts.filter(([x]) => x > -50), 1.75), P2.shade(C.cobble, 0.1));
  torn(bandOf(lanePts.filter(([x]) => x > -50), 1.45), C.road);
  torn(band(roadX, (z) => 2.25 + Math.sin(z * 0.4) * 0.12), P2.shade(C.cobble, 0.1));
  torn(band(roadX, (z) => 1.95 + Math.sin(z * 0.4) * 0.12), C.road);
  const cobble = (x, z, s) => {
    const w = (0.32 + rnd() * 0.2) * s * ppu, h = w * (0.6 + rnd() * 0.25);
    g.fillStyle = P2.rgba(P2.shade(C.road, -0.08 - rnd() * 0.08), 0.9);
    g.beginPath(); g.ellipse(X(x), Z(z), w / 2, h / 2, (rnd() - 0.5) * 0.4, 0, 7); g.fill();
    g.strokeStyle = P2.rgba(C.cobble, 0.75); g.lineWidth = 0.05 * ppu; g.stroke();
    g.fillStyle = 'rgba(255,248,232,0.55)'; g.beginPath(); g.ellipse(X(x) - w * 0.12, Z(z) - h * 0.15, w * 0.22, h * 0.15, 0, 0, 7); g.fill();
  };
  for (let k = 0; k < 3600; k++) { const z = -95 + rnd() * 140, x = roadX(z) + (rnd() - 0.5) * 3.3; if (rnd() < 0.75) cobble(x, z, 1); }
  for (let k = 0; k < 2000; k++) { const x = -48 + rnd() * 98, z = laneZ(x) + (rnd() - 0.5) * 2.4; if (rnd() < 0.75) cobble(x, z, 1); }
  // the plaza: a torn rim, rings of cobbles, and a lilac magic circle printed round the fountain
  const circle = (r, n = 64, wob = 0.03) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, w = 1 + wob * Math.sin(a * 5 + 1) + wob * 0.6 * Math.sin(a * 9); return [PL.x + Math.cos(a) * r * w, PL.z + Math.sin(a) * r * w]; });
  torn(circle(PL.r + 0.5), P2.shade(C.cobble, 0.1));
  torn(circle(PL.r), C.plaza);
  for (let rr = 4.2; rr < PL.r - 0.2; rr += 0.45) { const n = Math.round(rr * 2 * Math.PI / 0.42); for (let i = 0; i < n; i++) { const a = (i + (rr * 3) % 1) / n * Math.PI * 2; cobble(PL.x + Math.cos(a) * rr, PL.z + Math.sin(a) * rr, 0.85); } }
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w * ppu; g.beginPath(); g.ellipse(X(PL.x), Z(PL.z), r * ppu, r * ppu, 0, 0, 7); g.stroke(); };
  ring(3.95, 0.22, P2.rgba(C.lilac, 0.85)); ring(3.45, 0.1, P2.rgba(C.lilac, 0.8)); ring(2.6, 0.12, P2.rgba(C.gold, 0.8));
  g.fillStyle = P2.rgba(C.lilac, 0.85);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = PL.x + Math.cos(a) * 3.7, z = PL.z + Math.sin(a) * 3.7; g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.fillRect(-0.06 * ppu, -0.12 * ppu, 0.12 * ppu, 0.24 * ppu); if (i % 3 === 0) { g.beginPath(); g.arc(0, 0, 0.14 * ppu, 0, 7); g.fill(); } g.restore(); }
  g.strokeStyle = P2.rgba(C.gold, 0.75); g.lineWidth = 0.09 * ppu; g.beginPath();
  for (let i = 0; i <= 6; i++) { const a = (i * 2 / 6) * Math.PI * 2 / 2 * 1 + i * Math.PI * 2 / 6 * 1.5; const x = PL.x + Math.cos(i * Math.PI * 2 / 6 * 2.5) * 3.4, z = PL.z + Math.sin(i * Math.PI * 2 / 6 * 2.5) * 3.4; void a; (i ? g.lineTo : g.moveTo).call(g, X(x), Z(z)); }
  g.stroke();
  // grass ticks and tiny flowers gathered in drifts, kept off the cobbles
  // the east meadow: a soft torn patch of pale moonlit grass where the 月光草 grows
  { const pts = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, w = 1 + 0.08 * Math.sin(a * 4 + 1) + 0.05 * Math.sin(a * 7); return [33 + Math.cos(a) * 11 * w, -12 + Math.sin(a) * 8 * w]; });
    torn(pts, P2.rgba('#c9cfa8', 0.85)); }
  // the guild hall inside: dark backstage paper all round, a plank floor, a runner from the door to the counter
  {
    g.fillStyle = '#3a2a32'; g.fillRect(X(70), Z(-126), 80 * ppu, 211 * ppu); g.fillRect(X(62), Z(-126), 8 * ppu, 64 * ppu);   // (a little wider at the north end, round the shops)
    g.fillStyle = 'rgba(169,150,208,0.10)'; for (let k = 0; k < 720; k++) { const x = 70 + rnd() * 80, z = -126 + rnd() * 208; if (inRoom(x, z, -2)) continue; g.beginPath(); g.arc(X(x), Z(z), (0.1 + rnd() * 0.25) * ppu, 0, 7); g.fill(); }
    // a plank floor, a runner rug and an exit mat for each inside (the guild hall, the inn)
    const floor = (R, light, dark, rug, rugEdge) => {
      const x0 = R.x - R.w / 2, z0 = R.z - R.d / 2;
      g.fillStyle = light; g.fillRect(X(x0), Z(z0), R.w * ppu, R.d * ppu);
      for (let i = 0; i < R.d / 0.8; i++) {                                    // planks with staggered joints
        const z = z0 + i * 0.8; g.fillStyle = i % 2 ? dark : light; g.fillRect(X(x0), Z(z), R.w * ppu, 0.76 * ppu);
        g.fillStyle = '#6e4428'; for (let x = x0 + (i % 3) * 1.7; x < x0 + R.w; x += 5.1) g.fillRect(X(x), Z(z), 0.06 * ppu, 0.76 * ppu);
        g.fillStyle = 'rgba(255,240,210,0.25)'; g.fillRect(X(x0), Z(z), R.w * ppu, 0.06 * ppu);
      }
      g.strokeStyle = '#4a2e1e'; g.lineWidth = 0.25 * ppu; g.strokeRect(X(x0), Z(z0), R.w * ppu, R.d * ppu);
      g.fillStyle = rug; g.fillRect(X(R.x - 1.6), Z(R.z - 2), 3.2 * ppu, (R.d / 2 + 2) * ppu);   // the runner
      g.fillStyle = rugEdge; g.fillRect(X(R.x - 1.35), Z(R.z - 2), 0.12 * ppu, (R.d / 2 + 2) * ppu); g.fillRect(X(R.x + 1.23), Z(R.z - 2), 0.12 * ppu, (R.d / 2 + 2) * ppu);
      g.fillStyle = '#6e5a3a'; g.fillRect(X(R.x - 2), Z(R.z + R.d / 2 - 1.4), 4 * ppu, 1.4 * ppu);      // the door mat
      g.fillStyle = '#f3e6c8'; g.font = `bold ${0.8 * ppu}px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('出口'), X(R.x), Z(R.z + R.d / 2 - 0.7));
    };
    floor(ROOM, '#b98552', '#a56f42', '#8a3a3a', C.gold);
    floor(INN, '#c8a070', '#b48a5c', '#7a8fb8', '#f3e6c8');   // the inn: paler boards and a soft blue runner
    // 2F: a long carpet down the corridor; each guest room its own floor
    { const x0 = INN2.x - INN2.w / 2, z0 = INN2.z - INN2.d / 2; g.fillStyle = '#a8784a'; g.fillRect(X(x0), Z(z0), INN2.w * ppu, INN2.d * ppu); g.fillStyle = '#7a8fb8'; g.fillRect(X(x0 + 1), Z(INN2.z - 1.2), (INN2.w - 2) * ppu, 2.6 * ppu); g.fillStyle = '#f3e6c8'; for (let x = x0 + 2; x < x0 + INN2.w - 2; x += 1.6) g.fillRect(X(x), Z(INN2.z + 0.05), 0.6 * ppu, 0.12 * ppu); g.strokeStyle = '#4a2e1e'; g.lineWidth = 0.25 * ppu; g.strokeRect(X(x0), Z(z0), INN2.w * ppu, INN2.d * ppu); }
    floor(ROOMS2.small, '#c8a070', '#b48a5c', '#b88a6a', '#f3e6c8');
    floor(ROOMS2.std, '#b98552', '#a56f42', '#6a8a7a', '#f3e6c8');
    floor(ROOMS2.suite, '#8a5a3a', '#7a4a2e', '#3f4f7a', C.gold);
    for (const [k, R] of Object.entries(SHOPR)) floor(R, ...SHOP_INFO[k].floor);
    { const R = ROOMS2.suite; g.fillStyle = 'rgba(255,240,180,0.85)'; for (let k = 0; k < 30; k++) { const x = R.x - 4 + rnd() * 8, z = R.z - 3 + rnd() * 6; g.beginPath(); g.arc(X(x), Z(z), 0.08 * ppu, 0, 7); g.fill(); } }   // the suite's starry rug
  }
  drifts((x, y) => {
    const wx = (x / ppu) + H.bounds.x0, wz = (y / ppu) + H.bounds.z0;
    if (wx > TOWN.x1 + 6 || wx < REGION.mine[1] || roadDist(wx, wz) < 2.4 || laneDist(wx, wz) < 2.0 || plazaDist(wx, wz) < 0.6) return;
    if (rnd() < 0.72) { g.strokeStyle = P2.rgba(regionOf(wx) === 'plains' ? (rnd() < 0.5 ? '#b8a860' : '#c8b46a') : rnd() < 0.5 ? '#6c7c4a' : '#8d9a58', 0.75); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = [ '#f3e6c8', C.blossom, C.lilac, C.gold ][Math.floor(rnd() * 4)]; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.6, 0, 7); g.fill(); } }
  });
}, { ppu: 17 });   // a little coarser: the sheet now runs from the mine in the far west to the backstage in the east

// ---- 3. prints and pieces (all designed for this town) -------------------------------------------------------------
let rnd = P2.rng(101);
const between = (a, b) => a + rnd() * (b - a);
const R = (region) => ({ x0: region[0], y0: region[1], x1: region[2], y1: region[3] });

// a timber-frame wall: plaster, a stone plinth, dark beams and braces, lit arched windows, a door, flower boxes
const timberWall = (plaster, accent, { door = true } = {}) => (P) => {
  const { box } = P, W = box.w, Hh = box.h, x0 = box.x0, x1 = box.x1, y0 = box.y0, y1 = box.y1, t = Math.max(0.16, W * 0.035);
  const plinth = y0 + Hh * 0.13, mid = y0 + Hh * 0.56;
  P.gradient(P2.shade(plaster, 0.06), P2.shade(plaster, -0.08)); P.felt(0.35);
  P.marks('dab', { color: P2.shade(plaster, -0.12), alpha: 0.22, size: 0.09, density: 0.35 });
  P.layer((g) => g.fillRect(x0 - 0.1, y0 - 0.1, W + 0.2, plinth - y0 + 0.1), C.stone);
  P.marks('brick', { color: P2.shade(C.stone, -0.4), alpha: 0.5, size: 0.05, region: R([x0, y0, x1, plinth]) });
  const n = Math.max(2, Math.round(W / 1.5)), px = (i) => x0 + i * (W - t) / n;
  P.layer((g) => {
    g.fillRect(x0, plinth, W, t); g.fillRect(x0, mid, W, t); g.fillRect(x0, y1 - t, W, t);
    for (let i = 0; i <= n; i++) g.fillRect(px(i), plinth, t, Hh);
    for (let i = 0; i < n; i++) { if ((i + n) % 2) continue; const a = px(i) + t, b = px(i + 1); g.beginPath(); g.moveTo(a, mid + t); g.lineTo(a + t * 1.3, mid + t); g.lineTo(b, y1 - t - t * 1.2); g.lineTo(b, y1 - t); g.lineTo(b - t * 1.3, y1 - t); g.lineTo(a, mid + t + t * 1.2); g.closePath(); g.fill(); }
  }, C.timber, { depth: 0.9 });
  const doorAt = door ? Math.floor(n / 2) : -1;
  const win = (cx, wy0, ww, wh) => {
    P.layer((g) => { g.beginPath(); g.moveTo(cx - ww / 2 - 0.1, wy0 - 0.1); g.lineTo(cx + ww / 2 + 0.1, wy0 - 0.1); g.lineTo(cx + ww / 2 + 0.1, wy0 + wh - ww / 2); g.arc(cx, wy0 + wh - ww / 2, ww / 2 + 0.1, 0, Math.PI); g.closePath(); g.fill(); }, P2.shade(C.timber, -0.1), { depth: 0.6 });
    const pane = (g) => { g.beginPath(); g.moveTo(cx - ww / 2, wy0); g.lineTo(cx + ww / 2, wy0); g.lineTo(cx + ww / 2, wy0 + wh - ww / 2); g.arc(cx, wy0 + wh - ww / 2, ww / 2, 0, Math.PI); g.closePath(); g.fill(); };
    P.layer(pane, C.window, { shadow: 0.6, lip: 0.5 });
    P.glow(pane);
    P.draw((g) => { g.fillStyle = P2.shade(C.timber, -0.2); g.fillRect(cx - 0.035, wy0, 0.07, wh - 0.05); g.fillRect(cx - ww / 2, wy0 + wh * 0.45, ww, 0.07); });
  };
  for (let i = 0; i < n; i++) {
    const cx = (px(i) + t + px(i + 1)) / 2, pw = px(i + 1) - px(i) - t;
    if (i % 2 === 1 || n === 2) win(cx, mid + t + 0.3, Math.min(0.75, pw * 0.5), Math.min(1.3, (y1 - mid) * 0.55));
    if (i === doorAt) {
      const dw = Math.min(1.0, pw * 0.7), dh = (mid - plinth) * 0.95 + (plinth - y0) * 0.9;
      P.layer((g) => { g.beginPath(); g.moveTo(cx - dw / 2, y0); g.lineTo(cx + dw / 2, y0); g.lineTo(cx + dw / 2, y0 + dh - dw / 2); g.arc(cx, y0 + dh - dw / 2, dw / 2, 0, Math.PI); g.closePath(); g.fill(); }, P2.shade(accent, -0.25));
      P.marks('stripe', { color: P2.shade(accent, -0.5), alpha: 0.35, size: 0.04, angle: 0, region: R([cx - dw / 2, y0, cx + dw / 2, y0 + dh]) });
      P.draw((g) => { g.fillStyle = C.gold; g.beginPath(); g.arc(cx + dw * 0.28, y0 + dh * 0.45, 0.07, 0, 7); g.fill(); });
    } else if (i % 2 === 0) win(cx, plinth + t + 0.35, Math.min(0.6, pw * 0.45), Math.min(1.0, (mid - plinth) * 0.6));
    if (i % 2 === 1) {   // a flower box under the upper window
      const bw = Math.min(1.0, pw * 0.7), by = mid + t + 0.05;
      P.layer((g) => g.fillRect(cx - bw / 2, by, bw, 0.22), C.timber, { depth: 0.6 });
      P.layer((g) => { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx - bw / 2 + 0.1 + k * (bw - 0.2) / 4, by + 0.28, 0.12, 0, 7); g.fill(); } }, k2(accent), { depth: 0.5 });
    }
  }
  P.innerShade(P2.shade(plaster, -0.55), { alpha: 0.28, blurPx: 10 });
};
const k2 = (accent) => (accent === C.teal || accent === C.indigo ? C.blossom : C.gold);
const gablePaint = (plaster) => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2, t = 0.16;
  P.gradient(P2.shade(plaster, 0.02), P2.shade(plaster, -0.12)); P.felt(0.35);
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y0 - 0.1, box.w + 0.2, box.h * 0.1 + 0.1), C.stone);
  P.layer((g) => { g.fillRect(box.x0, box.h * 0.45, box.w, t); g.fillRect(box.x0, box.h * 0.62, box.w, t); g.fillRect(cx - t / 2, box.y0, t, box.h); g.fillRect(box.x0 + 0.05, box.y0, t, box.h); g.fillRect(box.x1 - t - 0.05, box.y0, t, box.h); }, C.timber, { depth: 0.8 });
  const pane = (g) => { g.beginPath(); g.arc(cx, box.h * 0.76, 0.32, 0, 7); g.fill(); };
  P.layer((g) => { g.beginPath(); g.arc(cx, box.h * 0.76, 0.42, 0, 7); g.fill(); }, C.timber, { depth: 0.6 });
  P.layer(pane, C.window, { shadow: 0.5 }); P.glow(pane);
  P.innerShade(P2.shade(plaster, -0.6), { alpha: 0.32, blurPx: 10 });
};
const roofPaint = (col) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.14)); P.felt(0.3);
  P.marks('scale', { color: P2.shade(col, -0.18), alpha: 0.85, size: 0.07, light: P2.rgba(P2.mix(col, '#fff3d8', 0.6), 0.55) });
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y1 - 0.3, box.w + 0.2, 0.4), P2.shade(col, -0.3), { depth: 0.7 });
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y0 - 0.1, box.w + 0.2, 0.32), P2.mix(col, C.gold, 0.35), { depth: 0.7 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.3, blurPx: 10 });
};
const stoneWall = (win) => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(C.stone, 0.12), P2.shade(C.stone, -0.12)); P.felt(0.35);
  P.marks('brick', { color: P2.shade(C.stone, -0.42), alpha: 0.5, size: 0.05 * Math.max(1, box.h / box.w / 3) });
  P.layer((g) => { g.fillRect(box.x0 - 0.1, box.y1 - 0.45, box.w + 0.2, 0.3); g.fillRect(box.x0 - 0.1, box.y0 - 0.1, box.w + 0.2, 0.5); }, P2.shade(C.stone, -0.18), { depth: 0.7 });
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y1 - 0.62, box.w + 0.2, 0.14), C.gold, { depth: 0.5 });
  if (win) for (const wy of [box.h * 0.32, box.h * 0.66]) {
    const pane = (g) => { g.beginPath(); g.moveTo(cx - 0.25, wy); g.lineTo(cx + 0.25, wy); g.lineTo(cx + 0.25, wy + 0.75); g.arc(cx, wy + 0.75, 0.25, 0, Math.PI); g.closePath(); g.fill(); };
    P.layer((g) => { g.beginPath(); g.moveTo(cx - 0.36, wy - 0.1); g.lineTo(cx + 0.36, wy - 0.1); g.lineTo(cx + 0.36, wy + 0.75); g.arc(cx, wy + 0.75, 0.36, 0, Math.PI); g.closePath(); g.fill(); }, P2.shade(C.stone, -0.35), { depth: 0.6 });
    P.layer(pane, C.window, { shadow: 0.5 }); P.glow(pane);
  }
  P.innerShade(P2.shade(C.stone, -0.6), { alpha: 0.3, blurPx: 8 });
};
const crystalPaint = (col) => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.mix(col, '#ffffff', 0.35), P2.shade(col, -0.15)); P.felt(0.25);
  P.layer((g) => { g.beginPath(); g.moveTo(cx, box.y0); g.lineTo(box.x1 + 0.1, box.y0 + box.h * 0.5); g.lineTo(cx, box.y1 + 0.1); g.closePath(); g.fill(); }, P2.shade(col, -0.2), { lip: 0.6 });
  P.layer((g) => { g.beginPath(); g.moveTo(cx - box.w * 0.18, box.y0 + box.h * 0.25); g.lineTo(cx - box.w * 0.05, box.y0 + box.h * 0.25); g.lineTo(cx - box.w * 0.05, box.y0 + box.h * 0.8); g.closePath(); g.fill(); }, P2.mix(col, '#ffffff', 0.7), { shadow: 0.4 });
  P.glow((g) => { g.globalAlpha = 0.35; g.fillRect(box.x0, box.y0, box.w, box.h); });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.3, blurPx: 8 });
};
const crystalPts = (w, h) => [[-w * 0.3, 0], [w * 0.3, 0], [w * 0.5, h * 0.55], [0, h], [-w * 0.5, h * 0.55]];

// trees: slotted crosses, crown printed as a layered collage of big countable leaves
const treePaint = (leaf, accent, cy, rx, ry) => (P) => {
  const { box, r } = P;
  P.fill('#6a4630');
  P.marks('hatch', { color: '#4a2e1e', alpha: 0.5, size: 0.04, angle: 1.4 });
  P.layer((g) => { g.beginPath(); g.ellipse(0, cy, rx * 1.1, ry * 1.1, 0, 0, 7); g.fill(); }, P2.shade(leaf, -0.18), { rim: 0.5 });
  const leaves = (n, col, s, bias) => P.layer((g) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.8, x = Math.cos(a) * rx * d + bias * rx * 0.2, y = cy + Math.sin(a) * ry * d + bias * ry * 0.2, L = box.w / 7 * s; g.beginPath(); g.ellipse(x, y, L * 0.5, L * 0.3, a + r(), 0, 7); g.fill(); } }, col, { depth: 0.7 });
  leaves(16, leaf, 1, 0); leaves(10, P2.mix(leaf, '#f3e6c8', 0.28), 0.9, -1);
  P.layer((g) => { for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.75; g.beginPath(); g.arc(Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, box.w * 0.045, 0, 7); g.fill(); } }, accent, { depth: 0.6 });
  P.innerShade('#2a1e14', { alpha: 0.32, blurPx: 10 });
};
const TREES = [[C.leafA, C.blossom], [C.leafB, C.gold], [C.leafC, '#c8513f'], ['#b58fb8', '#f3e6c8'], ['#8a9a5a', C.lilac]];
const tree = (scale = 1) => {
  const h = between(7, 9) * scale, w = h * between(0.72, 0.82), cy = h * 0.62, rx = w / 2, ry = h * 0.38;
  const [leaf, acc] = TREES[Math.floor(rnd() * TREES.length)];
  return [P2.roughen(P2.shape.radial(rnd, { cy, rx, ry, lobes: 7 + Math.floor(rnd() * 3), depth: 0.13, stalk: { w: w * 0.15, base: 0 } }), rnd), treePaint(leaf, acc, cy, rx, ry)];
};
const pine = () => {
  const h = between(8, 10.5), w = h * 0.5, n = 4, pts = [[w * 0.08, 0]];
  for (let i = 0; i < n; i++) { const y0 = h * (0.15 + i * 0.2), ww = w * (1 - i * 0.2) / 2; pts.push([ww * 0.45, y0], [ww, y0], [ww * 0.4, y0 + h * 0.22]); }
  pts.push([0, h]);
  const right = pts.slice(); const left = right.slice().reverse().map(([x, y]) => [-x, y]);
  const outline = [...right, ...left.slice(1)];
  return [outline, (P) => { const { box } = P; P.fill('#5e3c28'); P.layer((g) => { for (let i = 0; i < n; i++) { const y0 = h * (0.15 + i * 0.2), ww = w * (1 - i * 0.2) / 2; g.beginPath(); g.moveTo(-ww, y0); g.lineTo(ww, y0); g.lineTo(0, Math.min(h, y0 + h * 0.42)); g.closePath(); g.fill(); } }, '#4f6e4a', { rim: 0.6 });
    P.marks('scallop', { color: '#3c5a3a', alpha: 0.6, size: 0.12, region: R([box.x0, h * 0.15, box.x1, box.y1]) });
    P.layer((g) => { for (let i = 0; i < 7; i++) { g.beginPath(); g.arc((rnd() - 0.5) * w * 0.5, h * (0.25 + rnd() * 0.55), w * 0.05, 0, 7); g.fill(); } }, C.gold, { depth: 0.5 });
    P.innerShade('#1e2a1a', { alpha: 0.35, blurPx: 10 }); }];
};
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const bushPaint = (col, dots) => (P) => {
  const { box, r } = P;
  P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.15)); P.felt(0.3);
  P.layer((g) => { for (let i = 0; i < 14; i++) { const x = box.x0 + r() * box.w, y = box.y0 + r() * box.h * 0.9, L = box.w / 6; g.beginPath(); g.ellipse(x, y, L * 0.5, L * 0.3, r() * 3, 0, 7); g.fill(); } }, P2.mix(col, '#f3e6c8', 0.25), { depth: 0.6 });
  if (dots) P.layer((g) => { for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(box.x0 + box.w * (0.15 + r() * 0.7), box.y0 + box.h * (0.3 + r() * 0.55), box.w * 0.045, 0, 7); g.fill(); } }, dots, { depth: 0.5 });
  P.innerShade('#1e2a14', { alpha: 0.32, blurPx: 8 });
};
function bushStack(x, z, { scale = 1, yaw = 0 } = {}) {
  const w = between(4.5, 6.5), col = [C.leafA, C.leafB, '#7a8f5a'][Math.floor(rnd() * 3)];
  const node = layeredCard([
    { pts: P2.roughen(mound(w, w * 0.45, 6, 0.2), rnd), paint: bushPaint(P2.shade(col, -0.1), null) },
    { pts: P2.roughen(mound(w * 0.72, w * 0.3, 5, 0.14), rnd), paint: bushPaint(P2.mix(col, '#e8dcb0', 0.3), [C.blossom, C.gold, C.lilac][Math.floor(rnd() * 3)]), z: 0.4 },
  ], H.cardOpts(x, z, scale, null, RES));
  return popup(null, null, { node, height: w * 0.45, x, z, yaw, scale, sway: 0.5 });
}
const stonePaint = (P) => { P.gradient(P2.shade(C.stone, 0.12), P2.shade(C.stone, -0.18), 0.4); P.layer((g) => { const { box } = P; g.beginPath(); g.moveTo(box.x0 + box.w * 0.55, box.y0); g.lineTo(box.x1, box.y0); g.lineTo(box.x1, box.y1); g.lineTo(box.x0 + box.w * 0.4, box.y1); g.closePath(); g.fill(); }, P2.shade(C.stone, -0.18), { lip: 0.5 }); P.marks('dot', { color: P2.shade(C.stone, 0.4), alpha: 0.5, size: 0.04, density: 0.5 }); P.innerShade(P2.shade(C.stone, -0.6), { alpha: 0.35, blurPx: 8 }); };
const woodPaint = (wood, { planks = 3, vertical = false } = {}) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(wood, 0.1), P2.shade(wood, -0.12)); P.felt(0.3);
  P.layer((g) => { for (let i = 0; i < planks; i++) { if (vertical) g.fillRect(box.x0 + (i + 0.06) * box.w / planks, box.y0, box.w / planks * 0.88, box.h); else g.fillRect(box.x0, box.y0 + (i + 0.06) * box.h / planks, box.w, box.h / planks * 0.88); } }, P2.shade(wood, 0.06), { depth: 0.5 });
  P.marks('hatch', { color: P2.shade(wood, -0.4), alpha: 0.3, size: 0.04, angle: vertical ? 1.5 : 0.05 });
  P.innerShade(P2.shade(wood, -0.6), { alpha: 0.35, blurPx: 8 });
};

const K = {
  tree, pine,
  rock: () => { const w = between(2.8, 4); return [P2.roughen(mound(w, w * 0.55, 4, 0.1), rnd), stonePaint]; },
  flowers: () => [P2.roughen(mound(5, 1.8, 11, 0.25), rnd), bushPaint('#6f8f5a', [C.blossom, C.lilac, '#f3e6c8', C.gold][Math.floor(rnd() * 4)])],
  tuft: () => [P2.shape.mound(rnd, { w: 3, h: 2.2, lobes: 7, depth: 0.42 }), bushPaint('#8f9c5c', null)],
  crystals: () => {
    const col = rnd() < 0.6 ? C.crystal : C.lilac;
    const pts = P2.fromDrawing((g) => { D.poly(g, [[-0.25, 0], [0.25, 0], [0.32, 1.6], [0, 2.3], [-0.32, 1.6]]); D.poly(g, [[-0.2, 0], [-0.75, 0], [-1.0, 1.0], [-0.75, 1.4], [-0.45, 1.0]]); D.poly(g, [[0.2, 0], [0.7, 0], [0.95, 0.75], [0.7, 1.05], [0.4, 0.7]]); }, { w: 2.2, h: 2.4, name: 'crystals' });
    return [pts.map(([x, y]) => [x * 1.3, y * 1.3]), crystalPaint(col)];
  },
  crate: () => [P2.shape.rect(1.6, 1.4), (P) => { woodPaint('#a8703f', { planks: 3 })(P); const { box } = P; P.layer((g) => { g.fillRect(box.x0, box.y0, box.w, 0.18); g.fillRect(box.x0, box.y1 - 0.18, box.w, 0.18); g.save(); g.translate(0, box.h / 2); g.rotate(Math.atan2(box.h, box.w)); g.fillRect(-box.w * 0.62, -0.09, box.w * 1.24, 0.18); g.restore(); }, '#6e4428', { depth: 0.6 }); }],
  barrel: () => [P2.shape.roundedRect(1.3, 1.7, 0.35), (P) => { woodPaint('#93552f', { planks: 4, vertical: true })(P); const { box } = P; P.layer((g) => { for (const y of [0.3, 1.3]) g.fillRect(box.x0, y, box.w, 0.14); }, '#4a3a34', { depth: 0.5 }); }],
  sacks: () => [P2.fromDrawing((g) => { D.ell(g, -0.45, 0.55, 0.55, 0.6); D.ell(g, 0.45, 0.5, 0.5, 0.52); D.ell(g, 0, 1.1, 0.42, 0.45); }, { w: 2.4, h: 1.9, name: 'sacks' }).map(([x, y]) => [x, y]), (P) => { P.gradient('#e4cf9e', '#b99a64'); P.felt(0.4); P.marks('hatch', { color: '#8a6a3c', alpha: 0.35, size: 0.05, angle: 0.6 }); P.layer((g) => { const { box } = P; g.fillRect(box.x0, box.y0 + box.h * 0.62, box.w, 0.12); }, '#a0522d', { depth: 0.5 }); P.innerShade('#4a3018', { alpha: 0.35, blurPx: 8 }); }],
  slime: () => {
    const col = [C.crystal, C.blossom, '#9fd07a'][Math.floor(rnd() * 3)], w = 1.4;
    const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, x = Math.cos(a) * w / 2, y = Math.sin(a) * w * 0.55 * (1 + 0.45 * Math.max(0, Math.cos((a - Math.PI / 2) * 1.6)) ** 6); pts.push([x, y]); }
    pts[0][1] = 0; pts[40][1] = 0;
    return [pts, (P) => { const { box } = P; P.gradient(P2.mix(col, '#ffffff', 0.25), P2.shade(col, -0.2)); P.felt(0.25);
      P.layer((g) => { g.beginPath(); g.ellipse(-box.w * 0.2, box.h * 0.62, box.w * 0.12, box.h * 0.08, -0.5, 0, 7); g.fill(); }, P2.mix(col, '#ffffff', 0.7), { shadow: 0.3 });
      P.draw((g) => { g.fillStyle = C.ink; for (const ex of [-0.17, 0.17]) { g.beginPath(); g.ellipse(ex, box.h * 0.4, 0.07, 0.1, 0, 0, 7); g.fill(); } g.fillStyle = P2.rgba('#e2708a', 0.6); for (const ex of [-0.3, 0.3]) { g.beginPath(); g.ellipse(ex, box.h * 0.3, 0.09, 0.05, 0, 0, 7); g.fill(); } });
      P.innerShade(P2.shade(col, -0.6), { alpha: 0.3, blurPx: 6 }); }];
  },
  lantern: () => [[[-0.32, 0], [0.32, 0], [0.32, 0.18], [0.09, 0.18], [0.09, 2.5], [0.3, 2.5], [0.3, 3.1], [0.38, 3.1], [0, 3.45], [-0.38, 3.1], [-0.3, 3.1], [-0.3, 2.5], [-0.09, 2.5], [-0.09, 0.18], [-0.32, 0.18]],
    (P) => { P.fill('#3e3040'); P.marks('hatch', { color: '#5a4a5e', alpha: 0.4, size: 0.04, angle: 1.5 }); const pane = (g) => g.fillRect(-0.2, 2.6, 0.4, 0.42); P.layer(pane, C.window, { shadow: 0.4 }); P.glow(pane); P.layer((g) => { g.beginPath(); g.moveTo(-0.38, 3.1); g.lineTo(0.38, 3.1); g.lineTo(0, 3.45); g.closePath(); g.fill(); }, C.gold, { depth: 0.5 }); P.innerShade('#140c18', { alpha: 0.35, blurPx: 4 }); }],
  banner: () => { const col = rnd() < 0.5 ? C.plum : C.indigo; return [[[-0.12, 0], [0.12, 0], [0.12, 2.3], [0.6, 1.95], [1.15, 2.3], [1.15, 3.9], [0.12, 3.9], [0.12, 4.15], [0, 4.4], [-0.12, 4.15]],
    (P) => { P.fill('#5a3a2a'); P.layer((g) => { g.beginPath(); g.moveTo(0.12, 2.3); g.lineTo(0.6, 1.95); g.lineTo(1.15, 2.3); g.lineTo(1.15, 3.9); g.lineTo(0.12, 3.9); g.closePath(); g.fill(); }, col, { rim: 0.5 });
      P.layer((g) => { g.beginPath(); g.arc(0.64, 3.1, 0.3, 0, 7); g.fill(); g.fillRect(0.14, 3.65, 1.0, 0.1); }, C.gold, { depth: 0.6 });
      P.draw((g) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = i % 2 ? 0.08 : 0.2; (i ? g.lineTo : g.moveTo).call(g, 0.64 + Math.cos(a) * rr, 3.1 + Math.sin(a) * rr); } g.closePath(); g.fill(); });
      P.layer((g) => { g.beginPath(); g.arc(0, 4.2, 0.13, 0, 7); g.fill(); }, C.gold, { depth: 0.4 }); P.innerShade('#1e1020', { alpha: 0.3, blurPx: 6 }); }]; },
  board: () => [[[-1.3, 0], [-1.05, 0], [-1.05, 0.9], [1.05, 0.9], [1.05, 0], [1.3, 0], [1.3, 2.7], [1.55, 2.7], [0, 3.4], [-1.55, 2.7], [-1.3, 2.7]],
    (P) => { const { box, r } = P; woodPaint('#8a5a34', { planks: 4 })(P);
      P.layer((g) => { g.beginPath(); g.moveTo(-1.55, 2.7); g.lineTo(1.55, 2.7); g.lineTo(0, 3.4); g.closePath(); g.fill(); }, C.teal, { rim: 0.4 });
      P.layer((g) => g.fillRect(-1.1, 1.0, 2.2, 1.6), '#6e4428', { depth: 0.6 });
      const notes = [[-0.95, 1.6, 0.6, 0.8], [-0.25, 1.75, 0.55, 0.7], [0.4, 1.15, 0.6, 0.85], [-0.8, 1.1, 0.5, 0.4], [0.35, 2.05, 0.55, 0.45]];
      P.layer((g) => { for (const [x, y, w, h] of notes) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((r() - 0.5) * 0.2); g.fillRect(-w / 2, -h / 2, w, h); g.restore(); } }, '#f3e6c8', { depth: 0.5 });
      P.draw((g) => { g.fillStyle = P2.rgba(C.ink, 0.55); for (const [x, y, w, h] of notes) for (let k = 0; k < 3; k++) g.fillRect(x + 0.08, y + h - 0.18 - k * 0.14, w * (0.6 - k * 0.12), 0.04); g.fillStyle = '#c8513f'; for (const [x, y, w, h] of notes) { g.beginPath(); g.arc(x + w / 2, y + h - 0.06, 0.05, 0, 7); g.fill(); } });
      void box; P.innerShade('#2a1608', { alpha: 0.3, blurPx: 6 }); }],
};
// the far castle: a backdrop flat on the far edge, its towers cut by the top of the frame
const castle = () => [P2.fromDrawing((g) => {
  D.rect(g, -9, 0, 18, 6); D.rect(g, -4, 0, 8, 10);
  for (const [x, w, h] of [[-9.5, 2.6, 9], [6.9, 2.6, 9.5], [-5, 2.2, 13], [2.8, 2.2, 12.5], [-1.2, 2.4, 16]]) { D.rect(g, x, 0, w, h); D.poly(g, [[x - 0.4, h], [x + w + 0.4, h], [x + w / 2, h + w * 1.6]]); }
  for (let x = -9; x < 9; x += 1.2) D.rect(g, x, 5.8, 0.6, 0.7);
}, { w: 21, h: 21, name: 'castle', res: 30 }), (P) => {
  const { box } = P;
  P.gradient('#d8cfc0', '#a99c8c'); P.felt(0.35);
  P.marks('brick', { color: '#7a6e62', alpha: 0.4, size: 0.02 });
  P.layer((g) => { for (const [x, w, h] of [[-9.5, 2.6, 9], [6.9, 2.6, 9.5], [-5, 2.2, 13], [2.8, 2.2, 12.5], [-1.2, 2.4, 16]]) { g.beginPath(); g.moveTo(x - 0.4, h); g.lineTo(x + w + 0.4, h); g.lineTo(x + w / 2, h + w * 1.6); g.closePath(); g.fill(); } }, C.indigo, { rim: 0.5 });
  P.marks('scale', { color: P2.shade(C.indigo, -0.2), alpha: 0.6, size: 0.02, region: R([box.x0, 9, box.x1, box.y1]) });
  const panes = (g) => { for (const [x, y] of [[-8.6, 6.5], [7.8, 7], [-4.3, 9.5], [3.5, 9], [-0.4, 12.5], [-2.5, 3], [1.5, 3], [-6.5, 3], [5, 3]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.5, y); g.lineTo(x + 0.5, y + 0.8); g.arc(x + 0.25, y + 0.8, 0.25, 0, Math.PI); g.closePath(); g.fill(); } };
  P.layer(panes, C.window, { shadow: 0.4 }); P.glow(panes);
  P.layer((g) => { g.beginPath(); g.moveTo(-1.2, 0); g.lineTo(1.2, 0); g.lineTo(1.2, 2.2); g.arc(0, 2.2, 1.2, 0, Math.PI); g.closePath(); g.fill(); }, '#4a3a3a', { depth: 0.8 });
  P.innerShade('#3a2a3a', { alpha: 0.3, blurPx: 10 });
}];
const hillSail = (k, w) => [P2.roughen(P2.shape.hill(rnd, { w, h: 6 - k * 1.2, bumps: 2 }), rnd), (P) => {
  const col = P2.shade('#8fa07c', -0.18 + k * 0.12); P.gradient(P2.shade(col, 0.06), P2.shade(col, -0.1)); P.felt(0.35);
  P.marks('scallop', { color: P2.shade(col, -0.2), alpha: 0.4, size: 0.05 });
  P.layer((g) => { const { box, r } = P; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(box.x0 + r() * box.w, box.y0 + box.h * (0.2 + r() * 0.5), box.h * 0.12, 0, 7); g.fill(); } }, P2.mix(col, '#f3e6c8', 0.3), { depth: 0.6 });
  P.innerShade('#2a3a22', { alpha: 0.3, blurPx: 10 });
}];

// ---- 4. keep-out, groups, life registry --------------------------------------------------------------------------
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => roadDist(x, z) > 2.4 + m && laneDist(x, z) > 2.0 + m && plazaDist(x, z) > 0.8 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const LIFE = { flowers: [], creatures: [] };
// things she can use with E (game-ui.js): shops, doors, the receptionist, the quest board, dust, herbs, clues
const INTER = [];
const LATER = [];                  // fill cells built after the game starts (section 5's ring)
const MANUAL = new Set();          // pieces that rise only when the game says so (dust for the cleaning quest)
const FOES = [];                   // [handle, kind]: slimes and wind spirits
const GATHER = { dust: [], herbs: [] };

// the guild's sign by its door: a board on a post, the crossed swords in a laurel and the name
const guildSign = () => [[[-0.14, 0], [0.14, 0], [0.14, 2.1], [1.7, 2.1], [1.7, 4.0], [0.3, 4.0], [0, 4.35], [-0.3, 4.0], [-1.7, 4.0], [-1.7, 2.1], [-0.14, 2.1]], (P) => {
  woodPaint('#7a5236', { planks: 1, vertical: true })(P);
  P.layer((g) => g.fillRect(-1.55, 2.25, 3.1, 1.6), '#3f5a6a', { rim: 0.5 });
  P.layer((g) => { g.save(); g.translate(-0.95, 3.05); for (const s of [1, -1]) { g.save(); g.rotate(s * 0.75); g.fillRect(-0.05, -0.5, 0.1, 1.0); g.fillRect(-0.18, -0.28, 0.36, 0.07); g.restore(); } g.restore(); }, C.gold, { depth: 0.5 });
  P.draw((g) => { g.save(); g.translate(0.35, 2.85); g.scale(0.01, -0.01); g.fillStyle = '#f6e7b8'; g.font = 'bold 46px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('冒險者'), 0, -18, 190); g.fillText(t('公　會'), 0, 36); g.restore(); });
  P.innerShade('#1e1410', { alpha: 0.3, blurPx: 6 });
}];

// the inn's sign: a hanging board with a sleeping sheep and a moon
const innSign = () => [[[-0.14, 0], [0.14, 0], [0.14, 2.1], [1.6, 2.1], [1.6, 3.8], [-1.6, 3.8], [-1.6, 2.1], [-0.14, 2.1]], (P) => {
  woodPaint('#7a5236', { planks: 1, vertical: true })(P);
  P.layer((g) => g.fillRect(-1.45, 2.25, 2.9, 1.4), '#7a8fb8', { rim: 0.5 });
  P.layer((g) => { g.beginPath(); g.ellipse(-0.85, 2.85, 0.42, 0.26, 0, 0, 7); g.fill(); }, '#f6efe2', { depth: 0.4 });
  P.layer((g) => { g.beginPath(); g.arc(-1.1, 3.35, 0.16, 0, 7); g.fill(); }, C.gold, { depth: 0.3 });
  P.draw((g) => { g.save(); g.translate(0.35, 2.95); g.scale(0.01, -0.01); g.fillStyle = '#fff6e0'; g.font = 'bold 44px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('旅館'), 0, -16); g.font = 'bold 30px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t('綿羊亭'), 0, 30); g.restore(); });
  P.innerShade('#1e1410', { alpha: 0.3, blurPx: 6 });
}];

// ---- the guild hall inside: a pop-up room (back wall, side walls, counter, receptionist, quest board, tables) -------
// (all of these are fetched at once: the shopkeepers are the developer's portraits, the bosses and the beetle king's
// brood the user's monster sheets, cut out: front views, their back views behind)
window.__boot?.stage('images');
const BOSS_KEYS = ['bear_calm', 'bear_calm_back', 'bear_rage', 'bear_rage_back', 'spider', 'spider_back', 'king', 'baby', 'baby_back'];
const [receptionistImg, rosannaImg, spiritImg, spiritBackImg, SHOPIMG, BIMG] = await Promise.all([
  loadImg('./assets/receptionist.png'), loadImg('./assets/rosanna.png'), loadImg('./assets/spirit_front.png'), loadImg('./assets/spirit_back.png'),
  Promise.all(Object.entries(SHOP_INFO).map(async ([k, I]) => [k, await loadImg(`./assets/${I.img}.png`)])).then(Object.fromEntries),
  Promise.all(BOSS_KEYS.filter(k => DORMANT_WEST || k.startsWith('bear_')).map(async (k) => [k, await loadImg(`./assets/${k}.png`)])).then(Object.fromEntries),
]);
window.__boot?.stage('build');
const BOSSES = [];
const backWallPaint = (P) => {
  const { box } = P, W = box.w, x0 = box.x0;
  P.gradient(P2.shade(C.plasterB, 0.04), P2.shade(C.plasterB, -0.1)); P.felt(0.35);
  P.layer((g) => g.fillRect(x0 - 0.1, -0.1, W + 0.2, 2.3), '#7a5236', { depth: 0.8 });               // wainscot
  P.marks('stripe', { color: '#5e3c28', alpha: 0.45, size: 0.06, angle: 0, region: R([x0, 0, box.x1, 2.2]) });
  P.layer((g) => { g.fillRect(x0, 2.2, W, 0.22); g.fillRect(x0, box.y1 - 0.4, W, 0.4); for (let i = 0; i <= 6; i++) g.fillRect(x0 + i * (W - 0.4) / 6, 2.2, 0.4, box.h); }, C.timber, { depth: 0.9 });
  const win = (cx) => { const pane = (g) => { g.beginPath(); g.moveTo(cx - 0.9, 3.4); g.lineTo(cx + 0.9, 3.4); g.lineTo(cx + 0.9, 5.4); g.arc(cx, 5.4, 0.9, 0, Math.PI); g.closePath(); g.fill(); }; P.layer((g) => { g.beginPath(); g.moveTo(cx - 1.05, 3.25); g.lineTo(cx + 1.05, 3.25); g.lineTo(cx + 1.05, 5.4); g.arc(cx, 5.4, 1.05, 0, Math.PI); g.closePath(); g.fill(); }, C.timber, { depth: 0.6 }); P.layer(pane, '#ffd98a', { shadow: 0.4 }); P.glow(pane); P.draw((g) => { g.fillStyle = C.timber; g.fillRect(cx - 0.05, 3.4, 0.1, 2.9); g.fillRect(cx - 0.9, 4.5, 1.8, 0.1); }); };
  win(x0 + W * 0.2); win(x0 + W * 0.8);
  // the guild banner: the crossed swords in a laurel, as on the receptionist's clipboard
  P.layer((g) => { g.beginPath(); g.moveTo(-1.6, box.y1 - 0.4); g.lineTo(1.6, box.y1 - 0.4); g.lineTo(1.6, 2.8); g.lineTo(0, 2.3); g.lineTo(-1.6, 2.8); g.closePath(); g.fill(); }, '#3f4f7a', { rim: 0.6 });
  P.layer((g) => { g.fillRect(-1.6, box.y1 - 0.9, 3.2, 0.14); g.fillRect(-1.6, 3.05, 3.2, 0.1); }, C.gold, { depth: 0.4 });
  P.layer((g) => { g.save(); g.translate(0, 4.6); for (const s of [1, -1]) { g.save(); g.rotate(s * 0.7); g.fillRect(-0.07, -1.0, 0.14, 2.0); g.fillRect(-0.3, -0.55, 0.6, 0.1); g.restore(); } for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const a = Math.PI * (0.65 + k * 0.12); g.beginPath(); g.ellipse(s * Math.cos(a) * -1.05, Math.sin(a) * -1.05 + 0.1, 0.18, 0.09, s * a, 0, 7); g.fill(); } g.restore(); }, '#e8cf8a', { depth: 0.5 });
  // shelves with books and jars at both ends
  for (const sx of [x0 + 1.6, box.x1 - 4.6]) {
    P.layer((g) => { g.fillRect(sx, 2.6, 3, 0.12); g.fillRect(sx, 3.7, 3, 0.12); }, '#5e3c28', { depth: 0.5 });
    P.layer((g) => { for (let i = 0; i < 8; i++) g.fillRect(sx + 0.1 + i * 0.34, 2.72, 0.24, 0.6 + (i % 3) * 0.12); }, [C.red, C.teal, C.indigo, C.plum][Math.floor(P.r() * 4)], { depth: 0.4 });
    P.layer((g) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(sx + 0.4 + i * 0.7, 4.05, 0.22, 0.28, 0, 0, 7); g.fill(); } }, C.crystal, { depth: 0.4 });
  }
  P.innerShade('#2a1a10', { alpha: 0.32, blurPx: 12 });
};
const sideWallPaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.plasterB, 0), P2.shade(C.plasterB, -0.14)); P.felt(0.35);
  P.layer((g) => g.fillRect(box.x0 - 0.1, -0.1, box.w + 0.2, 1.9), '#7a5236', { depth: 0.7 });
  P.layer((g) => { g.fillRect(box.x0, 1.8, box.w, 0.2); g.fillRect(box.x0, box.y1 - 0.35, box.w, 0.35); for (let i = 0; i <= 4; i++) g.fillRect(box.x0 + i * (box.w - 0.35) / 4, 1.8, 0.35, box.h); }, C.timber, { depth: 0.8 });
  const pane = (g) => g.fillRect(-0.8, 2.6, 1.6, 1.4); P.layer((g) => g.fillRect(-0.95, 2.45, 1.9, 1.7), C.timber, { depth: 0.6 }); P.layer(pane, '#ffd98a', { shadow: 0.4 }); P.glow(pane);
  P.innerShade('#2a1a10', { alpha: 0.32, blurPx: 10 });
};
const counterPaint = (P) => {
  const { box } = P;
  P.gradient('#8a5a34', '#6a4026'); P.felt(0.3);
  P.layer((g) => { const n = Math.max(1, Math.round(box.w / 1.4)); for (let i = 0; i < n; i++) g.fillRect(box.x0 + i * box.w / n + 0.12, 0.2, box.w / n - 0.24, box.h - 0.5); }, '#9a6a40', { depth: 0.6 });
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y1 - 0.28, box.w + 0.2, 0.28), '#5a3420', { depth: 0.5 });
  if (box.w > 4) P.layer((g) => { g.save(); g.translate((box.x0 + box.x1) / 2, box.h * 0.52); for (const s of [1, -1]) { g.save(); g.rotate(s * 0.7); g.fillRect(-0.05, -0.45, 0.1, 0.9); g.restore(); } g.restore(); }, C.gold, { depth: 0.4 });
  P.innerShade('#1e1008', { alpha: 0.35, blurPx: 8 });
};
const counterTop = (P) => {
  const { box } = P;
  P.gradient('#b07a48', '#8a5a34'); P.felt(0.3);
  P.layer((g) => { g.save(); g.translate(box.x0 + box.w * 0.3, (box.y0 + box.y1) / 2); g.rotate(0.15); g.fillRect(-0.4, -0.5, 0.8, 1.0); g.rotate(-0.3); g.fillRect(-0.1, -0.45, 0.8, 1.0); g.restore(); }, '#f3e6c8', { depth: 0.4 });
  P.layer((g) => { g.beginPath(); g.arc(box.x0 + box.w * 0.72, (box.y0 + box.y1) / 2, 0.32, 0, 7); g.fill(); }, C.gold, { depth: 0.5 });
  P.innerShade('#3a2010', { alpha: 0.3, blurPx: 6 });
};
const tableTop = (P) => { const { box, r } = P; P.gradient('#b07a48', '#8a5a34'); P.felt(0.3); P.layer((g) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(box.x0 + box.w * (0.25 + r() * 0.5), box.y0 + box.h * (0.25 + r() * 0.5), 0.2, 0, 7); g.fill(); } }, '#d9c08a', { depth: 0.5 }); P.innerShade('#3a2010', { alpha: 0.3, blurPx: 6 }); };
const dustPaint = (P) => { P.gradient('#b8ada0', '#8f857a'); P.felt(0.6); P.marks('dot', { color: '#6a6058', alpha: 0.6, size: 0.06, density: 1.2 }); P.marks('dab', { color: '#d8d0c4', alpha: 0.5, size: 0.1, density: 0.5 }); P.innerShade('#3a3028', { alpha: 0.3, blurPx: 6 }); };

// the ledger desk card: an open account book and the purple magic calculator, standing on the table top
const WORLD_REF = { desk: null, dummy: null };
// 訓練木樁：木柱上綁一個草編靶（主線魔法教學用）
const dummyCard = () => [P2.fromDrawing((g) => { D.rect(g, -0.16, 0, 0.32, 2.1, 0.04); g.beginPath(); g.arc(0, 2.75, 0.95, 0, 7); g.fill(); D.rect(g, -1.05, 1.55, 2.1, 0.26, 0.06); }, { w: 2.4, h: 3.8, name: 'dummy' }), (P) => {
  woodPaint('#7a5236', { planks: 1, vertical: true })(P);
  P.layer((g) => g.fillRect(-1.05, 1.55, 2.1, 0.26), '#8a5a34', { rim: 0.4 });
  P.layer((g) => { g.beginPath(); g.arc(0, 2.75, 0.95, 0, 7); g.fill(); }, '#d9b56a', { rim: 0.5 });
  P.layer((g) => { g.beginPath(); g.arc(0, 2.75, 0.62, 0, 7); g.fill(); }, '#f3e7c4', { depth: 0.4 });
  P.layer((g) => { g.beginPath(); g.arc(0, 2.75, 0.3, 0, 7); g.fill(); }, '#b4523c', { depth: 0.4 });
  P.draw((g) => { g.strokeStyle = 'rgba(90,60,20,.45)'; g.lineWidth = 0.035; for (let k = 0; k < 10; k++) { const a = k * 0.63; g.beginPath(); g.moveTo(Math.cos(a) * 0.66, 2.75 + Math.sin(a) * 0.66); g.lineTo(Math.cos(a) * 0.92, 2.75 + Math.sin(a) * 0.92); g.stroke(); } });
  P.innerShade('#2a1a10', { alpha: 0.28, blurPx: 6 });
}];
const deskCard = () => [P2.fromDrawing((g) => { D.rect(g, -1.3, 0, 1.6, 1.15, 0.05); D.rect(g, 0.35, 0, 0.95, 1.4, 0.12); }, { w: 2.8, h: 1.5, name: 'desk' }), (P) => {
  P.fill('#fffdf4'); P.felt(0.2);
  P.layer((g) => { g.fillRect(-1.3, 0, 1.6, 1.15); }, '#f6efdc', { depth: 0.4 });
  P.draw((g) => { g.fillStyle = 'rgba(80,110,150,.45)'; for (let k = 0; k < 6; k++) g.fillRect(-1.2, 0.15 + k * 0.16, 1.4, 0.02); g.fillStyle = 'rgba(200,80,80,.5)'; g.fillRect(-1.05, 0.05, 0.02, 1.05); g.fillStyle = '#2a1a30'; for (let k = 0; k < 5; k++) g.fillRect(-0.95, 0.2 + k * 0.16, 0.4 + (k % 3) * 0.25, 0.05); g.fillRect(-0.5, 1.0, 0.04, 0.12); });
  P.layer((g) => { g.beginPath(); g.roundRect ? g.roundRect(0.35, 0, 0.95, 1.4, 0.12) : g.rect(0.35, 0, 0.95, 1.4); g.fill(); }, '#6a4a7a', { rim: 0.5 });
  P.layer((g) => g.fillRect(0.45, 1.0, 0.75, 0.28), '#9fd6dc', { depth: 0.4 });
  P.layer((g) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.fillRect(0.47 + c * 0.25, 0.1 + r * 0.22, 0.18, 0.15); }, '#fbf4e2', { depth: 0.3 });
  P.innerShade('#2a1a20', { alpha: 0.25, blurPx: 6 });
}];

function buildRoom() {
  const X0 = ROOM.x, Z0 = ROOM.z, back = Z0 - ROOM.d / 2 + 0.7;
  const o = { level: true, res: 1.2 };
  popup(P2.shape.rect(ROOM.w, 7.8), backWallPaint, { ...o, x: X0, z: back, yaw: 0 });
  popup(P2.shape.rect(ROOM.d - 1.2, 5.4), sideWallPaint, { ...o, x: X0 - ROOM.w / 2 + 0.35, z: Z0 + 0.2, yaw: Math.PI / 2 });
  popup(P2.shape.rect(ROOM.d - 1.2, 5.4), sideWallPaint, { ...o, x: X0 + ROOM.w / 2 - 0.35, z: Z0 + 0.2, yaw: -Math.PI / 2 });
  // the counter, and Erin the receptionist behind it
  const cx = X0 - 2.5, cz = Z0 - 1.8;
  const counter = prismFold([[-4.2, 0], [4.2, 0], [4.2, -1.5], [-4.2, -1.5]], { h: 1.9, roof: 'flat', paper: H.paper, seed: 701, print: { pxPerUnit: 48, effects: 1 }, paints: { wall: counterPaint, roof: counterTop } });
  popup(null, null, { node: counter, height: 1.9, x: cx, z: cz, level: true });
  walk.block((x, z) => Math.abs(x - cx) < 4.7 && z < cz + 0.5 && z > cz - 2.2);
  const rc = characters.create('receptionist', receptionistImg, { height: 5.6, paper: H.paper, back: 'kraft', rim: 0.04, thickness: 0.06, contact: 0.15 });
  const recep = popup(null, null, { node: rc, height: 5.6, x: cx - 0.6, z: cz - 3.2, level: true });
  INTER.push({ kind: 'npc', id: 'erin', x: cx - 0.6, z: cz + 1.4, y: 6.6, r: 2.8, label: '和櫃台的艾琳 說話' });
  characters.bind(recep, rc, 'moving');
  staffStation('erin', recep, rc, 5.6, ROOM, [[X0+7.6,back+4.5],[X0+6.5,Z0+5.8],[X0-8.5,Z0-.6]]);
  // the quest board on the right
  const [bpts, bpaint] = K.board();
  const bx = X0 + 7.6, bz = back + 1.2;
  popup(bpts, bpaint, { x: bx, z: bz, yaw: -0.12, scale: 1.9, level: true }); walk.solid(bx, bz, 2.4);
  INTER.push({ kind: 'board', x: bx, z: bz + 3.0, y: 7.4, r: 2.9, label: '查看 任務公佈欄' });
  // tables with stools, barrels, crates, a plant, lanterns
  for (const [ti, [tx, tz]] of [[X0 - 8.5, Z0 + 2.2], [X0 + 6.5, Z0 + 3.4]].entries()) {
    const tb = prismFold(P2.shape.ngon(8, 1.25), { h: 1.25, roof: 'flat', center: true, paper: H.paper, seed: 711 + Math.round(tx), print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#7a5236', { planks: 1 }), roof: tableTop } });
    const th = popup(null, null, { node: tb, height: 1.25, x: tx, z: tz, level: true }); walk.solid(tx, tz, 1.6);
    if (ti === 0) {   // the left table: the ledger and the magic calculator appear here once she checks in for the bookkeeping job
      const desk = popup(...deskCard(), { parent: tb.userData.top, x: 0, z: 0.2, yaw: 0, order: th.order + 0.5, level: true });
      MANUAL.add(desk); desk.group.visible = false; WORLD_REF.desk = desk;
      INTER.push({ kind: 'desk', x: tx, z: tz + 2.3, y: 3.6, r: 2.6, label: '核對帳簿（帳簿與魔導計算機）' });
    }
    for (const a of [0.3, 2.2, 4.1]) { const sx = tx + Math.cos(a) * 2.0, sz = tz + Math.sin(a) * 1.7; const st = prismFold(P2.shape.ngon(6, 0.42), { h: 0.75, roof: 'flat', center: true, paper: H.paper, seed: 731 + Math.round(a * 10 + tx), print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#8a5a34', { planks: 1 }), roof: woodPaint('#a8703f', { planks: 2 }) } }); popup(null, null, { node: st, height: 0.75, x: sx, z: sz, level: true }); walk.solid(sx,sz,.44); }
  }
  // inside, every card faces the room's own camera (yaw near 0), not the town overview's
  popup(...K.barrel(), { x: X0 - 11.2, z: back + 1.4, scale: 1.1, yaw: 0.15 }); popup(...K.barrel(), { x: X0 - 9.8, z: back + 1.8, scale: 0.95, yaw: -0.1 }); popup(...K.crate(), { x: X0 - 11.3, z: back + 3.0, scale: 1.0, yaw: 0.2 });
  popup(...K.sacks(), { x: X0 + 11.0, z: Z0 + 4.5, scale: 0.9, yaw: -0.2 });
  bushStack(X0 + 11.2, back + 1.6, { scale: 0.55 });
  for (const lx of [X0 - 5.5, X0 + 3.8]) { popup(...K.lantern(), { x: lx, z: back + 0.8, scale: 1.15, level: true, yaw: 0 }); H.lamp(lx, 3.6, back + 1.2, 0.8, 9); }
  walk.solid(X0 - 10.6, back + 2, 1.6);
  // dust for the cleaning quest: hidden until that quest is taken
  for (const [dx, dz] of [[-9.5, 5.6], [9.8, -0.4], [-4.2, 4.2], [3.6, 6.0]]) {
    const pts = P2.roughen(P2.shape.mound(rnd, { w: 1.7, h: 0.55, lobes: 5, depth: 0.25 }), rnd);
    const h = popup(pts, dustPaint, { x: X0 + dx, z: Z0 + dz, yaw: (rnd() - 0.5) * 0.4 }); MANUAL.add(h); h.group.visible = false;
    const i = GATHER.dust.length; GATHER.dust.push(h);
    INTER.push({ kind: 'dust', i, x: X0 + dx, z: Z0 + dz, y: 1.4, r: 1.9, label: '打掃 灰塵堆' });
  }
  // 主線「魔法的第一課」的訓練木樁：公會大廳左前方的空地（室內也能施法），只在教學進行時立起來
  { const tx = X0 - 5.5, tz = Z0 + 3.8;
    const dummy = popup(...dummyCard(), { x: tx, z: tz, yaw: 0, level: true }); MANUAL.add(dummy); dummy.group.visible = false;
    WORLD_REF.dummy = { h: dummy, x: tx, z: tz, room: 'guild' }; }
  INTER.push({ kind: 'door', to: 'town', x: X0, z: Z0 + ROOM.d / 2 - 1.2, y: 1.8, r: 2.4, label: '離開 公會' });
  H.spots.room = [X0, Z0 + 4];
}

// ---- the inn 綿羊亭 inside: Rosanna's counter, three guest beds, the stairs up to the rented rooms, a little kitchen,
// the laundry corner, the towel basket, the guest book and the lost-and-found box (the inn jobs use all of them)
const INN_PARTS = { blankets: [], hung: null, lost: [], trays: [] };
const innWallPaint = (P) => {
  const { box } = P, W = box.w, x0 = box.x0;
  P.gradient('#f2e2cc', '#dcc4a8'); P.felt(0.35);
  P.marks('dot', { color: '#c8a8a0', alpha: 0.35, size: 0.012, density: 0.5 });              // a soft wallpaper print
  P.layer((g) => g.fillRect(x0 - 0.1, -0.1, W + 0.2, 2.2), '#8a6a5a', { depth: 0.8 });
  P.marks('stripe', { color: '#6e5040', alpha: 0.4, size: 0.06, region: R([x0, 0, box.x1, 2.1]) });
  P.layer((g) => { g.fillRect(x0, 2.1, W, 0.2); g.fillRect(x0, box.y1 - 0.4, W, 0.4); for (let i = 0; i <= 7; i++) g.fillRect(x0 + i * (W - 0.4) / 7, 2.1, 0.4, box.h); }, '#6a4a3a', { depth: 0.9 });
  const win = (cx) => { const pane = (g) => { g.beginPath(); g.moveTo(cx - 0.8, 3.4); g.lineTo(cx + 0.8, 3.4); g.lineTo(cx + 0.8, 5.2); g.arc(cx, 5.2, 0.8, 0, Math.PI); g.closePath(); g.fill(); }; P.layer((g) => { g.beginPath(); g.moveTo(cx - 0.95, 3.25); g.lineTo(cx + 0.95, 3.25); g.lineTo(cx + 0.95, 5.2); g.arc(cx, 5.2, 0.95, 0, Math.PI); g.closePath(); g.fill(); }, '#6a4a3a', { depth: 0.6 }); P.layer(pane, '#cfe0f0', { shadow: 0.4 }); P.glow(pane); P.draw((g) => { g.fillStyle = '#6a4a3a'; g.fillRect(cx - 0.05, 3.4, 0.1, 2.6); }); };
  win(x0 + W * 0.12); win(x0 + W * 0.88);
  // the key board behind the counter: hooks with brass keys and room numbers
  P.layer((g) => g.fillRect(-9.2, 3.0, 5.4, 2.6), '#7a5236', { rim: 0.4 });
  P.layer((g) => { for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const x = -8.7 + c * 1.05, y = 4.9 - r * 1.2; g.beginPath(); g.arc(x, y, 0.16, 0, 7); g.fill(); g.fillRect(x - 0.05, y - 0.7, 0.1, 0.6); } }, C.gold, { depth: 0.4 });
  // the breakfast menu: a little chalkboard hung over the dining corner
  P.layer((g) => g.fillRect(3.9, 2.9, 2.9, 2.3), '#8a5a34', { rim: 0.4 });
  P.layer((g) => g.fillRect(4.05, 3.05, 2.6, 2.0), '#3e4a3a', { depth: 0.4 });
  P.draw((g) => { g.save(); g.translate(5.35, 4.05); g.scale(0.01, -0.01); g.fillStyle = '#f6efdc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 30px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t('本日早餐'), 0, -52); g.font = '22px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t('烤吐司・荷包蛋'), 0, 0); g.fillText(t('熱牛奶'), 0, 38); g.restore(); });
  // a framed painting of a sheep on a hill
  P.layer((g) => g.fillRect(-2.4, 3.3, 2.8, 2.2), '#6a4a3a', { rim: 0.4 });
  P.layer((g) => g.fillRect(-2.2, 3.5, 2.4, 1.8), '#bcd8e8', { depth: 0.3 });
  P.layer((g) => { g.beginPath(); g.ellipse(-1.0, 3.5, 1.4, 0.6, 0, Math.PI, 0, true); g.fill(); }, '#8fa07c', { depth: 0.3 });
  P.layer((g) => { g.beginPath(); g.ellipse(-0.9, 4.25, 0.42, 0.28, 0, 0, 7); g.fill(); }, '#f6efe2', { depth: 0.3 });
  P.innerShade('#2a1a10', { alpha: 0.3, blurPx: 12 });
};
const bedTop = (P) => { const { box } = P; P.gradient('#f6efe2', '#e2d4c0'); P.felt(0.3);
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y0 + box.h * 0.3, box.w + 0.2, box.h * 0.75), '#7a8fb8', { depth: 0.6 });
  P.marks('scallop', { color: '#5a6f98', alpha: 0.5, size: 0.08, region: R([box.x0, box.y0 + box.h * 0.3, box.x1, box.y1]) });
  P.layer((g) => { g.beginPath(); g.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.14, box.w * 0.35, box.h * 0.09, 0, 0, 7); g.fill(); }, '#fffaf0', { depth: 0.5 });
  P.innerShade('#3a2a20', { alpha: 0.3, blurPx: 6 }); };
const card = (pts, paint, o) => popup(pts, paint, { level: true, yaw: 0, ...o });
function buildInn() {
  const X0 = INN.x, Z0 = INN.z, back = Z0 - INN.d / 2 + 0.7, o = { level: true, res: 1.2 };
  popup(P2.shape.rect(INN.w, 7.6), innWallPaint, { ...o, x: X0, z: back, yaw: 0 });
  popup(P2.shape.rect(INN.d - 1.2, 5.2), sideWallPaint, { ...o, x: X0 - INN.w / 2 + 0.35, z: Z0 + 0.2, yaw: Math.PI / 2 });
  popup(P2.shape.rect(INN.d - 1.2, 5.2), sideWallPaint, { ...o, x: X0 + INN.w / 2 - 0.35, z: Z0 + 0.2, yaw: -Math.PI / 2 });
  // the counter and Rosanna behind it
  const cx = X0 - 4, cz = Z0 - 3.2;
  const counter = prismFold([[-3.4, 0], [3.4, 0], [3.4, -1.4], [-3.4, -1.4]], { h: 1.6, roof: 'flat', paper: H.paper, seed: 901, print: { pxPerUnit: 48, effects: 1 }, paints: { wall: counterPaint, roof: counterTop } });
  popup(null, null, { node: counter, height: 1.6, x: cx, z: cz, level: true });
  walk.block((x, z) => Math.abs(x - cx) < 3.9 && z < cz + 0.5 && z > cz - 2.1);
  const rc = characters.create('rosanna', rosannaImg, { height: 4.1, paper: H.paper, back: 'kraft', rim: 0.04, thickness: 0.06, contact: 0.15 });
  const rh = new H.THREE.Group(); rh.add(rc);
  const innkeeper = popup(null, null, { node: rh, height: 4.1, x: cx - 0.4, z: cz - 3.1, level: true });
  characters.bind(innkeeper, rc, 'moving');
  INTER.push({ kind: 'npc', id: 'rosanna', x: cx - 0.4, z: cz + 1.4, y: 5.2, r: 2.8, label: '和櫃台的露珊娜 說話' });
  staffStation('rosanna', innkeeper, rc, 4.1, INN, [[X0-11.6,back+3.2],[X0+7,Z0-3.8],[X0+1.5,Z0+3.6]]);
  // the lost-and-found box at the counter's end, and the guest book on a writing desk
  card(P2.shape.rect(1.6, 1.3), (P) => { woodPaint('#8a5a34', { planks: 3 })(P); P.layer((g) => g.fillRect(-0.7, 0.45, 1.4, 0.45), '#f3e6c8', { depth: 0.4 }); P.draw((g) => { g.save(); g.translate(0, 0.67); g.scale(0.01, -0.01); g.fillStyle = '#3a2412'; g.font = 'bold 26px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('失物招領'), 0, 0); g.restore(); }); }, { x: cx + 4.4, z: cz - 0.3 });
  walk.solid(cx + 4.4, cz - 0.3, 0.9);
  INTER.push({ kind: 'lostbox', x: cx + 4.4, z: cz + 1.4, y: 2.4, r: 1.9, label: '把失物放進失物招領箱' });
  const dx = X0 + 1.5, dz = Z0 + 1.6;
  const desk = prismFold([[-1.2, 0], [1.2, 0], [1.2, -1.0], [-1.2, -1.0]], { h: 1.15, roof: 'flat', paper: H.paper, seed: 911, print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#7a5236', { planks: 1 }), roof: (P) => { woodPaint('#a8703f', { planks: 2 })(P); const { box } = P; P.layer((g) => g.fillRect(box.x0 + box.w * 0.25, box.y0 + box.h * 0.2, box.w * 0.5, box.h * 0.6), '#f6efdc', { depth: 0.4 }); } } });
  popup(null, null, { node: desk, height: 1.15, x: dx, z: dz, level: true }); walk.block((x, z) => Math.abs(x - dx) < 1.6 && z < dz + 0.4 && z > dz - 1.4);
  INTER.push({ kind: 'innbook', x: dx, z: dz + 1.6, y: 2.2, r: 2.0, label: '登記住宿名單（住宿名冊）' });
  // the dining corner on the right (the guest beds are upstairs now): two round tables with stools, a menu board
  for (const [i, [tx, tz]] of [[X0 + 6.8, Z0 - 0.6], [X0 + 10.6, Z0 + 3.4]].entries()) {
    const tb = prismFold(P2.shape.ngon(8, 1.3), { h: 1.2, roof: 'flat', center: true, paper: H.paper, seed: 941 + i, print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#7a5236', { planks: 1 }), roof: (P) => { tableTop(P); const { box } = P; P.layer((g) => { g.beginPath(); g.ellipse((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.18, box.h * 0.18, 0, 0, 7); g.fill(); }, '#f6efdc', { depth: 0.4 }); } } });
    popup(null, null, { node: tb, height: 1.2, x: tx, z: tz, level: true }); walk.solid(tx, tz, 1.7);
    for (const a of [0.4, 2.3, 4.2, 5.6]) { const sx = tx + Math.cos(a) * 2.1, sz = tz + Math.sin(a) * 1.8; const sto = prismFold(P2.shape.ngon(6, 0.42), { h: 0.75, roof: 'flat', center: true, paper: H.paper, seed: 951 + Math.round(a * 10) + i * 7, print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#8a5a34', { planks: 1 }), roof: woodPaint('#a8703f', { planks: 2 }) } }); popup(null, null, { node: sto, height: 0.75, x: sx, z: sz, level: true }); walk.solid(sx,sz,.44); }
  }
  // the stairs up to the guest rooms (2F)
  card(P2.fromDrawing((g) => { for (let k = 0; k < 6; k++) D.rect(g, -1.6 + k * 0.5, 0, 3.2 - k * 0.5, 0.6 + k * 0.6); D.rect(g, -1.7, 0, 0.18, 4.6); D.rect(g, 1.55, 0, 0.18, 4.6); D.rect(g, -1.7, 4.4, 3.4, 0.2); D.rect(g, -0.9, 4.6, 1.8, 0.9, 0.1); }, { w: 3.8, h: 5.6, name: 'stairs' }), (P) => {
    woodPaint('#8a5a34', { planks: 6 })(P);
    P.layer((g) => g.fillRect(-0.9, 4.6, 1.8, 0.9), '#f3e6c8', { rim: 0.4 });
    P.draw((g) => { g.save(); g.translate(0, 5.05); g.scale(0.01, -0.01); g.fillStyle = '#3a2412'; g.font = 'bold 38px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('客房 2F'), 0, 0); g.restore(); });
  }, { x: X0 + 1.2, z: back + 0.6 });
  INTER.push({ kind: 'stairs', x: X0 + 1.2, z: back + 3.0, y: 5.8, r: 2.2, label: '上樓（客房 2F）' });
  // the kitchen corner: a stove, a bread basket and the breakfast table (trays appear as she serves)
  card(P2.fromDrawing((g) => { D.rect(g, -1.2, 0, 2.4, 1.8, 0.1); D.rect(g, 0.4, 1.8, 0.4, 2.2); D.rect(g, -0.9, 1.8, 1.0, 0.5, 0.15); }, { w: 2.6, h: 4.2, name: 'stove' }), (P) => {
    P.fill('#4a4048'); P.felt(0.3); P.marks('rivet', { color: '#2a2028', alpha: 0.6, size: 0.06 });
    const fire = (g) => g.fillRect(-0.7, 0.3, 1.4, 0.6); P.layer(fire, '#f2a04a', { depth: 0.4 }); P.glow(fire);
    P.layer((g) => g.fillRect(-0.9, 1.8, 1.0, 0.5), '#9a9aa4', { depth: 0.5 });
    P.innerShade('#10080c', { alpha: 0.4, blurPx: 6 });
  }, { x: X0 - 11.6, z: back + 1.0 });
  walk.solid(X0-11.6,back+1.0,1.25);
  INTER.push({ kind: 'stove', x: X0 - 11.6, z: back + 3.2, y: 4.6, r: 2.0, label: '準備早餐（烤吐司、煎蛋）' });
  card(P2.fromDrawing((g) => { D.poly(g, [[-0.9, 0], [0.9, 0], [1.1, 0.7], [-1.1, 0.7]]); D.ell(g, -0.4, 0.85, 0.45, 0.3); D.ell(g, 0.35, 0.9, 0.5, 0.32); }, { w: 2.4, h: 1.4, name: 'bread basket' }), (P) => {
    P.fill('#b58a4a'); P.marks('hatch', { color: '#8a6230', alpha: 0.6, size: 0.06, angle: 0.6 }); P.marks('hatch', { color: '#8a6230', alpha: 0.6, size: 0.06, angle: -0.6 });
    P.layer((g) => { g.beginPath(); g.ellipse(-0.4, 0.85, 0.45, 0.3, 0, 0, 7); g.ellipse(0.35, 0.9, 0.5, 0.32, 0, 0, 7); g.fill(); }, '#d9a35a', { depth: 0.5 });
  }, { x: X0 - 8.8, z: back + 1.6, scale: 1.2 });
  card(P2.fromDrawing((g) => { D.poly(g, [[-0.8, 0], [0.8, 0], [1.0, 0.6], [-1.0, 0.6]]); for (let k = 0; k < 4; k++) D.ell(g, -0.6 + k * 0.4, 0.75 + (k % 2) * 0.08, 0.2, 0.26); }, { w: 2.2, h: 1.2, name: 'egg basket' }), (P) => {
    P.fill('#a8804a'); P.marks('hatch', { color: '#7a5a30', alpha: 0.6, size: 0.06, angle: 0.6 });
    P.layer((g) => { for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-0.6 + k * 0.4, 0.75 + (k % 2) * 0.08, 0.2, 0.26, 0, 0, 7); g.fill(); } }, '#fbf2e0', { depth: 0.5 });
  }, { x: X0 - 6.6, z: back + 1.8, scale: 1.1 });
  const tx = X0 - 9.5, tz = Z0 + 1.8;
  const tb = prismFold(P2.shape.ngon(8, 1.5), { h: 1.2, roof: 'flat', center: true, paper: H.paper, seed: 931, print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#7a5236', { planks: 1 }), roof: tableTop } });
  const tbh = popup(null, null, { node: tb, height: 1.2, x: tx, z: tz, level: true }); walk.solid(tx, tz, 1.9);
  for (let i = 0; i < 3; i++) {
    const tr = popup(P2.shape.roundedRect(0.9, 0.6, 0.2), (P) => { P.fill('#c8b8a0'); P.layer((g) => { g.beginPath(); g.ellipse(-0.15, 0.32, 0.22, 0.16, 0, 0, 7); g.fill(); }, '#fff6d8', { depth: 0.3 }); P.layer((g) => { g.beginPath(); g.arc(-0.15, 0.32, 0.08, 0, 7); g.fill(); }, '#f2b84a', { depth: 0.3 }); P.layer((g) => { g.beginPath(); g.ellipse(0.25, 0.3, 0.17, 0.12, 0, 0, 7); g.fill(); }, '#d9a35a', { depth: 0.3 }); }, { parent: tb.userData.top, x: (i - 1) * 0.95, z: (i % 2) * 0.3, yaw: 0, order: tbh.order + 0.5, level: true });
    MANUAL.add(tr); tr.group.visible = false; INN_PARTS.trays.push(tr);
  }
  // the towel basket
  card(P2.fromDrawing((g) => { D.poly(g, [[-1.0, 0], [1.0, 0], [1.2, 1.0], [-1.2, 1.0]]); for (let k = 0; k < 3; k++) D.rect(g, -1.0 + k * 0.68, 0.9, 0.62, 0.55, 0.15); }, { w: 2.6, h: 1.7, name: 'towels' }), (P) => {
    P.fill('#b58a4a'); P.marks('hatch', { color: '#8a6230', alpha: 0.6, size: 0.06, angle: 0.6 });
    P.layer((g) => { for (let k = 0; k < 3; k++) g.fillRect(-1.0 + k * 0.68, 0.9, 0.62, 0.55); }, ['#f2b6c0', '#bfe0d0', '#f6f0e0'][0], { depth: 0.5 });
  }, { x: X0 - 11.2, z: Z0 + 5.0, scale: 1.1 });
  INTER.push({ kind: 'towels', x: X0 - 11.2, z: Z0 + 6.6, y: 2.4, r: 1.9, label: '摺毛巾' });
  // lost things left by guests (they appear for the lost-and-found job)
  const LOST = [['umbrella', X0 - 12.2, Z0 - 1.0], ['glove', X0 + 3.6, Z0 + 3.4], ['book', X0 + 12.6, Z0 + 0.6], ['pendant', X0 - 5.6, Z0 + 5.6]];
  const lostArt = {
    umbrella: [P2.fromDrawing((g) => { D.poly(g, [[-0.9, 1.4], [0.9, 1.4], [0, 2.1]]); D.rect(g, -0.06, 0, 0.12, 1.5); D.ell(g, -0.15, 0.08, 0.2, 0.1); }, { w: 2, h: 2.3, name: 'umbrella' }), '#c8453a'],
    glove: [P2.fromDrawing((g) => { D.rect(g, -0.4, 0, 0.8, 0.9, 0.2); for (let k = 0; k < 4; k++) D.rect(g, -0.38 + k * 0.2, 0.7, 0.16, 0.55, 0.08); D.rect(g, 0.35, 0.3, 0.4, 0.18, 0.08); }, { w: 1.8, h: 1.4, name: 'glove' }), '#7a4a78'],
    book: [P2.shape.roundedRect(1.0, 1.3, 0.08), '#3f7f80'],
    pendant: [P2.fromDrawing((g) => { D.ell(g, 0, 0.45, 0.35, 0.42); D.rect(g, -0.04, 0.8, 0.08, 0.5); }, { w: 1, h: 1.4, name: 'pendant' }), '#e0b24a'],
  };
  LOST.forEach(([k, x, z], i) => {
    const [pts, col] = lostArt[k];
    const h = popup(pts, (P) => { P.gradient(P2.shade(col, 0.15), P2.shade(col, -0.15)); P.felt(0.3); P.marks('dot', { color: '#fff3d8', alpha: 0.4, size: 0.05, density: 0.4 }); P.innerShade('#1e1010', { alpha: 0.3, blurPx: 5 }); }, { x, z, yaw: 0, level: true });
    MANUAL.add(h); h.group.visible = false; INN_PARTS.lost.push(h);
    INTER.push({ kind: 'lostitem', i, x, z: z + 1.0, y: 2.0, r: 1.6, label: '撿起遺失物' });
  });
  for (const lx of [X0 - 6.5, X0 + 9]) { popup(...K.lantern(), { x: lx, z: back + 0.8, scale: 1.1, level: true, yaw: 0 }); H.lamp(lx, 3.5, back + 1.2, 0.8, 9); }
  bushStack(X0 - 1.5, back + 1.4, { scale: 0.5 });
  INTER.push({ kind: 'door', to: 'town-inn', x: X0, z: Z0 + INN.d / 2 - 1.2, y: 1.8, r: 2.4, label: '離開 旅館' });
  H.spots.inn = [X0, Z0 + 4];
}

// ---- the inn's 2F: the corridor (stairs down, three doors) and the three guest rooms, one per room tier ----
const TIER_INFO = { small: ['201', '閣樓小單人房', '#a8703f'], std: ['202', '標準房', '#6a8a7a'], suite: ['203', '星空景觀套房', '#4a4a8a'] };
const roomWall = (tier) => (P) => {
  const { box } = P, W = box.w, x0 = box.x0, y1 = box.y1;
  const [ca, cb] = { small: ['#f2e2c4', '#dcc4a0'], std: ['#e6ecd6', '#c8d4ba'], suite: ['#dcd4ee', '#b8acd6'], hall: ['#f2e2cc', '#dcc4a8'] }[tier];
  P.gradient(ca, cb); P.felt(0.35);
  P.marks('dot', { color: tier === 'suite' ? '#f6e6a0' : '#b89878', alpha: 0.35, size: 0.012, density: 0.5 });
  P.layer((g) => g.fillRect(x0 - 0.1, -0.1, W + 0.2, 2.0), tier === 'suite' ? '#4a3a6a' : '#8a6a5a', { depth: 0.8 });
  P.marks('stripe', { color: '#5a4038', alpha: 0.35, size: 0.06, region: R([x0, 0, box.x1, 1.9]) });
  P.layer((g) => { g.fillRect(x0, 1.9, W, 0.2); g.fillRect(x0, y1 - 0.4, W, 0.4); }, '#6a4a3a', { depth: 0.9 });
  const frame = (g, cx, cy, w, h) => g.fillRect(cx - w / 2, cy - h / 2, w, h);
  if (tier === 'small') {   // under the roof: a slanted beam across the corner and a round window
    P.layer((g) => { g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0 + W * 0.5, y1); g.lineTo(x0, y1 - 3.4); g.closePath(); g.fill(); }, '#7a5236', { depth: 0.9 });
    const cx = x0 + W * 0.7, cy = 4.4, pane = (g) => { g.beginPath(); g.arc(cx, cy, 0.85, 0, 7); g.fill(); };
    P.layer((g) => { g.beginPath(); g.arc(cx, cy, 1.05, 0, 7); g.fill(); }, '#6a4a3a', { depth: 0.6 }); P.layer(pane, '#cfe0f0', { shadow: 0.4 }); P.glow(pane);
    P.draw((g) => { g.fillStyle = '#6a4a3a'; g.fillRect(cx - 0.05, cy - 0.85, 0.1, 1.7); g.fillRect(cx - 0.85, cy - 0.05, 1.7, 0.1); });
  } else if (tier === 'std') {   // a square window and a small painting
    const cx = x0 + W * 0.72, pane = (g) => frame(g, cx, 4.3, 2.0, 2.0);
    P.layer((g) => frame(g, cx, 4.3, 2.4, 2.4), '#6a4a3a', { depth: 0.6 }); P.layer(pane, '#cfe0f0', { shadow: 0.4 }); P.glow(pane);
    P.draw((g) => { g.fillStyle = '#6a4a3a'; g.fillRect(cx - 0.05, 3.3, 0.1, 2.0); g.fillRect(cx - 1.0, 4.25, 2.0, 0.1); });
    P.layer((g) => frame(g, x0 + W * 0.42, 4.4, 1.8, 1.4), '#8a5a34', { rim: 0.4 });
    P.layer((g) => frame(g, x0 + W * 0.42, 4.4, 1.5, 1.1), '#e8c888', { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.arc(x0 + W * 0.42 + 0.3, 4.55, 0.25, 0, 7); g.fill(); }, '#d86a4a', { depth: 0.3 });
  } else if (tier === 'suite') {   // a tall arched window full of night sky and stars, gold trim
    const cx = x0 + W * 0.62, pane = (g) => { g.beginPath(); g.moveTo(cx - 1.4, 2.6); g.lineTo(cx + 1.4, 2.6); g.lineTo(cx + 1.4, 4.9); g.arc(cx, 4.9, 1.4, 0, Math.PI); g.closePath(); g.fill(); };
    P.layer((g) => { g.beginPath(); g.moveTo(cx - 1.65, 2.4); g.lineTo(cx + 1.65, 2.4); g.lineTo(cx + 1.65, 4.9); g.arc(cx, 4.9, 1.65, 0, Math.PI); g.closePath(); g.fill(); }, C.gold, { depth: 0.6 });
    P.layer(pane, '#2a2f5a', { shadow: 0.4 });
    P.layer((g) => { for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.3 + (k % 5) * 0.22; g.beginPath(); g.arc(cx + Math.cos(a) * r * 1.2, 4.3 + Math.sin(a) * r * 0.9, 0.06 + (k % 3) * 0.03, 0, 7); g.fill(); } g.beginPath(); g.arc(cx + 0.7, 5.4, 0.3, 0, 7); g.fill(); }, '#fff2b0', { depth: 0.2 });
    P.draw((g) => { g.fillStyle = C.gold; g.fillRect(cx - 0.05, 2.6, 0.1, 3.7); });
    P.marks('dot', { color: C.gold, alpha: 0.5, size: 0.03, density: 0.3, region: R([x0, y1 - 1.4, box.x1, y1 - 0.4]) });
  } else {   // the corridor: framed little pictures between the doors
    for (const f of [0.08, 0.92]) { P.layer((g) => frame(g, x0 + W * f, 4.4, 1.6, 1.2), '#8a5a34', { rim: 0.4 }); P.layer((g) => frame(g, x0 + W * f, 4.4, 1.3, 0.9), f < 0.5 ? '#bcd8e8' : '#e8c8b8', { depth: 0.3 }); }
  }
  P.innerShade('#2a1a10', { alpha: 0.3, blurPx: 12 });
};
const doorCard = (tier) => [P2.fromDrawing((g) => { D.rect(g, -1.15, 0, 2.3, 3.4); D.ell(g, 0, 3.4, 1.15, 0.7); }, { w: 2.6, h: 4.3, name: 'door' + tier }), (P) => {
  woodPaint(TIER_INFO[tier][2], { planks: 3, vertical: true })(P);
  P.layer((g) => { g.beginPath(); g.arc(0.75, 1.7, 0.14, 0, 7); g.fill(); }, C.gold, { depth: 0.5 });
  P.layer((g) => g.fillRect(-0.85, 2.7, 1.7, 0.95), '#f3e6c8', { rim: 0.4 });
  P.draw((g) => { g.save(); g.translate(0, 3.17); g.scale(0.01, -0.01); g.fillStyle = '#3a2412'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 34px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t(TIER_INFO[tier][0]), 0, -14); g.font = 'bold 15px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t(TIER_INFO[tier][1]), 0, 24); g.restore(); });
  P.innerShade('#1e1010', { alpha: 0.3, blurPx: 6 });
}];
const stairsArt = (label) => [P2.fromDrawing((g) => { for (let k = 0; k < 6; k++) D.rect(g, -1.6 + k * 0.5, 0, 3.2 - k * 0.5, 0.6 + k * 0.6); D.rect(g, -1.7, 0, 0.18, 4.6); D.rect(g, 1.55, 0, 0.18, 4.6); D.rect(g, -1.7, 4.4, 3.4, 0.2); D.rect(g, -0.9, 4.6, 1.8, 0.9, 0.1); }, { w: 3.8, h: 5.6, name: 'stairs' + label }), (P) => {
  woodPaint('#8a5a34', { planks: 6 })(P);
  P.layer((g) => g.fillRect(-0.9, 4.6, 1.8, 0.9), '#f3e6c8', { rim: 0.4 });
  P.draw((g) => { g.save(); g.translate(0, 5.05); g.scale(0.01, -0.01); g.fillStyle = '#3a2412'; g.font = 'bold 34px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t(label), 0, 0); g.restore(); });
}];
INN_PARTS.beds = {};
function buildInn2() {
  const o = { level: true, res: 1.2 };
  // the corridor
  { const X0 = INN2.x, Z0 = INN2.z, back = Z0 - INN2.d / 2 + 0.7;
    popup(P2.shape.rect(INN2.w, 7.0), roomWall('hall'), { ...o, x: X0, z: back, yaw: 0 });
    popup(P2.shape.rect(INN2.d - 1.2, 5.0), sideWallPaint, { ...o, x: X0 - INN2.w / 2 + 0.35, z: Z0 + 0.2, yaw: Math.PI / 2 });
    popup(P2.shape.rect(INN2.d - 1.2, 5.0), sideWallPaint, { ...o, x: X0 + INN2.w / 2 - 0.35, z: Z0 + 0.2, yaw: -Math.PI / 2 });
    card(...stairsArt('大廳 1F'), { x: X0 - 11.5, z: back + 0.6 });
    INTER.push({ kind: 'door', to: 'inn-up', x: X0 - 11.5, z: back + 3.0, y: 5.8, r: 2.2, label: '下樓（回到大廳）' });
    H.spots.door2 = {};
    for (const [i, tier] of ['small', 'std', 'suite'].entries()) {
      const dx = X0 - 4 + i * 7.5;
      card(...doorCard(tier), { x: dx, z: back + 0.3 });
      INTER.push({ kind: 'door2', tier, x: dx, z: back + 2.6, y: 4.8, r: 2.0, label: `${TIER_INFO[tier][0]} 號房（${TIER_INFO[tier][1]}）` });
      H.spots.door2[tier] = [dx, back + 3.4];
    }
    for (const lx of [X0 - 7.8, X0 + 7.3]) { popup(...K.lantern(), { x: lx, z: back + 0.8, scale: 1.0, level: true, yaw: 0 }); H.lamp(lx, 3.4, back + 1.2, 0.8, 9); }
    bushStack(X0 + 13, back + 1.4, { scale: 0.5 });
    popup(...K.crate(), { x: X0 - 13.4, z: Z0 + 2.6, scale: 0.8, yaw: 0.1 });
    H.spots.inn2 = [X0 - 11.5, back + 4.2];
  }
  // the guest rooms
  for (const tier of ['small', 'std', 'suite']) {
    const Rm = ROOMS2[tier], X0 = Rm.x, Z0 = Rm.z, back = Z0 - Rm.d / 2 + 0.7;
    popup(P2.shape.rect(Rm.w, 7.0), roomWall(tier), { ...o, x: X0, z: back, yaw: 0 });
    popup(P2.shape.rect(Rm.d - 1.2, 5.0), sideWallPaint, { ...o, x: X0 - Rm.w / 2 + 0.35, z: Z0 + 0.2, yaw: Math.PI / 2 });
    popup(P2.shape.rect(Rm.d - 1.2, 5.0), sideWallPaint, { ...o, x: X0 + Rm.w / 2 - 0.35, z: Z0 + 0.2, yaw: -Math.PI / 2 });
    // the bed against the back wall: headboard, the bed itself, and a rumpled cover for the tidy / sheets jobs
    const big = tier === 'small' ? 0 : 1, bw = 2.4 + big * 0.8, bx = X0 - Rm.w / 2 + 2.6 + bw / 2, bz = back + 4.2;
    card(P2.shape.roundedRect(bw + 0.5, 2.0 + big * 0.4, 0.6), (P) => { woodPaint(tier === 'suite' ? '#6a4a7a' : '#8a5a34', { planks: 1, vertical: true })(P); if (tier === 'suite') P.marks('dot', { color: C.gold, alpha: 0.7, size: 0.05, density: 0.4 }); }, { x: bx, z: back + 0.6 });
    const bed = prismFold([[-bw / 2, 0], [bw / 2, 0], [bw / 2, -3.2], [-bw / 2, -3.2]], { h: 0.8, roof: 'flat', paper: H.paper, seed: 961 + big, print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#7a5236', { planks: 1 }), roof: bedTop } });
    const bh = popup(null, null, { node: bed, height: 0.8, x: bx, z: bz, level: true });
    walk.block((x, z) => Math.abs(x - bx) < bw / 2 + 0.3 && z < bz + 0.4 && z > back);
    const messy = popup(P2.roughen(P2.shape.mound(rnd, { w: bw - 0.2, h: 0.8, lobes: 5, depth: 0.3 }), rnd), (P) => { P.gradient('#9aaed4', '#6a7fa8'); P.felt(0.5); P.marks('wave', { color: '#4a5f88', alpha: 0.6, size: 0.12, width: 2 }); P.layer((g) => { const { box } = P; g.beginPath(); g.ellipse(box.x0 + box.w * 0.3, box.y0 + box.h * 0.5, box.w * 0.18, box.h * 0.3, 0.4, 0, 7); g.fill(); }, '#fffaf0', { depth: 0.4 }); }, { parent: bed.userData.top, x: 0, z: 0.4, yaw: 0, order: bh.order + 0.5, level: true });
    MANUAL.add(messy); messy.group.visible = false; INN_PARTS.beds[tier] = messy;
    INTER.push({ kind: 'roombed', tier, x: bx, z: bz + 1.2, y: 2.0, r: 2.0, label: '床' });
    // each tier its own furniture
    if (tier === 'small') {
      popup(...K.crate(), { x: X0 + 3.6, z: back + 1.6, scale: 0.85, yaw: 0.1 });
      popup(...K.lantern(), { x: X0 + 1.4, z: back + 0.8, scale: 0.9, level: true, yaw: 0 }); H.lamp(X0 + 1.4, 3.0, back + 1.2, 0.7, 7);
      walk.solid(X0 + 3.6, back + 1.6, 1.0);
      // 閣樓小單人房裡可以看看的東西（主線第一次入住時「檢查房間」，之後住宿也能看）
      INTER.push({ kind: 'roomlook', id: 'window', x: X0 + 2.4, z: back + 2.9, y: 5.4, r: 1.6, label: '看看 圓窗外' });
      INTER.push({ kind: 'roomlook', id: 'crate', x: X0 + 5.0, z: back + 2.6, y: 2.6, r: 1.5, label: '打開 木箱' });
      INTER.push({ kind: 'roomlook', id: 'lantern', x: X0 + 0.4, z: back + 2.4, y: 3.6, r: 1.4, label: '調整 油燈' });
    } else if (tier === 'std') {
      const dx = X0 + 3.6, dz = back + 1.6;
      const desk = prismFold([[-1.3, 0], [1.3, 0], [1.3, -1.0], [-1.3, -1.0]], { h: 1.15, roof: 'flat', paper: H.paper, seed: 971, print: { pxPerUnit: 40, effects: 1 }, paints: { wall: woodPaint('#7a5236', { planks: 1 }), roof: (P) => { woodPaint('#a8703f', { planks: 2 })(P); const { box } = P; P.layer((g) => g.fillRect(box.x0 + box.w * 0.2, box.y0 + box.h * 0.25, box.w * 0.35, box.h * 0.5), '#f6efdc', { depth: 0.4 }); } } });
      popup(null, null, { node: desk, height: 1.15, x: dx, z: dz + 0.5, level: true }); walk.block((x, z) => Math.abs(x - dx) < 1.7 && z < dz + 0.9 && z > back);
      card(P2.shape.roundedRect(2.2, 4.4, 0.2), (P) => { woodPaint('#7a4a2e', { planks: 2, vertical: true })(P); P.layer((g) => { g.fillRect(-0.95, 0.4, 0.85, 3.6); g.fillRect(0.1, 0.4, 0.85, 3.6); }, '#93603a', { depth: 0.5 }); P.layer((g) => { g.beginPath(); g.arc(-0.2, 2.2, 0.08, 0, 7); g.arc(0.2, 2.2, 0.08, 0, 7); g.fill(); }, C.gold, { depth: 0.3 }); }, { x: X0 + 6.4, z: back + 0.8 });
      popup(...K.lantern(), { x: X0 + 1.2, z: back + 0.8, scale: 1.0, level: true, yaw: 0 }); H.lamp(X0 + 1.2, 3.2, back + 1.2, 0.8, 8);
    } else {
      // the fireplace with a warm fire, a plant and a lantern
      const fx = X0 + 4.8;
      card(P2.fromDrawing((g) => { D.rect(g, -1.8, 0, 3.6, 3.0); D.rect(g, -2.1, 2.9, 4.2, 0.35); D.rect(g, -0.5, 3.25, 1.0, 2.6); }, { w: 4.4, h: 6.0, name: 'fireplace' }), (P) => {
        P.fill('#b8a898'); P.felt(0.3); P.marks('brick', { color: '#8a7868', alpha: 0.6, size: 0.06 });
        const hole = (g) => { g.beginPath(); g.moveTo(-1.1, 0.2); g.lineTo(1.1, 0.2); g.lineTo(1.1, 1.6); g.arc(0, 1.6, 1.1, 0, Math.PI); g.closePath(); g.fill(); };
        P.layer(hole, '#2a1a18', { depth: 0.6 });
        const fire = (g) => { g.beginPath(); g.moveTo(-0.7, 0.25); g.quadraticCurveTo(-0.6, 1.2, -0.2, 1.5); g.quadraticCurveTo(0, 1.0, 0.2, 1.7); g.quadraticCurveTo(0.6, 1.1, 0.7, 0.25); g.closePath(); g.fill(); };
        P.layer(fire, '#f2a04a', { depth: 0.3 }); P.glow(fire);
        P.layer((g) => g.fillRect(-2.1, 2.9, 4.2, 0.35), '#6a4a3a', { depth: 0.6 });
        P.innerShade('#1a0e0c', { alpha: 0.35, blurPx: 8 });
      }, { x: fx, z: back + 0.6 });
      H.lamp(fx, 1.2, back + 1.6, 1.2, 9);
      bushStack(X0 + 7.6, back + 1.6, { scale: 0.5 });
      popup(...K.lantern(), { x: X0 + 1.0, z: back + 0.8, scale: 1.0, level: true, yaw: 0 }); H.lamp(X0 + 1.0, 3.2, back + 1.2, 0.8, 8);
      walk.solid(fx, back + 1.2, 2.0);
    }
    INTER.push({ kind: 'door', to: 'inn2-' + tier, x: X0, z: Z0 + Rm.d / 2 - 1.2, y: 1.8, r: 2.4, label: '回到走廊' });
  }
}
// the inn's laundry corner, out in the yard by its west wall: the wash tub and the drying rack (sheets hang there once washed)
function buildLaundry(ix, iz, iyaw, io) {
  const at = (side, fwd) => [ix - side * Math.cos(iyaw) + fwd * Math.sin(iyaw), iz + side * Math.sin(iyaw) + fwd * Math.cos(iyaw)];
  const [tx, tz] = at(io.w / 2 + 2.2, 1.6), [rx, rz] = at(io.w / 2 + 6.0, 0.6);
  popup(P2.shape.roundedRect(2.0, 1.4, 0.5), (P) => { woodPaint('#93552f', { planks: 5, vertical: true })(P); P.layer((g) => { g.fillRect(-1.0, 0.25, 2.0, 0.14); g.fillRect(-1.0, 1.0, 2.0, 0.14); }, '#4a3a34', { depth: 0.4 }); P.layer((g) => { for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(-0.7 + k * 0.28, 1.4 + (k % 2) * 0.08, 0.16, 0, 7); g.fill(); } }, '#eef6ff', { depth: 0.4 }); }, { x: tx, z: tz, yaw: iyaw, scale: 1.1 });
  walk.solid(tx, tz, 1.0); mark(tx, tz, 1.6);
  INTER.push({ kind: 'washtub', x: tx, z: tz + 1.6, y: 2.6, r: 2.0, label: '洗床單' });
  popup(P2.fromDrawing((g) => { D.rect(g, -2.2, 0, 0.18, 2.8); D.rect(g, 2.0, 0, 0.18, 2.8); D.rect(g, -2.2, 2.6, 4.4, 0.16); }, { w: 4.8, h: 3.0, name: 'rack' }), woodPaint('#8a5a34', { planks: 1 }), { x: rx, z: rz, yaw: iyaw });
  walk.solid(rx - 2.0, rz, 0.3); walk.solid(rx + 2.0, rz, 0.3); mark(rx, rz, 2.8);
  const hung = popup(P2.fromDrawing((g) => { for (let k = 0; k < 3; k++) D.rect(g, -1.9 + k * 1.3, 0.6, 1.1, 2.0, 0.08); D.rect(g, -2.0, 2.45, 4.0, 0.15); }, { w: 4.4, h: 2.8, name: 'sheets' }), (P) => { P.fill('#f6f8ff'); P.felt(0.4); P.marks('wave', { color: '#b8c4e0', alpha: 0.5, size: 0.08, width: 1.5 }); P.innerShade('#4a5a78', { alpha: 0.25, blurPx: 6 }); }, { x: rx + Math.sin(iyaw) * 0.15, z: rz + Math.cos(iyaw) * 0.15, yaw: iyaw });
  MANUAL.add(hung); hung.group.visible = false; INN_PARTS.hung = hung;
  INTER.push({ kind: 'rack', x: rx, z: rz + 1.8, y: 3.4, r: 2.2, label: '把床單晾起來' });
}

// ---- the four shops (更新項目 08) ----------------------------------------------------------------------------------
// outside: a hanging sign by the house's door, an icon of the trade and its name; inside: a pop-up room with the counter
// and the shopkeeper on the left, the goods on the wall and in front, and the trade's work corner on the right
const tradeIcon = (key) => (g) => {
  if (key === 'weapon') { g.save(); g.translate(-1.0, 3.0); for (const s of [1, -1]) { g.save(); g.rotate(s * 0.75); g.fillRect(-0.05, -0.5, 0.1, 1.0); g.fillRect(-0.18, -0.3, 0.36, 0.07); g.restore(); } g.restore(); }
  else if (key === 'food') { g.beginPath(); g.ellipse(-1.0, 2.95, 0.42, 0.22, 0.3, 0, 7); g.fill(); }
  else if (key === 'stone') { g.beginPath(); g.moveTo(-1.0, 2.5); g.lineTo(-0.72, 2.95); g.lineTo(-1.0, 3.45); g.lineTo(-1.28, 2.95); g.closePath(); g.fill(); }
  else { g.save(); g.translate(-1.0, 2.95); g.rotate(0.6); g.fillRect(-0.03, -0.45, 0.06, 0.9); g.restore(); g.beginPath(); g.arc(-1.18, 2.62, 0.12, 0, 7); g.arc(-0.82, 2.62, 0.12, 0, 7); g.fill(); }
};
const shopSign = (key) => { const I = SHOP_INFO[key]; return [[[-0.14, 0], [0.14, 0], [0.14, 2.1], [1.6, 2.1], [1.6, 3.8], [-1.6, 3.8], [-1.6, 2.1], [-0.14, 2.1]], (P) => {
  woodPaint('#7a5236', { planks: 1, vertical: true })(P);
  P.layer((g) => g.fillRect(-1.45, 2.25, 2.9, 1.4), I.col, { rim: 0.5 });
  P.layer(tradeIcon(key), key === 'stone' ? '#bfe4ff' : '#f3d88a', { depth: 0.4 });
  if (key === 'stone') P.glow(tradeIcon(key));
  P.draw((g) => { g.save(); g.translate(0.4, 2.95); g.scale(0.01, -0.01); g.fillStyle = '#fff6e0'; g.font = 'bold 44px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t(I.sign[0]), 0, -16, 190); g.font = 'bold 28px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t(I.sign[1]), 0, 30, 190); g.restore(); });
  P.innerShade('#1e1410', { alpha: 0.3, blurPx: 6 });
}]; };
// each shop's back wall: its own wallpaper, a window, the name plaque over the counter and its goods
const shopWall = (key) => (P) => {
  const { box } = P, W = box.w, x0 = box.x0, y1 = box.y1, I = SHOP_INFO[key];
  P.gradient(I.wall[0], I.wall[1]); P.felt(0.35);
  P.marks(key === 'stone' ? 'dot' : 'stripe', { color: P2.shade(I.wall[1], -0.15), alpha: 0.25, size: key === 'stone' ? 0.02 : 0.05, density: 0.4, region: R([x0, 2, box.x1, y1]) });
  P.layer((g) => g.fillRect(x0 - 0.1, -0.1, W + 0.2, 2.0), '#7a5236', { depth: 0.8 });
  P.marks('stripe', { color: '#5e3c28', alpha: 0.4, size: 0.06, region: R([x0, 0, box.x1, 1.9]) });
  P.layer((g) => { g.fillRect(x0, 1.9, W, 0.2); g.fillRect(x0, y1 - 0.4, W, 0.4); }, C.timber, { depth: 0.9 });
  // an arched window between the shopkeeper and the goods
  { const cx = -1.25, pane = (g) => { g.beginPath(); g.moveTo(cx - 0.75, 3.2); g.lineTo(cx + 0.75, 3.2); g.lineTo(cx + 0.75, 4.8); g.arc(cx, 4.8, 0.75, 0, Math.PI); g.closePath(); g.fill(); };
    P.layer((g) => { g.beginPath(); g.moveTo(cx - 0.9, 3.05); g.lineTo(cx + 0.9, 3.05); g.lineTo(cx + 0.9, 4.8); g.arc(cx, 4.8, 0.9, 0, Math.PI); g.closePath(); g.fill(); }, C.timber, { depth: 0.6 });
    P.layer(pane, key === 'stone' ? '#c8c0ec' : '#cfe0f0', { shadow: 0.4 }); P.glow(pane);
    P.draw((g) => { g.fillStyle = C.timber; g.fillRect(cx - 0.05, 3.2, 0.1, 2.3); g.fillRect(cx - 0.75, 4.3, 1.5, 0.08); }); }
  // the name plaque on the far left, beside the shopkeeper (low enough to stay in the room camera's frame)
  P.layer((g) => { g.beginPath(); g.roundRect ? g.roundRect(-7.4, 3.9, 2.8, 1.2, 0.2) : g.rect(-7.4, 3.9, 2.8, 1.2); g.fill(); }, I.col, { rim: 0.5 });
  P.layer((g) => { g.fillRect(-7.25, 4.02, 2.5, 0.06); g.fillRect(-7.25, 4.92, 2.5, 0.06); }, C.gold, { depth: 0.3 });
  P.draw((g) => { g.save(); g.translate(-6.0, 4.5); g.scale(0.01, -0.01); g.fillStyle = '#fff6e0'; g.font = 'bold 56px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t(I.name), 0, 0); g.restore(); });
  if (key === 'weapon') {           // a rack of swords and two round shields
    P.layer((g) => g.fillRect(0.4, 5.35, 3.6, 0.18), '#5e3c28', { depth: 0.5 });
    P.layer((g) => { for (let i = 0; i < 5; i++) { const x = 0.9 + i * 0.65; g.beginPath(); g.moveTo(x - 0.11, 5.25); g.lineTo(x + 0.11, 5.25); g.lineTo(x + 0.11, 3.1); g.lineTo(x, 2.8); g.lineTo(x - 0.11, 3.1); g.closePath(); g.fill(); } }, '#cfd6dc', { rim: 0.5 });
    P.layer((g) => { for (let i = 0; i < 5; i++) { const x = 0.9 + i * 0.65; g.fillRect(x - 0.3, 5.0, 0.6, 0.13); g.fillRect(x - 0.07, 5.13, 0.14, 0.42); } }, C.gold, { depth: 0.4 });
    for (const [cx, col] of [[5.0, C.red], [6.8, C.teal]]) {
      P.layer((g) => { g.beginPath(); g.arc(cx, 5.0, 0.8, 0, 7); g.fill(); }, col, { rim: 0.5 });
      P.layer((g) => { g.beginPath(); g.arc(cx, 5.0, 0.62, 0, 7); g.lineWidth = 0.1; g.stroke(); g.beginPath(); g.arc(cx, 5.0, 0.22, 0, 7); g.fill(); }, C.gold, { depth: 0.4 });
    }
  } else if (key === 'food') {      // shelves of jars and loaves, a hanging string of garlic
    P.layer((g) => { g.fillRect(0.4, 3.2, 6.8, 0.16); g.fillRect(0.4, 4.6, 6.8, 0.16); }, '#6e4428', { depth: 0.5 });
    const jars = ['#c8503a', '#e0a040', '#7a9a4a', '#a85a78', '#e0c070', '#c8503a', '#7a9a4a'];
    jars.forEach((col, i) => P.layer((g) => { g.beginPath(); g.roundRect ? g.roundRect(0.7 + i * 0.92, 3.36, 0.62, 0.8, 0.12) : g.rect(0.7 + i * 0.92, 3.36, 0.62, 0.8); g.fill(); }, col, { depth: 0.4 }));
    P.layer((g) => { for (let i = 0; i < 7; i++) g.fillRect(0.72 + i * 0.92, 4.02, 0.58, 0.12); }, '#f3e6c8', { depth: 0.3 });
    P.layer((g) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(1.1 + i * 1.3, 5.0, 0.55, 0.3, 0, 0, 7); g.fill(); } }, '#d9a35a', { depth: 0.5 });
    P.marks('hatch', { color: '#a8703f', alpha: 0.5, size: 0.06, region: R([0.5, 4.75, 7.2, 5.3]) });
    P.layer((g) => { g.fillRect(-0.12, 4.9, 0.05, 1.8); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-0.1, 5.05 + k * 0.42, 0.18, 0, 7); g.fill(); } }, '#f6efe0', { depth: 0.4 });
  } else if (key === 'stone') {     // glowing stones on shelves and a round star chart
    P.layer((g) => { g.fillRect(0.4, 3.0, 3.8, 0.16); g.fillRect(0.4, 4.4, 3.8, 0.16); }, '#4a3a5a', { depth: 0.5 });
    ['#e0603f', '#4f9ad0', '#8fd08a', '#b98a4a', '#f2d36a', C.lilac].forEach((col, i) => { const gem = (g) => { for (const y of [3.16, 4.56]) { const x = 0.8 + i * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.2, y + 0.3); g.lineTo(x, y + 0.66); g.lineTo(x - 0.2, y + 0.3); g.closePath(); g.fill(); } }; P.layer(gem, col, { depth: 0.4 }); P.glow(gem); });
    P.layer((g) => { g.beginPath(); g.arc(5.8, 4.3, 1.45, 0, 7); g.fill(); }, '#2a2f5a', { rim: 0.6 });
    P.layer((g) => { g.beginPath(); g.arc(5.8, 4.3, 1.2, 0, 7); g.lineWidth = 0.06; g.stroke(); g.beginPath(); g.arc(5.8, 4.3, 0.7, 0, 7); g.stroke(); for (let k = 0; k < 7; k++) { const a = k * 0.9; g.fillRect(5.8 + Math.cos(a) * 1.2 - 0.03, 4.3 + Math.sin(a) * 1.2 - 0.03, 0.06, 0.06); } }, C.gold, { depth: 0.3 });
    P.layer((g) => { for (let k = 0; k < 12; k++) { const a = k * 2.4, r = 0.2 + (k % 4) * 0.25; g.beginPath(); g.arc(5.8 + Math.cos(a) * r, 4.3 + Math.sin(a) * r, 0.06, 0, 7); g.fill(); } }, '#fff2b0', { depth: 0.2 });
  } else {                          // bolts of cloth, a bunting garland and a round mirror
    P.layer((g) => g.fillRect(0.4, 2.2, 4.6, 0.16), '#6e4428', { depth: 0.5 });
    ['#c87890', '#7a8fb8', '#e0c070', '#8fb07a', '#a85a78', '#f3e6c8'].forEach((col, i) => P.layer((g) => { g.beginPath(); g.roundRect ? g.roundRect(0.6 + i * 0.72, 2.36, 0.6, 2.1, 0.2) : g.rect(0.6 + i * 0.72, 2.36, 0.6, 2.1); g.fill(); }, col, { depth: 0.5 }));
    P.marks('stripe', { color: '#ffffff', alpha: 0.25, size: 0.04, angle: 1.57, region: R([0.6, 2.4, 4.9, 4.4]) });
    const cols = ['#c87890', '#e0c070', '#7a8fb8'];
    cols.forEach((col, c) => P.layer((g) => { for (let i = c; i < 15; i += 3) { const x = 0.3 + i * 0.5; g.beginPath(); g.moveTo(x, 6.4); g.lineTo(x + 0.44, 6.4); g.lineTo(x + 0.22, 5.85); g.closePath(); g.fill(); } }, col, { depth: 0.3 }));
    P.layer((g) => { g.beginPath(); g.ellipse(6.4, 4.0, 0.85, 1.15, 0, 0, 7); g.fill(); }, C.gold, { rim: 0.5 });
    P.layer((g) => { g.beginPath(); g.ellipse(6.4, 4.0, 0.68, 0.96, 0, 0, 7); g.fill(); }, '#cfe4ee', { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.ellipse(6.15, 4.35, 0.12, 0.4, 0.4, 0, 7); g.fill(); }, '#ffffff', { depth: 0.2 });
  }
  P.innerShade('#2a1a10', { alpha: 0.3, blurPx: 12 });
};
const shopCounter = (accent) => (P) => {
  const { box } = P;
  P.gradient('#8a5a34', '#6a4026'); P.felt(0.3);
  P.layer((g) => { const n = Math.max(1, Math.round(box.w / 1.4)); for (let i = 0; i < n; i++) g.fillRect(box.x0 + i * box.w / n + 0.12, 0.2, box.w / n - 0.24, box.h - 0.5); }, '#9a6a40', { depth: 0.6 });
  P.layer((g) => g.fillRect(box.x0 - 0.1, box.y1 - 0.3, box.w + 0.2, 0.3), accent, { depth: 0.5 });
  P.innerShade('#1e1008', { alpha: 0.35, blurPx: 8 });
};
// the goods and the work corner of each trade: [art, paint, x, z (from the room's centre), solid radius]
const flat = (col, fn, o = {}) => (P) => { P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.1)); P.felt(0.3); fn && fn(P); P.innerShade(o.shade || '#1e1010', { alpha: 0.3, blurPx: 6 }); };
const SHOP_PROPS = {
  weapon: [
    // the forge: a stone furnace with the fire glowing in its mouth and a chimney
    [P2.fromDrawing((g) => { D.rect(g, -1.6, 0, 3.2, 2.8, 0.15); D.rect(g, -0.6, 2.7, 1.2, 3.0); }, { w: 3.4, h: 5.8, name: 'forge' }), (P) => {
      P.fill('#8a7e78'); P.felt(0.3); P.marks('brick', { color: '#5e5450', alpha: 0.6, size: 0.06 });
      const mouth = (g) => { g.beginPath(); g.moveTo(-0.9, 0.4); g.lineTo(0.9, 0.4); g.lineTo(0.9, 1.4); g.arc(0, 1.4, 0.9, 0, Math.PI); g.closePath(); g.fill(); };
      P.layer(mouth, '#2a1a18', { depth: 0.6 });
      const fire = (g) => { g.beginPath(); g.moveTo(-0.6, 0.45); g.quadraticCurveTo(-0.5, 1.2, -0.15, 1.5); g.quadraticCurveTo(0, 1.0, 0.2, 1.7); g.quadraticCurveTo(0.55, 1.1, 0.6, 0.45); g.closePath(); g.fill(); };
      P.layer(fire, '#f2a04a', { depth: 0.3 }); P.glow(fire);
      P.innerShade('#1a0e0c', { alpha: 0.35, blurPx: 8 });
    }, 5.6, -3.6, 1.8, 'lamp'],
    // the anvil
    [P2.fromDrawing((g) => { D.poly(g, [[-0.5, 0], [0.5, 0], [0.3, 0.6], [0.25, 0.9], [-0.25, 0.9], [-0.3, 0.6]]); D.poly(g, [[-1.1, 0.9], [0.9, 0.9], [1.0, 1.3], [-0.6, 1.3], [-1.3, 1.15]]); }, { w: 2.6, h: 1.4, name: 'anvil' }), flat('#4a4a54', (P) => P.layer((g) => g.fillRect(-0.6, 1.2, 1.5, 0.08), '#9a9aa8', { depth: 0.3 })), 3.0, -1.6, 0.9],
    // an armour stand: a post with a helmet and a breastplate
    [P2.fromDrawing((g) => { D.rect(g, -0.08, 0, 0.16, 3.2); D.rect(g, -0.6, 0, 1.2, 0.18); D.poly(g, [[-0.75, 1.5], [0.75, 1.5], [0.85, 2.7], [0.45, 3.0], [-0.45, 3.0], [-0.85, 2.7]]); D.ell(g, 0, 3.45, 0.48, 0.45); }, { w: 2, h: 4.0, name: 'armour' }), (P) => {
      woodPaint('#7a5236', { planks: 1, vertical: true })(P);
      P.layer((g) => { g.beginPath(); g.moveTo(-0.75, 1.5); g.lineTo(0.75, 1.5); g.lineTo(0.85, 2.7); g.lineTo(0.45, 3.0); g.lineTo(-0.45, 3.0); g.lineTo(-0.85, 2.7); g.closePath(); g.fill(); g.beginPath(); g.ellipse(0, 3.45, 0.48, 0.45, 0, 0, 7); g.fill(); }, '#b8c0c8', { rim: 0.5 });
      P.layer((g) => { g.fillRect(-0.05, 1.6, 0.1, 1.3); g.fillRect(-0.48, 3.3, 0.96, 0.1); }, '#6a7078', { depth: 0.3 });
      P.marks('rivet', { color: '#5a6068', alpha: 0.7, size: 0.05, region: R([-0.8, 1.5, 0.8, 3.0]) });
    }, -5.6, 2.4, 0.8],
    // a barrel full of swords
    [P2.fromDrawing((g) => { D.rect(g, -0.7, 0, 1.4, 1.5, 0.2); for (let k = 0; k < 4; k++) D.rect(g, -0.5 + k * 0.32, 1.4, 0.1, 1.3 - (k % 2) * 0.3); }, { w: 1.6, h: 2.9, name: 'swordbarrel' }), (P) => {
      woodPaint('#8a5a34', { planks: 4, vertical: true })(P);
      P.layer((g) => { g.fillRect(-0.72, 0.25, 1.44, 0.12); g.fillRect(-0.72, 1.15, 1.44, 0.12); }, '#4a3a34', { depth: 0.4 });
      P.layer((g) => { for (let k = 0; k < 4; k++) g.fillRect(-0.5 + k * 0.32, 1.5, 0.1, 1.2 - (k % 2) * 0.3); }, '#cfd6dc', { depth: 0.4 });
      P.layer((g) => { for (let k = 0; k < 4; k++) g.fillRect(-0.58 + k * 0.32, 1.5, 0.26, 0.08); }, C.gold, { depth: 0.3 });
    }, -3.4, 3.4, 0.8],
  ],
  food: [
    // the bread oven: a brick dome, the fire inside
    [P2.fromDrawing((g) => { D.rect(g, -1.7, 0, 3.4, 1.6, 0.1); D.ell(g, 0, 1.6, 1.6, 1.4); D.rect(g, 0.6, 2.4, 0.6, 1.6); }, { w: 3.6, h: 4.2, name: 'oven' }), (P) => {
      P.fill('#b8705a'); P.felt(0.3); P.marks('brick', { color: '#8a4a3a', alpha: 0.6, size: 0.06 });
      const mouth = (g) => { g.beginPath(); g.moveTo(-0.8, 1.2); g.lineTo(0.8, 1.2); g.lineTo(0.8, 1.7); g.arc(0, 1.7, 0.8, 0, Math.PI); g.closePath(); g.fill(); };
      P.layer(mouth, '#2a1a18', { depth: 0.6 });
      const fire = (g) => { g.beginPath(); g.ellipse(0, 1.45, 0.55, 0.25, 0, 0, 7); g.fill(); };
      P.layer(fire, '#f2a04a', { depth: 0.3 }); P.glow(fire);
      P.layer((g) => { g.beginPath(); g.ellipse(-0.25, 1.75, 0.3, 0.14, 0, 0, 7); g.fill(); }, '#d9a35a', { depth: 0.3 });
      P.innerShade('#1a0e0c', { alpha: 0.35, blurPx: 8 });
    }, 5.4, -3.4, 1.8, 'lamp'],
    // the prep table: a cutting board, carrots and a knife
    [P2.fromDrawing((g) => { D.rect(g, -1.5, 1.0, 3.0, 0.3); D.rect(g, -1.3, 0, 0.2, 1.0); D.rect(g, 1.1, 0, 0.2, 1.0); D.rect(g, -1.1, 1.3, 1.4, 0.18, 0.05); for (let k = 0; k < 3; k++) D.poly(g, [[0.5 + k * 0.28, 1.3], [0.66 + k * 0.28, 1.3], [0.58 + k * 0.28, 1.95]]); }, { w: 3.2, h: 2.1, name: 'preptable' }), (P) => {
      woodPaint('#8a5a34', { planks: 2 })(P);
      P.layer((g) => g.fillRect(-1.1, 1.3, 1.4, 0.18), '#d9b07a', { depth: 0.4 });
      P.layer((g) => { for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0.5 + k * 0.28, 1.3); g.lineTo(0.66 + k * 0.28, 1.3); g.lineTo(0.58 + k * 0.28, 1.95); g.closePath(); g.fill(); } }, '#e07a30', { depth: 0.4 });
    }, 2.0, -2.0, 1.4],
    // crates of apples and carrots, and a basket of loaves in front
    [P2.fromDrawing((g) => { D.rect(g, -1.3, 0, 2.6, 1.1); for (let k = 0; k < 6; k++) D.ell(g, -1.05 + k * 0.42, 1.15, 0.22, 0.2); }, { w: 2.8, h: 1.5, name: 'applecrate' }), (P) => {
      woodPaint('#a8703f', { planks: 3 })(P);
      P.layer((g) => { for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(-1.05 + k * 0.42, 1.15, 0.21, 0, 7); g.fill(); } }, '#c8453a', { depth: 0.5 });
      P.layer((g) => { for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(-1.12 + k * 0.42, 1.24, 0.06, 0.04, 0, 0, 7); g.fill(); } }, '#fff0d8', { depth: 0.2 });
    }, -5.4, 2.4, 1.2],
    [P2.fromDrawing((g) => { D.poly(g, [[-0.9, 0], [0.9, 0], [1.1, 0.7], [-1.1, 0.7]]); D.ell(g, -0.4, 0.85, 0.45, 0.3); D.ell(g, 0.35, 0.9, 0.5, 0.32); }, { w: 2.4, h: 1.4, name: 'loaves' }), (P) => {
      P.fill('#b58a4a'); P.marks('hatch', { color: '#8a6230', alpha: 0.6, size: 0.06, angle: 0.6 }); P.marks('hatch', { color: '#8a6230', alpha: 0.6, size: 0.06, angle: -0.6 });
      P.layer((g) => { g.beginPath(); g.ellipse(-0.4, 0.85, 0.45, 0.3, 0, 0, 7); g.ellipse(0.35, 0.9, 0.5, 0.32, 0, 0, 7); g.fill(); }, '#d9a35a', { depth: 0.5 });
    }, -2.8, 3.4, 0.9],
  ],
  stone: [
    // the grinding wheel: a stone disc on a wooden frame with a crank
    [P2.fromDrawing((g) => { D.rect(g, -1.4, 0, 0.2, 1.6); D.rect(g, 1.2, 0, 0.2, 1.6); D.rect(g, -1.5, 1.3, 3.0, 0.25); D.ell(g, 0, 2.3, 1.05, 1.05); D.rect(g, 1.0, 2.2, 0.8, 0.12); D.rect(g, 1.7, 2.2, 0.12, 0.6); }, { w: 3.6, h: 3.5, name: 'grinder' }), (P) => {
      woodPaint('#7a5236', { planks: 1 })(P);
      P.layer((g) => { g.beginPath(); g.arc(0, 2.3, 1.05, 0, 7); g.fill(); }, '#9a96a8', { rim: 0.5 });
      P.layer((g) => { for (let k = 0; k < 8; k++) { g.save(); g.translate(0, 2.3); g.rotate(k * 0.785); g.fillRect(0.2, -0.03, 0.75, 0.06); g.restore(); } g.beginPath(); g.arc(0, 2.3, 0.2, 0, 7); g.fill(); }, '#6a6678', { depth: 0.3 });
      const sp = (g) => { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-1.1 + k * 0.15, 2.4 + k * 0.12, 0.05, 0, 7); g.fill(); } };
      P.layer(sp, '#bfe4ff', { depth: 0.2 }); P.glow(sp);
    }, 5.2, -4.4, 1.6, 'lamp'],
    // two glass display pedestals with glowing stones on top
    ...[[C.lilac, -5.6, 2.2], ['#4f9ad0', -3.2, 3.2]].map(([col, x, z]) => [P2.fromDrawing((g) => { D.rect(g, -0.55, 0, 1.1, 1.6); D.rect(g, -0.7, 1.6, 1.4, 0.15); D.poly(g, [[0, 1.72], [0.5, 2.3], [0, 3.3], [-0.5, 2.3]]); }, { w: 1.6, h: 3.4, name: 'pedestal' + x }), (P) => {
      P.fill('#8a7aa8'); P.felt(0.3); P.marks('stripe', { color: '#5e4e7a', alpha: 0.5, size: 0.06 });
      P.layer((g) => g.fillRect(-0.7, 1.6, 1.4, 0.15), C.gold, { depth: 0.4 });
      const gem = (g) => { g.beginPath(); g.moveTo(0, 1.72); g.lineTo(0.5, 2.3); g.lineTo(0, 3.3); g.lineTo(-0.5, 2.3); g.closePath(); g.fill(); };
      P.layer(gem, col, { rim: 0.4 }); P.glow(gem);
      P.innerShade('#2a1a3a', { alpha: 0.25, blurPx: 6 });
    }, x, z, 0.8]),
  ],
  tailor: [
    // the cutting table: a length of cloth, a paper pattern and big scissors
    [P2.fromDrawing((g) => { D.rect(g, -1.8, 1.0, 3.6, 0.32); D.rect(g, -1.6, 0, 0.2, 1.0); D.rect(g, 1.4, 0, 0.2, 1.0); D.rect(g, -1.6, 1.3, 2.4, 0.16); D.rect(g, -1.2, 1.32, 0.12, 0.7); }, { w: 3.8, h: 2.2, name: 'cuttable' }), (P) => {
      woodPaint('#a8703f', { planks: 2 })(P);
      P.layer((g) => g.fillRect(-1.6, 1.3, 2.4, 0.16), '#c87890', { depth: 0.4 });
      P.layer((g) => { g.save(); g.translate(1.1, 1.5); g.rotate(0.5); g.fillRect(-0.04, -0.4, 0.08, 0.8); g.restore(); g.beginPath(); g.arc(0.85, 1.25, 0.1, 0, 7); g.arc(1.15, 1.2, 0.1, 0, 7); g.fill(); }, '#b8c0c8', { depth: 0.3 });
      P.layer((g) => g.fillRect(-1.2, 1.32, 0.12, 0.7), '#e0c070', { depth: 0.3 });
    }, 4.6, -2.6, 1.6],
    // a spinning wheel by the back wall
    [P2.fromDrawing((g) => { D.ell(g, -0.3, 1.6, 0.95, 0.95); D.rect(g, -1.2, 0, 2.4, 0.2); D.rect(g, 0.7, 0, 0.15, 2.0); D.rect(g, -0.35, 0, 0.12, 1.6); }, { w: 2.6, h: 2.7, name: 'spinwheel' }), (P) => {
      woodPaint('#8a5a34', { planks: 1 })(P);
      P.layer((g) => { g.beginPath(); g.arc(-0.3, 1.6, 0.95, 0, 7); g.lineWidth = 0.14; g.stroke(); for (let k = 0; k < 6; k++) { g.save(); g.translate(-0.3, 1.6); g.rotate(k * 1.047); g.fillRect(0, -0.03, 0.9, 0.06); g.restore(); } }, '#6e4428', { depth: 0.4 });
      P.layer((g) => { g.beginPath(); g.ellipse(0.78, 2.0, 0.16, 0.24, 0, 0, 7); g.fill(); }, '#f3e6c8', { depth: 0.3 });
    }, 6.2, -4.9, 1.1],
    // two dress forms wearing the shop's work
    ...[['#7a8fb8', '#f3e6c8', -5.6, 2.2], ['#c87890', '#e0c070', -3.2, 3.2]].map(([dress, trim, x, z]) => [P2.fromDrawing((g) => { D.rect(g, -0.06, 0, 0.12, 1.2); D.rect(g, -0.5, 0, 1.0, 0.12); D.poly(g, [[-0.75, 1.0], [0.75, 1.0], [0.4, 2.2], [0.5, 2.9], [0.25, 3.2], [-0.25, 3.2], [-0.5, 2.9], [-0.4, 2.2]]); D.ell(g, 0, 3.35, 0.12, 0.15); }, { w: 1.7, h: 3.6, name: 'dressform' + x }), (P) => {
      woodPaint('#7a5236', { planks: 1, vertical: true })(P);
      P.layer((g) => { g.beginPath(); g.moveTo(-0.75, 1.0); g.lineTo(0.75, 1.0); g.lineTo(0.4, 2.2); g.lineTo(0.5, 2.9); g.lineTo(0.25, 3.2); g.lineTo(-0.25, 3.2); g.lineTo(-0.5, 2.9); g.lineTo(-0.4, 2.2); g.closePath(); g.fill(); }, dress, { rim: 0.5 });
      P.layer((g) => { g.fillRect(-0.72, 1.05, 1.44, 0.14); g.fillRect(-0.42, 2.15, 0.84, 0.1); }, trim, { depth: 0.3 });
      P.marks('scallop', { color: P2.shade(dress, -0.2), alpha: 0.5, size: 0.06, region: R([-0.7, 1.2, 0.7, 2.1]) });
    }, x, z, 0.8]),
  ],
};
const SHOP_WORK = {
  weapon: [5.3, -1.1, 3.8, '使用熔爐（製作）'],
  food: [5.2, -1.0, 3.4, '使用麵包窯（製作）'],
  stone: [5.2, -1.9, 3.4, '使用研磨輪（研磨魔石）'],
  tailor: [4.6, -0.3, 2.8, '使用裁布桌（裁剪服裝）'],
};
function buildShops(homes) {
  const o = { level: true, res: 1.2 };
  for (const [key, Rm] of Object.entries(SHOPR)) {
    const I = SHOP_INFO[key], X0 = Rm.x, Z0 = Rm.z, back = Z0 - Rm.d / 2 + 0.7;
    // outside: the sign by the house's door, and the door takes her in
    { const [hx, hz, hyaw, ho] = homes[I.home];
      if (!(roadDist(hx, hz) > 2.6 + ho.w * 0.3 && laneDist(hx, hz) > 2.2)) console.warn(`shop ${key}: house ${I.home} is not built (too near the road or lane)`);
      const dx = hx + Math.sin(hyaw) * 1.4, dz = hz + Math.cos(hyaw) * 1.4;
      const sx = hx + (ho.w / 2 + 1.1) * Math.cos(hyaw) + Math.sin(hyaw) * 1.1, sz = hz - (ho.w / 2 + 1.1) * Math.sin(hyaw) + Math.cos(hyaw) * 1.1;
      popup(...shopSign(key), { x: sx, z: sz, yaw: hyaw }); walk.solid(sx, sz, 0.4); mark(sx, sz, 1.4);
      mark(dx, dz + 2, 3); mark(dx, dz + 6.5, 3.5);   // nothing tall on the doorstep or between it and the camera
      INTER.push({ kind: 'door', to: 'shop-' + key, shop: key, x: dx, z: dz, y: ho.wallH + ho.roofH + 0.8, r: 2.6, label: '進入 ' + I.name });
      H.spots['shopDoor_' + key] = [dx, dz + 1.2]; }
    // inside: the walls
    popup(P2.shape.rect(Rm.w, 7.4), shopWall(key), { ...o, x: X0, z: back, yaw: 0 });
    popup(P2.shape.rect(Rm.d - 1.2, 5.2), sideWallPaint, { ...o, x: X0 - Rm.w / 2 + 0.35, z: Z0 + 0.2, yaw: Math.PI / 2 });
    popup(P2.shape.rect(Rm.d - 1.2, 5.2), sideWallPaint, { ...o, x: X0 + Rm.w / 2 - 0.35, z: Z0 + 0.2, yaw: -Math.PI / 2 });
    // the counter, and the shopkeeper behind it (she / he breathes, barely)
    const cx = X0 - 6.1, cz = Z0 - 3;
    const counter = prismFold([[-3.0, 0], [3.0, 0], [3.0, -1.4], [-3.0, -1.4]], { h: 1.6, roof: 'flat', paper: H.paper, seed: 1101 + Math.round(X0), print: { pxPerUnit: 48, effects: 1 }, paints: { wall: shopCounter(I.col), roof: counterTop } });
    popup(null, null, { node: counter, height: 1.6, x: cx, z: cz, level: true });
    walk.block((x, z) => Math.abs(x - cx) < 3.5 && z < cz + 0.5 && z > cz - 2.1);
    const nc = characters.create(I.img, SHOPIMG[key], { height: I.h, paper: H.paper, back: 'kraft', rim: 0.04, thickness: 0.06, contact: 0.15 });
    const ng = new H.THREE.Group(); ng.add(nc);
    const shopkeeper = popup(null, null, { node: ng, height: I.h, x: cx - 0.3, z: cz - 3, level: true });
    characters.bind(shopkeeper, nc, 'moving');
    INTER.push({ kind: 'npc', id: 'shop_' + key, shop: key, x: cx - 0.3, z: cz + 1.4, y: I.h + 1.1, r: 2.8, label: `和${I.name}的店員說話` });
    // the goods and the work corner
    const rounds = [];
    for (const [pts, paint, px, pz, solid, lamp] of SHOP_PROPS[key]) {
      const x = X0 + px * 1.52, z = Z0 + pz * 1.19;
      card(pts, paint, { x, z });
      if (solid) {
        walk.solid(x, z + .3, solid);
        rounds.push([x, z + solid + 1.2]);
      }
      if (lamp) H.lamp(x, 1.2, z + 1, 1.0, 8);
    }
    const [wx, wz, y, label] = SHOP_WORK[key];
    INTER.push({ kind: 'craft', shop: key, x: X0 + wx * 1.52, z: Z0 + wz * 1.19, y, r: 2.2, label });
    staffStation(key, shopkeeper, nc, I.h, Rm, rounds);
    popup(...K.lantern(), { x: X0 + 0.6, z: back + 0.8, scale: 1.0, level: true, yaw: 0 }); H.lamp(X0 + 0.6, 3.4, back + 1.2, 0.8, 9);
    bushStack(X0 + Rm.w / 2 - 1.4, Z0 + Rm.d / 2 - 1.8, { scale: 0.45 });
    INTER.push({ kind: 'door', to: 'town-shop-' + key, shop: key, x: X0, z: Z0 + Rm.d / 2 - 1.2, y: 1.8, r: 2.4, label: '離開 ' + I.name });
    H.spots['shop_' + key] = [X0, Z0 + 3];
  }
}

// ---- the west: 迷夢森林 (the dream bear), 甲蟲平原 (the beetle king and its brood), 紫晶礦坑 (the thunder spider queen) ----
const westSign = (title, warn, col) => [[[-0.14, 0], [0.14, 0], [0.14, 2.2], [2.0, 2.2], [2.5, 2.95], [2.0, 3.7], [-1.7, 3.7], [-1.7, 2.2], [-0.14, 2.2]], (P) => {
  woodPaint('#7a5236', { planks: 1, vertical: true })(P);
  P.layer((g) => { g.beginPath(); g.moveTo(-1.55, 2.35); g.lineTo(1.95, 2.35); g.lineTo(2.35, 2.95); g.lineTo(1.95, 3.55); g.lineTo(-1.55, 3.55); g.closePath(); g.fill(); }, col, { rim: 0.5 });
  P.draw((g) => { g.save(); g.translate(0.3, 2.95); g.scale(0.01, -0.01); g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 40px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillText(t(title), 0, -14, 190); g.font = 'bold 22px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.fillStyle = '#ffd27a'; g.fillText(t(warn), 0, 30, 190); g.restore(); });
}];
const bossCard = (key, height, back, rim = 0.04) => characters.create(key, BIMG[key], { height, paper: H.paper, back, rim, thickness: 0.07, contact: 0.18 });
function babyAt(x, z) {
  const card = bossCard('baby', 1.35, BIMG.baby_back, 0.03);
  const h = popup(null, null, { node: card, height: 1.35, x, z, yaw: 0, level: true });
  characters.bind(h, card, 'moving');
  LIFE.creatures.push([h, 'graze', 'baby']); return h;
}
function buildWest() {
  rnd = P2.rng(4242);
  const atRoad = (x, off) => [x, laneZ(x) + off];
  // a signpost at the edge of each area
  for (const [x, t, w, c] of [[-50, '迷夢森林', '⚠ 深處有迷夢熊沉睡', '#5f7a4a'], [-97, '甲蟲平原', '⚠ 霸甲蟲王的炮擊', '#b4523c'], [-142, '紫晶礦坑', '⚠ 紫霆蛛后・電網', '#6a4a8a']]) {
    if (!DORMANT_WEST && x < TOWN.x0) continue;
    const [sx, sz] = atRoad(x, 3.4); popup(...westSign(t, w, c), { x: sx, z: sz, yaw: 0 }); walk.solid(sx, sz, 0.4); mark(sx, sz, 1.6);
  }
  // 迷夢森林: the dream bear sleeps in a mossy clearing, a fallen log beside it
  { const [bx, bz] = atRoad(-74, -13);
    const holder = new H.THREE.Group(), calm = bossCard('bear_calm', 3.2, BIMG.bear_calm_back), rage = bossCard('bear_rage', 6.8, BIMG.bear_rage_back);
    holder.add(calm, rage); rage.visible = false;
    const h = popup(null, null, { node: holder, height: 6.8, x: bx, z: bz, yaw: 0, level: true });
    characters.bind(h, calm, 'moving');
    characters.bind(h, rage, 'moving');
    BOSSES.push({ kind: 'bear', h, parts: { calm, rage }, home: [bx, bz] }); mark(bx, bz, 7);
    popup(P2.fromDrawing((g) => { D.rect(g, -2.4, 0, 4.8, 1.1, 0.4); D.ell(g, 2.4, 0.55, 0.5, 0.55); }, { w: 6, h: 1.3, name: 'log' }), (P) => { woodPaint('#6e4428', { planks: 2 })(P); P.layer((g) => { g.beginPath(); g.ellipse(2.4, 0.55, 0.4, 0.45, 0, 0, 7); g.fill(); }, '#c8a070', { depth: 0.4 }); P.marks('dab', { color: '#7f9a5a', alpha: 0.7, size: 0.1, density: 0.6 }); }, { x: bx - 5, z: bz - 2, yaw: 0.3 });
    for (const [dx, dz] of [[4, 2], [-3, 3.5], [5.5, -1.5]]) popup(...K.flowers(), { x: bx + dx, z: bz + dz, scale: 0.7, sway: 0.5 });
    for (const [dx, dz] of [[10, 6], [-12, 4]]) slimeAt(bx + dx, bz + dz, 1, 'teal');
  }
  // 甲蟲平原: the beetle king on a scorched field, its brood rolling dung balls round it, a broken fence
  if (DORMANT_WEST) { const [kx, kz] = atRoad(-118, -10);
    const king = bossCard('king', 4.6, 'mirror');
    const holder = new H.THREE.Group(); holder.add(king);
    const h = popup(null, null, { node: holder, height: 4.6, x: kx, z: kz, yaw: 0, level: true });
    characters.bind(h, king, 'moving');
    BOSSES.push({ kind: 'king', h, parts: { king }, home: [kx, kz] }); mark(kx, kz, 8);
    for (const [dx, dz] of [[5, 3], [-5, 2.5], [3, -4], [-4, -4.5], [7.5, -1]]) babyAt(kx + dx, kz + dz);
    for (const [dx, dz, s] of [[6.5, 4.5, 1], [-6.5, 4, 0.8], [1, 5.5, 0.7]]) popup(P2.shape.mound(rnd, { w: 1.6, h: 1.4, lobes: 9, depth: 0.08 }), (P) => { P.gradient('#9a7a4a', '#6a4a28'); P.felt(0.7); P.marks('dab', { color: '#4a3018', alpha: 0.6, size: 0.12, density: 1.2 }); P.innerShade('#2a1808', { alpha: 0.4, blurPx: 6 }); }, { x: kx + dx, z: kz + dz, scale: s });
    popup(P2.fromDrawing((g) => { for (let k = 0; k < 5; k++) D.rect(g, -2.6 + k * 1.2, 0, 0.22, 1.6 - (k % 2) * 0.5); D.rect(g, -2.6, 0.9, 3.4, 0.2); }, { w: 6, h: 1.8, name: 'broken fence' }), woodPaint('#8a6a4a', { planks: 1 }), { x: kx - 9, z: kz + 6, yaw: 0.2 });
  }
  // 紫晶礦坑: cliff walls at the far west, a cave mouth, rails and a cart, webs, crystals, the spider queen's egg clutch
  if (DORMANT_WEST) { const [sx, sz] = atRoad(-160, -8);
    for (let k = 0; k < 6; k++) popup(P2.roughen(P2.shape.hill(rnd, { w: 18, h: 9 - (k % 3), bumps: 3 }), rnd), (P) => { P.gradient('#6a6278', '#3e3848'); P.felt(0.5); P.marks('tick', { color: '#2a2434', alpha: 0.5, size: 0.04, angle: 1.2 }); P.layer((g) => { const { box, r } = P; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(box.x0 + r() * box.w, box.y0 + box.h * 0.2); g.lineTo(box.x0 + r() * box.w + 0.3, box.y0 + box.h * (0.5 + r() * 0.3)); g.lineTo(box.x0 + r() * box.w - 0.3, box.y0 + box.h * 0.2); g.fill(); } }, '#a888d8', { depth: 0.5 }); P.innerShade('#1a1422', { alpha: 0.4, blurPx: 12 }); }, { x: -183 + (k % 2) * 3, z: -62 + k * 15, yaw: Math.PI / 2 * 0.15 });
    popup(P2.fromDrawing((g) => { D.rect(g, -3.2, 0, 6.4, 5.2, 0.6); }, { w: 7, h: 5.5, name: 'cave' }), (P) => { P.gradient('#5a5266', '#3a3446'); P.felt(0.5); P.layer((g) => { g.beginPath(); g.moveTo(-1.8, 0); g.lineTo(1.8, 0); g.lineTo(1.8, 2.6); g.arc(0, 2.6, 1.8, 0, Math.PI); g.closePath(); g.fill(); }, '#120e18', { depth: 1 }); P.layer((g) => { g.fillRect(-2.1, 0, 0.35, 4.4); g.fillRect(1.75, 0, 0.35, 4.4); g.fillRect(-2.3, 4.3, 4.6, 0.4); }, '#7a5a3a', { depth: 0.7 }); }, { x: sx - 9, z: sz - 6, yaw: 0 });
    popup(P2.fromDrawing((g) => { D.poly(g, [[-1.2, 0.3], [1.2, 0.3], [1.5, 1.4], [-1.5, 1.4]]); D.ell(g, -0.8, 0.25, 0.3, 0.3); D.ell(g, 0.8, 0.25, 0.3, 0.3); D.ell(g, 0, 1.5, 1.2, 0.35); }, { w: 3.2, h: 2, name: 'cart' }), (P) => { P.fill('#5a4a40'); P.marks('rivet', { color: '#2a2028', alpha: 0.7, size: 0.08 }); P.layer((g) => { g.beginPath(); g.ellipse(0, 1.5, 1.1, 0.3, 0, 0, 7); g.fill(); }, '#a888d8', { depth: 0.5 }); }, { x: sx + 8, z: sz + 7, yaw: 0 });
    popup(P2.fromDrawing((g) => { for (const [ex, ey, r] of [[-0.8, 0.5, 0.5], [0, 0.55, 0.55], [0.8, 0.5, 0.5], [-0.4, 1.2, 0.45], [0.4, 1.2, 0.45]]) D.ell(g, ex, ey, r, r * 1.1); }, { w: 2.6, h: 2, name: 'eggs' }), (P) => { P.gradient('#c8b0e0', '#7a5aa0'); P.felt(0.4); P.marks('wave', { color: '#e0e85a', alpha: 0.8, size: 0.1, width: 2 }); P.glow((g) => { g.globalAlpha = 0.25; g.fillRect(-1.3, 0, 2.6, 2); }); }, { x: sx - 3.5, z: sz - 3, yaw: 0 });
    const spider = bossCard('spider', 4.2, BIMG.spider_back);
    const holder = new H.THREE.Group(); holder.add(spider);
    const h = popup(null, null, { node: holder, height: 4.2, x: sx, z: sz, yaw: 0, level: true });
    characters.bind(h, spider, 'moving');
    BOSSES.push({ kind: 'spider', h, parts: { spider }, home: [sx, sz] }); mark(sx, sz, 9);
    for (const [dx, dz] of [[9, 4], [-8, 8]]) slimeAt(sx + dx, sz + dz, 1, 'metal');
  }
  H.spots.forest = [-74, laneZ(-74) - 6]; if (DORMANT_WEST) { H.spots.plains = [-118, laneZ(-118) - 3]; H.spots.mine = [-160, laneZ(-160) - 1]; }
}

// ---- the east meadow (月光草原): moon herbs to gather, a windmill, slimes; the old wind shrine in the west woods ----
// 與物品圖示共用月露薄荷的葉序及花穗輪廓。
const mintPoint = ([x, y]) => [(x - 24) / 32, (45.2 - y) / 29];
const mintLeaf = ([x,y,a,k]) => {
  const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
  return MINT_LEAF.map(([u,v]) => mintPoint([x+k*(u*c-v*s), y+k*(u*s+v*c)]));
};
const mintLeafShapes = MINT_LEAVES.map(mintLeaf);
const mintFlowerDots = MINT_FLOWERS.flatMap(([x,y,k]) => Array.from({length: 5}, (_,i) => {
  const a = i * Math.PI * 2 / 5;
  return [...mintPoint([x+Math.cos(a)*2*k,y+Math.sin(a)*2*k]), k * .07];
}));
const mintPetals = (g) => {
  for (const [x,y,r] of mintFlowerDots) { g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); }
};
const mintStem = (g) => {
  g.beginPath();
  MINT_STEMS.forEach((xy,i) => { const [x,y] = mintPoint(xy); if (i) g.lineTo(x,y); else g.moveTo(x,y); });
  for (const flower of MINT_FLOWERS) {
    g.moveTo(...mintPoint([26, 12]));
    g.lineTo(...mintPoint(flower));
  }
  g.lineCap = 'round'; g.lineWidth = .095; g.stroke();
};
const mintOutline = (g) => {
  mintStem(g);
  for (const leaf of mintLeafShapes) D.poly(g, leaf);
  mintPetals(g);
};
const herbPaint = (P) => {
  P.fill('#497756'); P.felt(.20);
  P.layer(mintStem, '#688c60', { depth: .15 });
  mintLeafShapes.forEach((leaf,i) => {
    P.layer((g) => D.poly(g,leaf), i % 2 ? '#6eaa98' : '#91b980', { depth: .25 });
    const [x,y] = leaf[0], [tx,ty] = leaf[10];
    P.layer((g) => { g.beginPath(); g.moveTo(x,y); g.lineTo(tx,ty); g.lineWidth = .014; g.stroke(); }, '#d6e1aa', { depth: .1 });
  });
  P.layer(mintPetals, '#eee3fa', { depth: .2 });
  P.layer((g) => { for (const f of MINT_FLOWERS) { const [x,y] = mintPoint(f); g.beginPath(); g.arc(x,y,.026,0,Math.PI*2); g.fill(); } }, '#f5dfaf', { depth: .1 });
  P.glow((g) => {
    g.globalAlpha = .24;
    for (const leaf of mintLeafShapes) {
      const [x,y] = leaf[5];
      g.beginPath(); g.ellipse(x,y,.021,.03,0,0,Math.PI*2); g.fill();
    }
  });
};
function buildMeadow() {
  rnd = P2.rng(808);
  const mintShape = P2.fromDrawing(mintOutline, { w: 1.65, h: 1.65, res: 130, simplify: .65, name: 'moondew-mint' });
  for (const [x, z] of [[27, -30], [31, -26], [36, -30], [39, -26], [29, -24.5], [35, -25.5]]) {
    const mint = makeCard(mintShape, { ...H.cardOpts(x, z, 1, null, 2), paint: herbPaint, back: 'mirror',
      edgeWidth: .022, thickness: .04, glowColor: '#dbf9e8', effects: 1 });
    const h = popup(null, null, { node: mint, height: 1.6, x, z, yaw: 0, level: true, sway: .22, sight: false });
    H.glowing(h.group);
    const i = GATHER.herbs.length; GATHER.herbs.push(h); mark(x, z, 1.4);
    INTER.push({ kind: 'herb', i, x, z, y: 2.0, r: 1.9, label: '採集 月露薄荷' });
  }
  H.spots.meadow = [33, -26];
  for (const [i, [x, z]] of [[29,-17],[37,-16],[30,-8],[39,-7]].entries()) {
    house(x,z, i < 2 ? .08 : -.09, {w:4.2,d:3.1,wallH:3.3,roofH:2.1,roof:[C.teal,C.plum,C.red,C.indigo][i],seed:901+i});
    popup(...K.flowers(), {x:x+2.6,z:z+2.1,scale:.8,sway:.3});
    popup(...K.lantern(), {x:x-2.5,z:z+1.8,scale:.65});
    H.lamp(x-2.5,2.5,z+1.8,.45,6);
  }
  const [sx, sz] = [25, -6];
  popup(...westSign('東邊住宅區', '月光草原 ↑', '#57736b'), {x:sx,z:sz,scale:.75});
  mark(sx,sz,1);
  for (const [x,z,type] of [[23,-29,'teal'],[34,-34,'blue'],[43,-32,'teal'],[24,7,'blue'],[33,8,'teal'],[41,6,'blue']]) {
    slimeAt(x,z,1,type);
    mark(x,z,1.8);
  }
  // the windmill: an 8-sided tower with a cone roof, its sails turning on an axle
  {
    const wx = 41, wz = -21;
    const node = new H.THREE.Group();
    const tower = prismFold(P2.shape.ngon(8, 1.9), { h: 7, roof: 'pyramid', roofH: 2.8, center: true, paper: H.paper, seed: 811, print: H.cardOpts(wx, wz), paints: { wall: [stoneWall(true), stoneWall(false)], roof: roofPaint(C.red) } });
    node.add(tower);
    const sailPts = P2.fromDrawing((g) => { g.translate(0, 4.2); for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); D.rect(g, -0.12, 0, 0.24, 3.6); D.rect(g, 0.12, 1.0, 0.75, 2.5); g.restore(); } D.ell(g, 0, 0, 0.35, 0.35); }, { w: 8.6, h: 8.4, name: 'sails' }).map(([x, y]) => [x, y - 4.2]);
    const sails = makeCard(sailPts, { paper: H.paper, seed: 812, thickness: 0.06, pxPerUnit: 40, back: 'mirror', folds: [], paint: (P) => { P.fill('#6e4428'); P.layer((g) => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.fillRect(0.14, 1.05, 0.68, 2.4); g.restore(); } }, '#f3e6c8', { depth: 0.6 }); P.marks('hatch', { color: '#b9a585', alpha: 0.5, size: 0.04, angle: 0.8 }); P.innerShade('#2a1608', { alpha: 0.3, blurPx: 6 }); } });
    sails.position.set(0, 7.3, 2.05); node.add(sails);
    H.onStep((t) => { sails.rotation.z = -t * 0.55; });
    popup(null, null, { node, height: 9.8, x: wx, z: wz, yaw: -0.25 }); walk.solid(wx, wz, 2.3); mark(wx, wz, 3.6); H.spots.windmill = [wx, wz];
  }
  // the old wind shrine in the west woods: a little stone kiosk; reading it tells of the wind spirits
  {
    const sx = -36, sz = -18;
    const s = prismFold(P2.shape.ngon(6, 1.5), { h: 2.6, roof: 'pyramid', roofH: 1.8, center: true, paper: H.paper, seed: 821, print: H.cardOpts(sx, sz), paints: { wall: stoneWall(false), roof: roofPaint(C.teal) } });
    popup(null, null, { node: s, height: 4.4, x: sx, z: sz }); walk.solid(sx, sz, 1.8); mark(sx, sz, 3.2);
    popup(...K.crystals(), { x: sx + 2.2, z: sz + 1.2, scale: 0.8 }); popup(...K.rock(), { x: sx - 2.4, z: sz + 1.0, scale: 0.8 });
    // the metal slimes of the old woods (rare, strong) and an acid one, round the shrine
    for (const [dx, dz, v] of [[4.5, -3, 'metal'], [-4.5, -2.5, 'metal'], [1.5, -6, 'teal'], [-2, -7.5, 'metal']]) if (free(sx + dx, sz + dz, 0.2)) { slimeAt(sx + dx, sz + dz, 1, v); mark(sx + dx, sz + dz, 1.5); }
    INTER.push({ kind: 'clue', id: 'shrine', always: true, x: sx, z: sz + 2.6, y: 5.2, r: 2.6, label: '查看 古老的風之祠' });
    H.spots.shrine = [sx, sz + 3];
  }
}

// a slime: the user's slime-family art as a laminated cutout. Three forms (the sheet's 藍色 / 藍綠色 / 白鐵色): the
// meadow breeds the acid ones, the old woods by the shrine the rare metal ones, the rest are common blue
window.__boot?.stage('images');
const slimeImgs = Object.fromEntries(await Promise.all(['blue', 'teal', 'metal'].map(async (k) => [k, await loadImg(`./assets/slime_${k}.png`)])));
window.__boot?.stage('build');
function slimeAt(x, z, scale = 1, variant = null) {
  if (!variant) { const r = rnd(); variant = x < -24 ? (r < 0.6 ? 'metal' : 'teal') : x > 20 ? (r < 0.7 ? 'teal' : 'blue') : (r < 0.15 ? 'teal' : 'blue'); }
  const card = characters.create(`slime_${variant}`, slimeImgs[variant], { height: 1.45, paper: H.paper, back: 'mirror', rim: 0.03, thickness: 0.05, contact: 0.2 });
  const h = popup(null, null, { node: card, height: 1.45, x, z, scale: Math.max(0.85, Math.min(1.25, scale * (variant === 'metal' ? 1.2 : 1.05))), yaw: 0, level: true });
  characters.bind(h, card, 'moving');
  LIFE.creatures.push([h, 'graze', variant]);
  return h;
}

// a wind spirit: the user's creature art as a laminated cutout (its own back art), floating above its shadow
function spirit(x, z) {
  const card = characters.create('spirit_front', spiritImg, { height: 2.4, paper: H.paper, back: spiritBackImg, rim: 0.035, thickness: 0.05, contact: 0 });
  const holder = new H.THREE.Group(); holder.add(card); card.position.y = 1.1;
  const h = popup(null, null, { node: holder, height: 3.5, x, z, level: true });
  const ph = rnd() * 6.28; H.onStep((t) => { card.position.y = 1.1 + Math.sin(t * 2.1 + ph) * 0.25; card.rotation.z = Math.sin(t * 1.3 + ph) * 0.12; });
  characters.bind(h, card, 'moving');
  FOES.push([h, 'spirit']); LIFE.creatures.push([h, 'float']);
  return h;
}
const BACK_TO_FRONT = ['bush', 'crystals', 'flowers', 'rock', 'crate', 'barrel', 'sacks', 'tuft', 'slime'];
function group(x, z, kinds, size = 1, ok = free) {
  const rank = (k) => { const i = BACK_TO_FRONT.indexOf(k); return i < 0 ? BACK_TO_FRONT.length : i; };
  kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
  clusterLayout(x, z, { n: kinds.length, size: size * 5.2, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
    if (!ok(c.x, c.z, 0.2)) return;
    if (kinds[i] === 'bush') { bushStack(c.x, c.z, { yaw: c.yaw, scale: c.scale * size }); return; }
    if (kinds[i] === 'slime') { if (c.x < -48) slimeAt(c.x, c.z, c.scale * size); return; }
    const [pts, paint] = K[kinds[i]]();
    const h = popup(pts, paint, { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size * (kinds[i] === 'slime' ? 1.1 : 1), sway: ['tuft', 'flowers'].includes(kinds[i]) ? 0.6 : 0 });
    if (kinds[i] === 'crystals') H.glowing(h.group);
    if (kinds[i] === 'slime') LIFE.creatures.push([h, 'graze']);   // slimes drift and watch the heroine: something to fight
    if (kinds[i] === 'flowers') LIFE.flowers.push([c.x, c.z]);
  });
}
// a house's footprint blocks the walk: a rectangle in the house's own frame (front wall at local z 0, depth behind)
const blockRect = (x, z, yaw, w, d, m = 0.45) => { const c = Math.cos(yaw), s = Math.sin(yaw); walk.block((px, pz) => { const dx = px - x, dz = pz - z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < w / 2 + m && lz < m && lz > -d - m; }); };

function house(x, z, yaw, { w = 5, d = 4, wallH = 3.6, roofH = 2.6, roof = C.red, plaster = C.plaster, accent = C.teal, seed = 71 } = {}) {
  const node = boxFold({ w, d, wallH, roofH, overhang: 0.35, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: { front: timberWall(plaster, accent), gable: gablePaint(plaster), roof: roofPaint(roof) } });
  const h = popup(null, null, { node, height: wallH + roofH, x, z, yaw });
  H.glowing(h.group); blockRect(x, z, yaw, w, d); mark(x + Math.sin(yaw) * -d / 2, z - Math.cos(yaw) * d / 2, Math.max(w, d) * 0.75);
  H.lamp(x + Math.sin(yaw) * 2.2, 2.0, z + Math.cos(yaw) * 2.2, 0.8, 9);
  return h;
}

// ---- 5. ?test: the material on a few cards -----------------------------------------------------------------------
let heroHandle = null, HERO_SWING = null;
const makeHero = (x, z) => {
  // a player's own picture may be wide (a lying cat, a big cape): keep its width in reason, never taller than the default
  const asp = heroImg.naturalWidth / Math.max(1, heroImg.naturalHeight), HH = Math.max(2.6, 4.4 * Math.min(1, 1.0 / asp));
  const card = characters.create(HERO_SRC === './assets/hero.png' ? 'hero' : null, heroImg, { height: HH, paper: H.paper, back: 'mirror', rim: 0.045, thickness: 0.06, contact: 0.18 });
  const doll = new H.THREE.Group(), swing = new H.THREE.Group(); swing.add(card); doll.add(swing);   // swing: the attack lean (game-ui.js)
  HERO_SWING = swing;
  const hero = popup(null, null, { node: doll, height: HH, x, z, sway: 0 });
  // a paper puppet's walk: the card rocks on its base from foot to foot and hops a little with each step
  characters.bind(hero, card, 'player');
  H.setHero(hero, { turn: hero.group.userData.directional ? 'directional' : 'flip', step: 1.2, stride: (walked, gait) => { const ph = walked / 1.2 * Math.PI; card.rotation.z = Math.sin(ph) * 0.035 * gait; card.position.y = Math.sin(ph) ** 2 * 0.08 * gait; } });   // 每步的起伏用 sin²（落地處平滑，不像 |sin| 有尖角而一頓一頓）
  heroHandle = hero;
  return hero;
};

if (flags.TEST) {
  makeHero(2, -4);
  popup(...K.tree(), { x: -3, z: -8, cross: true, sway: 0.8 }); bushStack(6.5, -6); popup(...K.crystals(), { x: -1, z: -2.5 });
  house(9, -11, -0.3, { seed: 79 });
} else buildWorld();

function buildCommuters() {
  const staffHomes = [[29,-14],[37,-13],[30,-5],[39,-4],[35,-5],[31,-14]];
  const keys = ['weapon','food','stone','tailor','erin','rosanna'];
  for (const [i, key] of keys.entries()) {
    const info = SHOP_INFO[key], height = info?.h || (key === 'erin' ? 5.6 : 4.1);
    const image = info ? SHOPIMG[key] : key === 'erin' ? receptionistImg : rosannaImg;
    const atlas = info?.img || (key === 'erin' ? 'receptionist' : 'rosanna');
    const art = characters.create(atlas, image, { height, paper: H.paper, back:'mirror' });
    const [x,z] = staffHomes[i];
    const handle = popup(null,null,{node:art,height,x,z,level:true});
    handle.group.visible = false;
    MANUAL.add(handle);
    handle.reset(1);
    H.onRestart(() => handle.reset(1));
    characters.bind(handle,art,'moving');
    const door = H.spots['shopDoor_' + key] || H.spots[key === 'erin' ? 'guildDoor' : 'innDoor'];
    const meet = [PL.x + 5.2 + (i%3)*1.35, PL.z + 5.2 + (i%2)*1.4];

    const [open,close] = HOURS[SHOPS[key]?.hours || (key === 'erin' ? 'guild' : 'inn')];
    // The inn stays open. Rosanna takes a short late-afternoon break.
    const start = key === 'rosanna' ? 390 : open;
    const end = key === 'rosanna' ? 1020 : close;
    staff.push({key,handle,art,height,marker:staffMarker(key,height,true),contains:outdoorStaffBounds,pace:0,commute:{start,end,home:[x,z],door,meet}});
  }
}

function walkStaff(npc, destination, dt) {
  const { handle, art, contains } = npc, pos = handle.group.position;
  if (npc.destination !== destination) {
    npc.destination = destination;
    npc.path = null;
    npc.retry = 0;
  }
  if (!npc.path) {
    npc.retry = (npc.retry ?? 0) - dt;
    if (npc.retry <= 0) {
      npc.path = staffNav.route([pos.x,pos.z],destination,contains);
      npc.retry = .65;
    }
  }
  let budget = H.walkSpeed * dt, walked = 0;
  while (npc.path?.length && budget > 0) {
    const [x,z] = npc.path[0], dx = x-pos.x, dz = z-pos.z, len = Math.hypot(dx,dz);
    const step = Math.min(budget,len), ratio = len ? step/len : 0;
    const next = [pos.x+dx*ratio,pos.z+dz*ratio];
    if (!staffNav.segment([pos.x,pos.z],next)) { npc.path = null; break; }
    [pos.x,pos.z] = next;
    walked += step;
    budget -= step;
    if (step === len) npc.path.shift();
  }
  npc.pace += walked;
  art.rotation.z = walked ? Math.sin(npc.pace * 4.8) * .055 : 0;
  art.position.y = walked ? Math.abs(Math.sin(npc.pace * 4.8)) * .12 : 0;
  return npc.path?.length === 0;
}

function staffSpawn(npc, point) {
  const valid = (p) => npc.contains(p) && staffNav.clear(p);
  const spawn = valid(point) ? point : staffNav.nearby(point,valid);
  if (!spawn) return false;
  npc.handle.group.position.x = spawn[0];
  npc.handle.group.position.z = spawn[1];
  npc.destination = null;
  return true;
}

function buildWorld() {
  // the plaza: the crystal fountain on the magic circle
  {
    const f = prismFold(P2.shape.ngon(8, 2.5), { h: 1.0, roof: 'flat', center: true, paper: H.paper, seed: 501, print: H.cardOpts(PL.x, PL.z),
      paints: { wall: stoneWall(false), roof: (P) => { const { box } = P; P.gradient('#7fc4c8', '#3f8fa0'); P.felt(0.3); P.layer((g) => { g.beginPath(); g.ellipse((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.3, box.h * 0.3, 0, 0, 7); g.fill(); }, '#3a7f90', { shadow: 0.4 }); P.marks('wave', { color: 'rgba(250,244,228,0.9)', alpha: 0.8, size: 0.08, width: 2 }); } } });
    const fh = popup(null, null, { node: f, height: 1, x: PL.x, z: PL.z });
    popup(crystalPts(1.6, 4.2), crystalPaint(C.crystal), { parent: f.userData.top, x: 0, z: 0, cross: true, order: fh.order + 0.5 });
    walk.solid(PL.x, PL.z, 2.9); H.spots.fountain = [PL.x, PL.z];
    for (const [a, s] of [[0.5, 0.9], [2.2, 0.8], [3.9, 0.85]]) { const x = PL.x + Math.cos(a) * 3.3, z = PL.z + Math.sin(a) * 3.3; H.glowing(popup(...K.crystals(), { x, z, scale: s * 0.7 }).group); }
  }
  // the houses round the plaza (by hand: the frame's landmarks), each turned toward the plaza and the camera
  const homes = [
    [PL.x - 11, PL.z - 6, 0.35, { w: 5.6, d: 4.4, wallH: 3.9, roofH: 2.8, roof: C.teal, accent: C.red, seed: 71 }],
    [PL.x - 3.5, PL.z - 13, 0.08, { w: 6.4, d: 4.6, wallH: 4.6, roofH: 3.2, roof: C.red, accent: C.teal, plaster: C.plasterB, seed: 73 }],   // 民宅
    [PL.x + 5.5, PL.z - 12.5, -0.18, { w: 4.6, d: 3.8, wallH: 3.4, roofH: 2.5, roof: C.plum, accent: C.gold, seed: 75 }],
    [PL.x + 12.5, PL.z - 5.5, -0.5, { w: 5.0, d: 4.0, wallH: 3.6, roofH: 2.6, roof: C.indigo, accent: C.red, seed: 77 }],
    [PL.x - 14, PL.z + 4.5, 0.55, { w: 4.4, d: 3.6, wallH: 3.2, roofH: 2.4, roof: C.red, accent: C.indigo, plaster: C.plasterB, seed: 79 }],
    [PL.x + 13.5, PL.z + 5.5, -0.6, { w: 4.6, d: 3.8, wallH: 3.3, roofH: 2.5, roof: C.teal, accent: C.plum, seed: 81 }],
    [PL.x - 21, PL.z - 9, 0.4, { w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.6, roof: C.plum, accent: C.teal, seed: 83 }],
    [PL.x + 20, PL.z - 13, -0.4, { w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.6, roof: C.red, accent: C.teal, plaster: C.plasterB, seed: 85 }],
    [PL.x - 7, PL.z - 23, 0.1, { w: 5.2, d: 4, wallH: 3.6, roofH: 2.7, roof: C.indigo, accent: C.gold, seed: 87 }],
    [PL.x + 9, PL.z - 23, -0.15, { w: 5.0, d: 4, wallH: 3.5, roofH: 2.6, roof: C.teal, accent: C.red, seed: 89 }],
    [PL.x - 10, PL.z + 11.5, 0.3, { w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.5, roof: C.indigo, accent: C.gold, plaster: C.plasterB, seed: 91 }],   // the near side of town
    [PL.x - 3.5, PL.z + 12.5, 0.1, { w: 4.2, d: 3.4, wallH: 3.1, roofH: 2.3, roof: C.plum, accent: C.teal, seed: 93 }],
    [roadX(PL.z + 13) + 8.5, PL.z + 13, -0.35, { w: 4.6, d: 3.6, wallH: 3.3, roofH: 2.4, roof: C.red, accent: C.indigo, seed: 95 }],
  ];
  // the north road and the west lane: a few more homes where the town thins out
  homes.push([roadX(-31) + 8, -31, -0.25, { w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.6, roof: C.plum, accent: C.gold, seed: 97 }],
    [roadX(-37) - 8, -37, 0.2, { w: 5.0, d: 4.0, wallH: 3.5, roofH: 2.6, roof: C.teal, accent: C.red, plaster: C.plasterB, seed: 99 }],
    [-34, laneZ(-34) - 6, 0.15, { w: 4.6, d: 3.6, wallH: 3.3, roofH: 2.5, roof: C.red, accent: C.teal, seed: 103 }],
    [-27, laneZ(-27) + 7, 0.25, { w: 4.4, d: 3.6, wallH: 3.2, roofH: 2.4, roof: C.indigo, accent: C.plum, seed: 105 }]);
  for (const [x, z, yaw, o] of homes) if (roadDist(x, z) > 2.6 + o.w * 0.3 && laneDist(x, z) > 2.2) house(x, z, yaw, o);
  // 廣場東北方紅屋頂公會，門和招牌以同一棟房屋座標定位。
  {
    const [gx, gz, gyaw, go] = homes[7];
    const doorDepth = go.d / 2 + .25;
    const dx = gx + Math.sin(gyaw) * doorDepth, dz = gz + Math.cos(gyaw) * doorDepth;
    H.spots.guildHouse = [gx, gz];
    const sx = gx - (go.w / 2 + 1.2) * Math.cos(gyaw) + Math.sin(gyaw) * 1.2, sz = gz + (go.w / 2 + 1.2) * Math.sin(gyaw) + Math.cos(gyaw) * 1.2;
    popup(...guildSign(), { x: sx, z: sz, yaw: gyaw }); walk.solid(sx, sz, 0.4); mark(sx, sz, 1.4);
    INTER.push({ kind: 'door', to: 'room', x: dx, z: dz, y: go.wallH + go.roofH + 0.8, r: 2.6, label: '進入 冒險者公會' });
    H.spots.guildDoor = [dx + Math.sin(gyaw), dz + Math.cos(gyaw)];
  }
  // the inn 綿羊亭: the house at the lower left of the plaza, open all day and night; its sign by the door
  {
    const [ix, iz, iyaw, io] = homes[10];
    const dx = ix + Math.sin(iyaw) * 1.4, dz = iz + Math.cos(iyaw) * 1.4;
    const sx = ix + (io.w / 2 + 1.1) * Math.cos(iyaw) + Math.sin(iyaw) * 1.1, sz = iz - (io.w / 2 + 1.1) * Math.sin(iyaw) + Math.cos(iyaw) * 1.1;
    popup(...innSign(), { x: sx, z: sz, yaw: iyaw }); walk.solid(sx, sz, 0.4); mark(sx, sz, 1.4);
    INTER.push({ kind: 'door', to: 'inn', x: dx, z: dz, y: io.wallH + io.roofH + 0.8, r: 2.6, label: '進入 旅館「綿羊亭」' });
    H.spots.innDoor = [dx, dz + 1.2];
    buildLaundry(ix, iz, iyaw, io);
  }
  buildRoom();
  buildInn();
  buildInn2();
  buildShops(homes);
  buildWest();
  buildMeadow();
  buildCommuters();
  // the mage tower behind the plaza to the left: a 10-sided prism with a cone roof and a crystal finial
  {
    const tx = PL.x - 15, tz = PL.z - 17;
    const t = prismFold(P2.shape.ngon(10, 2.3), { h: 10, roof: 'pyramid', roofH: 5.5, center: true, paper: H.paper, seed: 601, print: H.cardOpts(tx, tz),
      paints: { wall: [stoneWall(true), stoneWall(false), stoneWall(false)], roof: roofPaint(C.indigo) } });
    const th = popup(null, null, { node: t, height: 15.5, x: tx, z: tz });
    H.glowing(th.group); walk.solid(tx, tz, 2.8); mark(tx, tz, 3.6); H.spots.tower = [tx, tz];
    bushStack(tx + 3.2, tz + 2.2, { scale: 0.8 }); group(tx - 3, tz + 3, ['crystals', 'rock', 'tuft'], 0.8);
  }
  // the quest board and banners by the road (the market stalls moved into the four shops: buildShops)
  {
    // the investigation quest's clues round the plaza (prompts appear only while that quest is active); the second clue
    // keeps its old id 'awning' so a quest already in progress in an old save still finds it, now at the fountain's crystal
    INTER.push({ kind: 'clue', id: 'circle', x: PL.x + 0.5, z: PL.z + 3.6, y: 1.5, r: 2.2, label: '調查 地上的魔法陣' },
      { kind: 'clue', id: 'awning', x: PL.x - 3.2, z: PL.z - 3.6, y: 4.6, r: 2.4, label: '調查 噴水池的水晶' },
      { kind: 'clue', id: 'lamp', x: PL.x + Math.cos(0.15) * (PL.r + 0.4), z: PL.z + Math.sin(0.15) * (PL.r + 0.4) + 1.2, y: 4.4, r: 2.2, label: '調查 廣場的路燈' });
    // the wind spirits (小型風精靈): playful monsters that drift round the plaza
    for (const [a, rr] of [[0.9, 4.6], [3.6, 5.2]]) spirit(PL.x + Math.cos(a) * rr, PL.z + Math.sin(a) * rr);
    const [bx, bz] = [roadX(-1) + 3.4, -1]; popup(...K.board(), { x: bx, z: bz, yaw: -0.3 }); walk.solid(bx, bz, 1.1); mark(bx, bz, 2);
    group(bx + 2.4, bz - 0.6, ['crate', 'barrel', 'sacks'], 0.7); mark(bx + 2.4, bz - 0.6, 2.4);
    for (const a of [0.15, 1.0, 2.5, -2.6]) { const x = PL.x + Math.cos(a) * (PL.r + 0.4), z = PL.z + Math.sin(a) * (PL.r + 0.4); popup(...K.lantern(), { x, z, scale: 1.2 }); H.lamp(x, 3.8, z + 0.3, 0.7, 9); walk.solid(x, z, 0.3); }
    for (const z of [-3, -19]) { const x = roadX(z) - 2.6; popup(...K.banner(), { x, z, scale: 1.1 }); mark(x, z, 1.2); }
    for (const z of [6, -16]) { const x = roadX(z) + 2.5; popup(...K.lantern(), { x, z, scale: 1.2 }); H.lamp(x, 3.8, z + 0.3, 0.7, 9); mark(x, z, 1.1); }
  }
  // doorstep scenes: a few different props at houses
  group(PL.x - 8, PL.z - 1.5, ['flowers', 'barrel', 'tuft'], 0.7); mark(PL.x - 8, PL.z - 1.5, 2.6);
  group(PL.x + 9, PL.z - 3.2, ['crate', 'sacks', 'flowers'], 0.7); mark(PL.x + 9, PL.z - 3.2, 2.6);
  group(PL.x + 3, PL.z - 8.6, ['flowers', 'barrel'], 0.6); mark(PL.x + 3, PL.z - 8.6, 2);
  // the far north edge: stepped hill sails and the castle flat behind them, past the end of the walkable road
  { const cz = TOWN.z0 - 14, cx = roadX(cz) + 2;
    popup(...castle(), { x: cx, z: cz, yaw: 0 });
    for (let k = 0; k < 3; k++) { popup(...hillSail(k, 26), { x: cx - 22 + k * 1.5, z: cz + 1.5 + k * 1.4, yaw: 0.05 }); popup(...hillSail(k, 24), { x: cx + 22 - k * 1.5, z: cz + 1.5 + k * 1.4, yaw: -0.05 }); }
    mark(cx, cz, 14); }
  // the heroine, on the road below the plaza
  const hero = makeHero(HERO_AT[0], HERO_AT[1]);
  // a slime meadow beside the road near her start: the first fight is a few steps away
  { rnd = P2.rng(77); const mx = 15, mz = 10;
    for (const [dx, dz] of [[0, 0], [2.6, 1.4], [-1.8, 2.2], [1.2, -2.2]]) { const x = mx + dx, z = mz + dz; if (!free(x, z, 0.3)) continue; slimeAt(x, z, 1, 'blue'); }
    mark(mx, mz, 3.5); }

  // the fill: woods (high), groups (middle) and clearings (low), only where the camera can see
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  // the forest is thick, the plains open, the mine bare rock
  const lush = (x, z) => 0.5 + 0.26 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.18 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.12 * Math.min(1, Math.max(0, plazaDist(x, z) - 6) / 10)
    + ({ forest: 0.22, plains: -0.12, mine: 0, town: 0 })[regionOf(x)];
  const trees = [], placed = [];
  // in town: flower beds, crates and sacks; out in the fields: bushes, rocks, crystals and slimes
  const IN_TOWN = ['bush', 'flowers', 'flowers', 'crate', 'barrel', 'sacks', 'tuft', 'rock'];
  const WILD = ['bush', 'bush', 'rock', 'tuft', 'flowers', 'crystals', 'slime', 'tuft'];
  const CAP = { slime: 10, crate: 6, barrel: 6, sacks: 6, crystals: 9 }, used = {};
  let DRESS = WILD;
  const kindsFor = (n) => { const out = []; n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length); while (out.length < n) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; } } return out; };
  const [hx0, hz0] = [hero.group.position.x, hero.group.position.z];
  // no tall trees between the camera and her start, nor in front of the plaza (they would hide the town's heart)
  const corridor = (x, z) => (z > H.spots.guildDoor[1] - 3 && z < H.spots.guildDoor[1] + 18 && Math.abs(x - H.spots.guildDoor[0]) < 5) || (z > hz0 - 1 && z < hz0 + 16 && Math.abs(x - hx0) < 7 + (z - hz0) * 0.35) || (z > PL.z + 5 && z < PL.z + 20 && Math.abs(x - PL.x) < 9);
  // run(cellFn, x, z): build the cell now (the overview) or queue it (the ring past it: built after the game starts)
  const now = (f) => f();
  const fillGroups = (see, run = now) => { for (let gz = -76.5; gz <= 30; gz += 3.1) for (let gx = -181.6; gx <= 60; gx += 3.1) run(() => {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (x > TOWN.x1 + 10 || !see(x, z, 0.12, 4) || l < 0.3 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) return;
    placed.push([x, z]);
    const rg = regionOf(x);
    if (rg === 'mine') { if (free(x, z, 1.0) && rnd() < 0.55) { if (rnd() < 0.45) H.glowing(popup(...K.crystals(), { x, z, scale: 0.9 + rnd() * 0.6 }).group); else for (let k = 0, n = 2 + Math.floor(rnd() * 2); k < n; k++) popup(...K.rock(), { x: x + (k - n / 2) * 1.6, z: z + (k % 2) * 0.8, scale: 1.1 + rnd() * 0.5 }); } return; }
    if (l > (rg === 'plains' ? 0.8 : 0.56) && free(x, z, 1.6) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > (rg === 'forest' ? 3.8 : 4.6))) {
      trees.push([x, z]);
      popup(...(rnd() < 0.3 ? K.pine() : K.tree()), { x, z, cross: true, sway: 0.7 });
    } else if (free(x, z, 1.0)) { DRESS = plazaDist(x, z) < 11 ? IN_TOWN : rg === 'plains' ? PLAINS : run === now ? WILD : WILD_LATE; group(x, z, kindsFor(3 + Math.floor(rnd() * 3)), 1.05); }
  }, gx, gz); };
  const WILD_LATE = WILD.filter((k) => k !== 'slime');   // queued cells come after the creatures are wired: no slimes there
  const PLAINS = ['tuft', 'tuft', 'flowers', 'rock', 'flowers', 'bush'];
  fillGroups(H.inFrame);
  const fillSmall = (see, z0 = -32, x0 = 42, run = now) => { for (let gz = z0; gz <= 22; gz += 2.0) for (let gx = -x0; gx <= Math.min(x0, TOWN.x1 + 8); gx += 2.0) run(() => {
    rnd = P2.rng(cellSeed(gx, gz, 69));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
    if (!see(x, z, 0.05, 1) || l < 0.3 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.8)) return;
    placed.push([x, z]);
    const k = regionOf(x) === 'mine' ? (rnd() < 0.5 ? 'rock' : 'crystals') : ['tuft', 'flowers', 'rock', 'tuft', rnd() < 0.3 ? 'crystals' : 'tuft'][Math.floor(rnd() * 5)];
    const h = popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: 0.6 + rnd() * 0.25, sway: k === 'tuft' || k === 'flowers' ? 0.6 : 0 });
    if (k === 'crystals') H.glowing(h.group); if (k === 'flowers') LIFE.flowers.push([x, z]);
  }, gx, gz); };
  fillSmall(H.inFrame);
  // big blurred pieces across the bottom edge
  rnd = P2.rng(303);
  for (const [sx, dz, s, kind] of [[-1.05, 5.2, 1.9, 'tree'], [-0.4, 6.7, 1.7, 'bush'], [1.05, 7.2, 2.0, 'tree'], [0.35, 8.2, 1.5, 'bush']]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    // never in front of a shop's door (the weapon shop is next to her start): it would hide her standing there
    if ([H.spots.guildDoor, ...Object.keys(SHOPR).map((k) => H.spots['shopDoor_' + k])].some(([dx, dz0]) => { return Math.abs(p.x - dx) < 6 && p.z + dz - dz0 > -2 && p.z + dz - dz0 < 14; })) continue;
    if (kind === 'bush') bushStack(p.x, p.z + dz, { scale: s }); else popup(...K.tree(), { x: p.x, z: p.z + dz, cross: true, scale: s, sway: 0.6 });
  }
  // the ring the walk can bring into view: queued, nearest to her start first, and built a few cells per frame once
  // the game runs (the world rises only near her, so far cells are needed last)
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  const queue = (f, gx, gz) => LATER.push([Math.hypot(gx - hx0, gz - hz0), f, gx, gz]);
  fillGroups(ring, queue); fillSmall(ring, -70, 180, queue);
  LATER.sort((a, b) => a[0] - b[0]);
}

// ---- 6. a living world: petals, butterflies, birds, cloud shadows, slimes ---------------------------------------
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.9, 0.4] });
  life.fallers({ count: 50, cut: 'petal', colors: [C.blossom, '#f3dce6', C.lilac, '#f6ecd4'], size: [0.18, 0.28], land: 9 });
  life.flock({ size: 5, height: 3.4, colors: ['#f6f1e6', '#e9e2d4'] });
  life.flyers({ count: 8, colors: ['#fff6e0', C.lilac, C.gold], anchors: LIFE.flowers.slice(0, 8), roam: 1.4 });
  life.cloudShadows({ count: 4 });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { directional: h.group.userData.directional, behaviour, hero: H.hero.group.position, walk: behaviour === 'float' ? null : H.walk, roam: behaviour === 'float' ? 0.9 : 1.2, speed: behaviour === 'float' ? 0.35 : 0.7 });
  LIFE.fx = life.bursts({ capacity: 120, cut: 'confetti', colors: [C.crystal, '#9fd07a', C.blossom, '#f6ecd4'], size: [0.12, 0.2] });   // slime hits
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0); LIFE.life = life;   // the game clock drives it (WORLD.setTime)
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 7. the world rises as she explores: everything near her stands up, a ripple outward from her at the start, and
// pieces at the edge of the explored ground pop up as she walks toward them. Nothing folds again.
{
  const START_R = flags.TEST ? 1e9 : 30, WALK_R = 30;   // about the half-width the following camera shows round her
  const risen = new Set(), wpos = new Map(), _w = new H.THREE.Vector3();
  const posOf = (h) => {                                   // where a piece stands (pieces on a deck: their world spot)
    if (h.group.parent === H.scene) return [h.group.position.x, h.group.position.z];
    let p = wpos.get(h); if (!p) { h.group.getWorldPosition(_w); p = [_w.x, _w.z]; wpos.set(h, p); } return p;
  };
  let lastAt = null, lastN = 0;
  H.onStep(() => {
    const hp = H.hero ? H.hero.group.position : H.target, first = risen.size === 0;
    if (!first && lastAt && Math.hypot(hp.x - lastAt[0], hp.z - lastAt[1]) < 0.6 && H.hinges.length === lastN) return;   // re-check every ~half a step, or when new pieces were built
    lastAt = [hp.x, hp.z]; lastN = H.hinges.length;
    const R = first ? START_R : WALK_R;
    for (const h of H.hinges) {
      if (risen.has(h) || MANUAL.has(h)) continue;
      const [x, z] = posOf(h), d = Math.hypot(x - hp.x, z - hp.z);
      if (d > R) continue;
      risen.add(h);
      H.fold(h, true, first ? 0.15 + (d / R) * 1.6 + h.jit : 0.05 + Math.max(0, d - (R - 4)) * 0.06 + h.jit);
    }
  });
  H.onRestart(() => { risen.clear(); lastAt = null; });
}
void heroHandle;
H.start();
// build the queued ring a little at a time (~8 ms per frame), so the page opens fast and stays smooth
{ let sortT = 0;
  const pump = () => {
    const t0 = performance.now();
    if (t0 - sortT > 400 && H.hero) {            // build where she is now first (she may walk far west before the ring is done)
      sortT = t0; const p = H.hero.group.position;
      for (const c of LATER) c[0] = Math.hypot(c[2] - p.x, c[3] - p.z);
      LATER.sort((a, b) => a[0] - b[0]);
    }
    RES = 0.75; while (LATER.length && performance.now() - t0 < (H.lite ? 2 : 4)) LATER.shift()[1](); RES = 1;
    if (LATER.length) requestAnimationFrame(pump); else window.__ringDone = true;
  };
  if (LATER.length) setTimeout(() => requestAnimationFrame(pump), 800); }
window.__town = H;   // for debugging in the console
// the doors: she steps through into the guild hall (the camera comes closer inside) or back out to its door
const WORLD = {
  zoom: { config: ZOOM, reset: () => { zoomTarget = 1; }, get scale() { return zoomScale; }, get target() { return zoomTarget; }, get distance() { return H.view.dist; } },
  inside: false,                    // false (town) | 'guild' | 'inn' | 'inn2' (the 2F corridor) | 'room-small' | 'room-std' | 'room-suite' | 'shop-<weapon|food|stone|tailor>'
  go(to) {
    if(!H.cinematic) WORLD.stageReset();
    // place her on the nearest standable spot (a step towards the camera at a time), so a door never leaves her behind
    // (her whole footprint clear of every solid: a spot half inside the lost-and-found box left her unable to walk)
    const pc0 = window.__papercraft, ok = (x, z) => { const s = walk.surface(x, z); return !!s && walk._feet(x, z, s.y) && [0, 1, 2, 3].every((k) => { const t = walk.surface(x + Math.cos(k * 1.571) * 0.5, z + Math.sin(k * 1.571) * 0.5); return t && walk._feet(x + Math.cos(k * 1.571) * 0.5, z + Math.sin(k * 1.571) * 0.5, t.y); }); };
    const pc = { place: (x, z) => { for (let k = 0; k < 14; k++) for (const dx of [0, 0.7, -0.7, 1.4, -1.4]) if (ok(x + dx, z + k * 0.5) && pc0.place(x + dx, z + k * 0.5) !== null) return true; pc0.place(x, z); return false; } };
    if (to === 'room') { H.view.dist = VIEW_ROOM; pc.place(ROOM.x, ROOM.z + ROOM.d / 2 - 2.6); WORLD.inside = 'guild'; }
    else if (to === 'inn') { H.view.dist = VIEW_ROOM; pc.place(INN.x, INN.z + INN.d / 2 - 2.6); WORLD.inside = 'inn'; }
    else if (to === 'inn-up') { H.view.dist = VIEW_ROOM; pc.place(INN.x + 2.8, INN.z - INN.d / 2 + 7.0); WORLD.inside = 'inn'; }
    else if (to === 'inn2') { H.view.dist = VIEW_ROOM; pc.place(...H.spots.inn2); WORLD.inside = 'inn2'; }
    else if (to.startsWith('inn2-')) { H.view.dist = VIEW_ROOM; pc.place(...H.spots.door2[to.slice(5)]); WORLD.inside = 'inn2'; }
    else if (to.startsWith('room-')) { const Rm = ROOMS2[to.slice(5)]; H.view.dist = VIEW_ROOM; pc.place(Rm.x, Rm.z + Rm.d / 2 - 2.6); WORLD.inside = to; }
    else if (to.startsWith('shop-')) { const Rm = SHOPR[to.slice(5)]; H.view.dist = VIEW_ROOM; pc.place(Rm.x, Rm.z + Rm.d / 2 - 2.6); WORLD.inside = to; }
    else { H.view.dist = VIEW_TOWN; const [x, z] = to.startsWith('town-shop-') ? H.spots['shopDoor_' + to.slice(10)] : to === 'town-inn' ? H.spots.innDoor : H.spots.guildDoor; pc.place(x, z); WORLD.inside = false; }
  },
  inn: INN_PARTS,
  // pieces the game raises or lays down (dust for the cleaning quest, picked herbs, beaten monsters)
  show(h, on, delay = 0) {
    const tok = h._tok = (h._tok || 0) + 1;
    if (on) { h.group.visible = true; H.fold(h, true, delay); }
    else { H.fold(h, false, delay); setTimeout(() => { if (h._tok === tok) h.group.visible = false; }, 900 + delay * 1000); }
  },
  dust: GATHER.dust, herbs: GATHER.herbs, desk: WORLD_REF.desk, get dummy() { return WORLD_REF.dummy; },
  staffTargets: [],
  stageActor(id) {
    if(id==='hero')return H.hero.group;
    return stageActors.get(id)?.handle.group || staff.find(e=>e.key===id&&(WORLD.inside?!e.commute:e.commute&&e.handle.group.visible))?.handle.group ||
      BOSSES.find(b=>b.kind===id)?.h.group;
  },
  stagePosition(id){return WORLD.stageActor(id)?.position;},
  stageSpawn(id,at) {
    if(stageActors.has(id))return true;
    const info=SHOP_INFO[id],height=info?.h||(id==='erin'?5.6:4.1);
    const monsterKey=id==='bear'?'bear_calm':id;
    const image=info?SHOPIMG[id]:BIMG[monsterKey]||(id==='erin'?receptionistImg:rosannaImg);
    const key=info?.img||(BIMG[monsterKey]?monsterKey:id==='erin'?'receptionist':'rosanna');
    const art=characters.create(key,image,{height,paper:H.paper,back:'mirror'});
    const group=new H.THREE.Group(),handle={group,p:1};
    const actor={handle,art,contains:WORLD.stageBounds(),pace:0};
    if(!staffSpawn(actor,at))return false;
    group.add(art);H.scene.add(group);characters.bind(handle,art,'moving');stageActors.set(id,actor);
    return true;
  },
  stageBounds(){
    const room=WORLD.inside==='guild'?ROOM:WORLD.inside==='inn'?INN:WORLD.inside==='inn2'?INN2:WORLD.inside?.startsWith?.('room-')?ROOMS2[WORLD.inside.slice(5)]:SHOPR[WORLD.inside?.slice?.(5)];
    return room?([x,z])=>inR(room,x,z):([x,z])=>x>=TOWN.x0&&x<TOWN.x1&&z>=TOWN.z0&&z<TOWN.z1;
  },
  stageRemove(id){
    const actor=stageActors.get(id);
    if(actor){actor.handle.group.removeFromParent();characters.remove(actor.art);stageActors.delete(id);}
  },
  staffMesh(it){
    return staff.find(npc=>npc.marker===it||npc.service===it)?.handle.group;
  },
  stageReset(){
    for(const id of stageActors.keys())WORLD.stageRemove(id);
    WORLD.stageFocus=null;WORLD.stageZoom=1;WORLD.stageHero=null;WORLD.stageBear=null;WORLD.followTarget=null;
    for(const npc of staff)delete npc.handle.group.userData.aimHeading;
    if(H.hero){delete H.hero.group.userData.aimHeading;H.heroStride?.(0,0);}
  },
  stageMove(id,to,dt){
    if(!to)return true;
    const boss=id==='bear'?BOSSES.find(b=>b.kind==='bear'):null;
    if(boss&&!WORLD.stageBear)WORLD.stageBear={handle:boss.h,art:new H.THREE.Group(),contains:WORLD.stageBounds(),pace:0};
    const actor=stageActors.get(id)||staff.find(e=>e.key===id&&!e.commute)|| (boss ? WORLD.stageBear : null);
    if(id!=='hero')return !actor||walkStaff(actor,to,dt);
    const group=H.hero.group;
    if(!WORLD.stageHero||WORLD.stageHero.room!==WORLD.inside)
      WORLD.stageHero={room:WORLD.inside,handle:{group:new H.THREE.Group()},art:new H.THREE.Group(),contains:WORLD.stageBounds(),pace:0};
    const proxy=WORLD.stageHero;
    proxy.handle.group.position.copy(group.position);
    const arrived=walkStaff(proxy,to,dt),pos=proxy.handle.group.position;
    if(pos.x!==group.position.x||pos.z!==group.position.z)H.scriptHero(pos.x,pos.z);
    return arrived;
  },
  stageFace(id,target,angle){
    const actor=WORLD.stageActor(id),pos=WORLD.stagePosition(target);
    if(actor&&pos)angle=Math.atan2(pos.x-actor.position.x,pos.z-actor.position.z);
    if(actor&&Number.isFinite(angle))actor.userData.aimHeading=angle;
  },
  stageAnchor(name){
    if(name==='foodDoor')return H.spots.shopDoor_food;
    if(name==='foodApproach'){const [x,z]=H.spots.shopDoor_food;const point=[x,z+6];return staffNav.clear(point)?point:staffNav.nearby(point,staffNav.clear);}
    if(name==='bearGrass'){const b=BOSSES.find(b=>b.kind==='bear');return [b.home[0]+6,b.home[1]+4];}
    if(name==='guildEntry')return [ROOM.x,ROOM.z+ROOM.d/2-2.6];
    if(name==='innBench')return [INN.x-6,INN.z+5];
    // 旅館一樓樓梯口 → 二樓走廊 → 201 號房門口 → 房間裡（主線：露珊娜帶路）
    if(name==='dummy')return WORLD_REF.dummy?[WORLD_REF.dummy.x,WORLD_REF.dummy.z]:null;
    if(name==='innStairs')return [INN.x+1.2,INN.z-INN.d/2+0.7+3.8];
    if(name==='inn2Stairs')return H.spots.inn2;
    if(name==='door201')return H.spots.door2?.small;
    if(name==='room201')return [ROOMS2.small.x,ROOMS2.small.z+ROOMS2.small.d/2-2.6];
    if(name==='room201In')return [ROOMS2.small.x+1.6,ROOMS2.small.z+ROOMS2.small.d/2-3.4];
    if(name==='board'){const it=INTER.find(e=>e.kind==='board');return [it.x,it.z];}
    if(name==='foodInside')return [SHOPR.food.x,SHOPR.food.z+1.8];
  },
  canReachStaff(it,hp) { return staffNav.segment([hp.x,hp.z],[it.x,it.z]); },
  staffCounterReady(it) {
    const npc = staff.find((entry) => entry.service === it);
    return !npc || Math.hypot(npc.handle.group.position.x-npc.home[0],npc.handle.group.position.z-npc.home[1]) < .85;
  },
  stepStaff(minute, dt, busy, hp, talkingTo = null) {
    let waiting = null;
    WORLD.staffTargets.length = 0;
    for (const npc of staff) {
      const { key, handle, height, home, commute, marker, service } = npc;
      if (H.cinematic) continue;
      const group = handle.group, pos = group.position;
      if (commute) {
        const {start,end,home,door,meet} = commute;
        const phase = minute >= start - 28 && minute < start ? 'work'
          : minute >= end && minute < end + 35 ? 'plaza'
          : minute >= end + 35 && minute < end + 57 ? 'home' : null;
        let arrived = false;
        if (talkingTo === marker && group.visible && !WORLD.inside) {
          group.userData.watchHeading = Math.atan2(hp.x-pos.x,hp.z-pos.z);
        } else {
          if (phase !== npc.phase) {
            const wasVisible = group.visible;
            npc.phase = phase;
            npc.live = !phase ? false : wasVisible || staffSpawn(npc,phase === 'work' ? home : phase === 'plaza' ? door : meet);
          }
          group.visible = Boolean(phase && npc.live && !WORLD.inside);
          if (!group.visible) continue;
          const destination = phase === 'work' ? door : phase === 'plaza' ? meet : home;
          arrived = busy ? false : walkStaff(npc,destination,dt);
          if (arrived && phase === 'home') {
            group.visible = npc.live = false;
            continue;
          }
          group.userData.watchHeading = arrived ? (phase === 'work' ? 0 : Math.atan2(PL.x-pos.x,PL.z-pos.z)) : undefined;
        }
      } else {
        const room = key === 'erin' ? 'guild' : key === 'rosanna' ? 'inn' : 'shop-' + key;
        if (WORLD.inside !== room) continue;
        const nearService = Math.hypot(hp.x-service.x,hp.z-service.z) < 3.6;
        if (!busy) {
          if (nearService) {
            npc.working = false;
            if (!walkStaff(npc,home,dt)) waiting = {x:pos.x,y:pos.y+height,z:pos.z,key};
          } else if (npc.idle > 0) {
            npc.idle -= dt;
            npc.art.rotation.z = npc.working ? Math.sin(npc.idle * 8) * .028 : 0;
          } else if (walkStaff(npc,npc.rounds[npc.round],dt)) {
            npc.round = (npc.round+1) % npc.rounds.length;
            npc.idle = 2.7;
            npc.working = true;
          } else if (!npc.path) {
            npc.round = (npc.round+1) % npc.rounds.length;
            npc.idle = .4;
          }
        }
        if (busy) {
          npc.art.rotation.z = 0;
          npc.art.position.y = 0;
        }
        group.userData.watchHeading = nearService || talkingTo === marker ? Math.atan2(hp.x-pos.x,hp.z-pos.z)
          : npc.working && npc.idle > 0 ? Math.PI : undefined;
      }
      marker.x = pos.x; marker.z = pos.z; marker.y = pos.y + height + .65;
      WORLD.staffTargets.push(marker);
    }
    return waiting;
  },
  // the day's light from the game clock (hours 0..24): night, dawn gold, day, evening gold, dusk, night
  setTime(h) {
    if (WORLD._h !== undefined && Math.abs(h - WORLD._h) < 0.03) return; WORLD._h = h;
    const seg = [[0, 4.5, 'night', 'night'], [4.5, 6, 'night', 'golden'], [6, 8, 'golden', 'day'], [8, 16.5, 'day', 'day'], [16.5, 18.5, 'day', 'golden'], [18.5, 20, 'golden', 'dusk'], [20, 21.5, 'dusk', 'night'], [21.5, 24, 'night', 'night']];
    const [a, b, m0, m1] = seg.find(([a0, b0]) => h >= a0 && h < b0) || seg[0];
    const k = (h - a) / (b - a), s = k * k * (3 - 2 * k);
    H.mixMood(m0, m1, s);
    const nightOf = (m) => ({ night: 1, dusk: 0.5, golden: 0.15, day: 0 })[m];
    LIFE.life?.setNight(nightOf(m0) + (nightOf(m1) - nightOf(m0)) * s);
  },
};
// ---- 8. the camera follows her: always centred a little ahead of her (never left behind at the plaza), clamped to the
// built town outside and to the room inside; a door or a long jump snaps it
if (!flags.TEST) {
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.target !== H.renderer.domElement || window.__shop?.mode || window.__shop?.wheel) return;
    const hoveringUI = [...document.querySelectorAll('.pc-ui .pc-chip, .pc-ui .pc-track .t, .pc-ui .pc-spellchip, body > .hint')].some((el) => {
      const r = el.getBoundingClientRect();
      return r.width && r.height && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (hoveringUI) return;
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (!pixels) return;
    e.preventDefault();
    zoomTarget = Math.min(ZOOM.max, Math.max(ZOOM.min, zoomTarget * Math.exp(-pixels * ZOOM.rate)));
  }, { passive: false });
  const cameraRooms = { guild: [ROOM, 6], inn: [INN, 9], inn2: [INN2, 10],
    'room-small': [ROOMS2.small, 1.5], 'room-std': [ROOMS2.std, 2.5], 'room-suite': [ROOMS2.suite, 3.5],
    ...Object.fromEntries(Object.entries(SHOPR).map(([k, R]) => ['shop-' + k, [R, 2]])) };
  const T = new H.THREE.Vector3(), goal = new H.THREE.Vector3(); let ready = false;
  const PITCH = H.THREE.MathUtils.degToRad(47);
  H.setCameraController((time, dt, ctx) => {
    const hp = H.hero.group.position;
    goal.set(hp.x, 1.5 + hp.y * 0.5, hp.z - 2.5);
    if (WORLD.inside) { const [R, sx] = cameraRooms[WORLD.inside] || [ROOM, 6]; goal.x = Math.min(Math.max(goal.x, R.x - sx), R.x + sx); goal.z = Math.min(Math.max(goal.z, R.z - 2.5), R.z + 1.5); }
    else { goal.x = Math.min(Math.max(goal.x, TOWN.x0 + 8), TOWN.x1 - 8); goal.z = Math.min(Math.max(goal.z, TOWN.z0 + 6), TOWN.z1 - 8); }
    const stage=typeof WORLD.stageFocus==='string'?WORLD.stagePosition(WORLD.stageFocus):WORLD.stageFocus;
    if(stage)goal.set(stage.x??stage[0],1.8,stage.z??stage[1]);
    if (!ready || goal.distanceTo(T) > 30) { T.copy(goal); ready = true; } else T.lerp(goal, 1 - Math.exp(-dt * 4.5));
    ctx.target.copy(T);
    zoomScale += (zoomTarget - zoomScale) * (1 - Math.exp(-dt * ZOOM.damping));
    const targetDistance=(WORLD.inside?.startsWith?.('shop-')?45:WORLD.inside?VIEW_ROOM:VIEW_TOWN)/(zoomScale*(WORLD.stageZoom||1));
    const d=H.view.dist=H.view.dist+(targetDistance-H.view.dist)*(1-Math.exp(-Math.max(dt,.001)*8));
    ctx.camera.position.set(T.x, T.y + Math.sin(PITCH) * d, T.z + Math.cos(PITCH) * d); ctx.camera.lookAt(T);
    if (T.distanceTo(ctx.shadowAt) > 3) { ctx.shadowAt.copy(T); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
    ctx.setFocus(hp.x, hp.y + 1.8, hp.z);
  });
}
initGame({ H, world: WORLD, inter: INTER, bosses: BOSSES, foes: LIFE.creatures.filter(([, b]) => b !== 'pet').map(([h, b, variant]) => ({ h, kind: b === 'float' ? 'spirit' : variant === 'baby' ? 'beetle' : 'slime', variant: variant || 'blue' })), fx: LIFE.fx, swing: HERO_SWING,
  portraits: { erin: './assets/receptionist.png', hero: heroImg.src, rosanna: './assets/rosanna.png', ...Object.fromEntries(Object.entries(SHOP_INFO).map(([k, I]) => ['shop_' + k, `./assets/${I.img}.png`])) } });
// 遊戲介面也初始化完成：載入遮罩要等到這一步才撤（3D 場景好了但介面失敗時，遮罩會顯示錯誤而不是露出壞掉的畫面）
window.__gameReady = true;
