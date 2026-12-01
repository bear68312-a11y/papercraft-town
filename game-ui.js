// 紙雕小鎮「風鈴鎮」：商店、背包、裝備、戰鬥、冒險者公會（文字 RPG 對話、任務公佈欄、五種任務）
// 滑鼠左鍵：攻擊　B：背包　C：裝備欄　E：互動（攤販、門、櫃台、公佈欄、採集、調查）　Esc：關閉
// 貨幣：100 銅幣 = 1 銀幣，100 銀幣 = 1 金幣（程式裡一律以「銅幣」為單位記帳）
// 存檔放在瀏覽器 localStorage（讀不到就從頭開始）。

// ---- 物品資料（price 單位：銅幣） ---------------------------------------------------------------------------------------
// slot：可裝備的位置（weapon 武器 / offhand 副手 / head 頭部 / body 上衣 / legs 下身 / feet 鞋子 / cloak 外套 / acc 飾品）
// atk 攻擊、def 防禦、mag 魔力、hp 最大 HP；魔石是消耗品：elem 屬性、uses 新品使用次數、use 效果（不能裝備）
export const ITEMS = {
  woodSword:  { name: '木劍',     type: 'weapon', slot: 'weapon',  price: 4000,  icon: ['sword', '#c9a06a', '#8a5a34'], desc: '練習用的木製劍，新手冒險者的好夥伴。', atk: 3, range: 2.8 },
  ironSword:  { name: '鐵劍',     type: 'weapon', slot: 'weapon',  price: 16000, icon: ['sword', '#cfd6dc', '#6e4428'], desc: '鍛造扎實的鐵劍，公會推薦款。', atk: 9, range: 3.0 },
  dagger:     { name: '獵人匕首', type: 'weapon', slot: 'weapon',  price: 9000,  icon: ['dagger', '#d8dde2', '#5a3a2a'], desc: '輕巧好揮，出手特別快。', atk: 6, range: 2.5, speed: 0.6 },
  bow:        { name: '短弓',     type: 'weapon', slot: 'weapon',  price: 13000, icon: ['bow', '#a8703f', '#f3e6c8'], desc: '射出羽箭，能從遠處命中目標。', atk: 7, range: 9, ranged: true },
  staff:      { name: '星月法杖', type: 'weapon', slot: 'weapon',  price: 28000, icon: ['staff', '#7a4a78', '#7fd2d6'], desc: '揮出魔法光環，魔力越高傷害越高。', atk: 4, mag: 10, range: 4.2, magic: true },
  shield:     { name: '圓盾',     type: 'weapon', slot: 'offhand', price: 11000, icon: ['shield', '#3f7f80', '#e0b24a'], desc: '刻有小鎮紋章的木盾，裝在副手。', def: 6 },
  // 防具、服裝（暫時由武器店販售，第 4 階段起移到武器店／裁縫店）
  leatherCap:  { name: '皮革便帽', type: 'armor', slot: 'head',  price: 6000,  icon: ['helm', '#a8703f', '#6e4428'], desc: '輕便的皮帽，擋擋樹枝和小石子。', def: 2 },
  ironHelm:    { name: '鐵盔',     type: 'armor', slot: 'head',  price: 18000, icon: ['helm', '#cfd6dc', '#6a6a74'], desc: '鍛造的鐵盔，頭部的好保障。', def: 4, hp: 10 },
  clothTunic:  { name: '冒險者布衣', type: 'armor', slot: 'body', price: 8000, icon: ['shirt', '#d8c8a0', '#7a5236'], desc: '耐磨的棉麻上衣，口袋很多。', def: 2, hp: 10 },
  leatherVest: { name: '皮革胸甲', type: 'armor', slot: 'body',  price: 20000, icon: ['shirt', '#8a5a34', '#4a2e1e'], desc: '硬化皮革縫成的胸甲。', def: 5 },
  travelSkirt: { name: '旅行裙',   type: 'armor', slot: 'legs',  price: 5000,  icon: ['skirt', '#7a4a78', '#e0b24a'], desc: '方便活動的及膝裙。', def: 1, hp: 5 },
  leatherPants:{ name: '皮革長褲', type: 'armor', slot: 'legs',  price: 10000, icon: ['skirt', '#6e4428', '#a8703f'], desc: '結實的皮褲，草叢裡也不怕。', def: 3 },
  softBoots:   { name: '軟皮短靴', type: 'armor', slot: 'feet',  price: 6000,  icon: ['boots', '#a8703f', '#4a2e1e'], desc: '走一整天腳也不痠。', def: 1, hp: 5 },
  ironBoots:   { name: '鐵靴',     type: 'armor', slot: 'feet',  price: 15000, icon: ['boots', '#cfd6dc', '#5a5a64'], desc: '踢得到史萊姆也踩得住岩地。', def: 3 },
  travelCloak: { name: '旅人披風', type: 'armor', slot: 'cloak', price: 12000, icon: ['cloak', '#3f7f80', '#e0b24a'], desc: '擋風遮雨的披風，夜裡也很暖。', def: 2, hp: 10 },
  copperRing:  { name: '銅戒指',   type: 'accessory', slot: 'acc', price: 8000,  icon: ['ring', '#d08a3e', '#c8453a'], desc: '鑲了紅色小石子的戒指。', atk: 1, def: 1 },
  moonPendant: { name: '月光項鍊', type: 'accessory', slot: 'acc', price: 22000, icon: ['pendant', '#a996d0', '#f3e6c8'], desc: '月光草花瓣壓成的墜子。', mag: 3, hp: 10 },
  // 魔石（魔法消耗品）：放背包或快捷鍵使用，用完次數就消失。效果（暫定，第 6 階段會整合進七屬性魔法）：
  //   aim：按下後瞄準地面施放範圍傷害　heal：立刻回復　buff：一段時間的加持（秒，戰鬥時間）
  fireStone:  { name: '火之魔石', type: 'stone', elem: '火', uses: 5, price: 6000,  icon: ['gem', '#e0603f'], desc: '摸起來暖暖的，蘊含火焰之力。', use: { kind: 'aim', label: '火焰彈', dmg: 22, radius: 2.4, range: 12, color: '#e0603f' } },
  waterStone: { name: '水之魔石', type: 'stone', elem: '水', uses: 5, price: 6000,  icon: ['gem', '#4f9ad0'], desc: '裡面像有水波在流動。', use: { kind: 'heal', label: '治癒水流', heal: 35 } },
  windStone:  { name: '風之魔石', type: 'stone', elem: '風', uses: 5, price: 6000,  icon: ['gem', '#8fd08a'], desc: '輕輕一吹就會發出風鈴聲。', use: { kind: 'buff', label: '風之加護', buff: 'haste', secs: 15, speed: 1.3, wind: true } },
  earthStone: { name: '土之魔石', type: 'stone', elem: '土', uses: 5, price: 6000,  icon: ['gem', '#b98a4a'], desc: '沉甸甸的，大地的力量。', use: { kind: 'buff', label: '岩石護壁', buff: 'guard', secs: 15, def: 8 } },
  lightStone: { name: '光之魔石', type: 'stone', elem: '光', uses: 4, price: 15000, icon: ['gem', '#f2d36a'], desc: '在夜裡也會微微發光。', use: { kind: 'heal', label: '聖光', heal: 60, cleanse: true } },
  starStone:  { name: '星辰魔石', type: 'stone', elem: '星', uses: 3, price: 32000, icon: ['gem', '#a996d0'], desc: '傳說從天空掉下來的稀有魔石。', use: { kind: 'aim', label: '星落', dmg: 50, radius: 3.4, range: 12, color: '#a996d0' } },
  bread:      { name: '麵包',     type: 'food', price: 80,  icon: ['bread'],  desc: '剛出爐的鄉村麵包。', heal: 10 },
  apple:      { name: '蘋果',     type: 'food', price: 50,  icon: ['apple'],  desc: '又紅又脆。', heal: 6 },
  skewer:     { name: '烤肉串',   type: 'food', price: 180, icon: ['skewer'], desc: '攤販大叔的秘傳醬汁。', heal: 20 },
  cake:       { name: '蜂蜜蛋糕', type: 'food', price: 300, icon: ['cake'],   desc: '甜到讓貓耳豎起來。', heal: 25 },
  soup:       { name: '藥草湯',   type: 'food', price: 240, icon: ['soup'],   desc: '喝了全身暖洋洋，冒險前必備。', heal: 35 },
  milk:       { name: '牧場牛奶', type: 'food', price: 100, icon: ['milk'],   desc: '貓咪最喜歡的飲料。', heal: 12 },
  // 素材（魔石店收購）
  moonHerb:    { name: '月光草',   type: 'material', price: 150,  icon: ['herb'],    desc: '東邊月光草原的藥草，花瓣會發出淡淡藍光。' },
  windFeather: { name: '風靈羽',   type: 'material', price: 400,  icon: ['feather'], desc: '風精靈凝聚出的輕盈羽片，具良好導風性。' },
  flowerDew:   { name: '花香凝露', type: 'material', price: 900,  icon: ['dew'],     desc: '吸收花香氣息的微小精華，可調製香氛或治癒藥劑。' },
  windCrystal: { name: '風之結晶', type: 'material', slot: 'acc', price: 5000, icon: ['swirl'], desc: '蘊含穩定的風元素（稀有）。也能當飾品裝備。', atk: 2, mag: 5 },
  slimeGel:    { name: '史萊姆凝膠', type: 'material', price: 120,  icon: ['gel', '#6fb0f0'], desc: '藍色史萊姆的凝膠，具高黏性，可用於製作凝膠、緩衝材或魔法材料。' },
  acidGel:     { name: '酸性膠液',   type: 'material', price: 350,  icon: ['gel', '#7fe07a'], desc: '藍綠色史萊姆的膠液，含腐蝕性，需以特殊容器保存，可用於製藥或特定合成。' },
  metalGel:    { name: '金屬凝膠',   type: 'material', price: 1800, icon: ['gel', '#c8ccd4'], desc: '白鐵色史萊姆的凝膠（稀有），含少量金屬成分，可用於高級鍛造或魔導裝置。' },
  restTicket:  { name: '綿羊亭休息券', type: 'ticket', price: 0, icon: ['ticket'], desc: '露珊娜手寫的休息券。可以在旅館免費休息 3 小時（小單人房或標準房）。' },
  // 糞甲蟲寶的素材
  babyShell:   { name: '糞甲蟲甲殼',   type: 'material', price: 3000,   icon: ['shell', '#c8453a'], desc: '鮮紅色、耐熱的小甲殼，可用於防具製作。' },
  stinkBall:   { name: '臭彈核心',     type: 'material', price: 5000,   icon: ['blob', '#e0a03a'], desc: '可提煉成驅獸劑或高效肥料。……味道很重。' },
  richSoil:    { name: '肥沃糞土',     type: 'material', price: 1500,   icon: ['blob', '#6a4a28'], desc: '高級農業肥料，能讓作物長得又快又好。' },
  // 迷夢熊（森林的頭目）
  bearPelt:    { name: '迷夢熊毛皮',   type: 'material', price: 60000,  icon: ['pelt', '#8a4a3a'], desc: '蓬鬆又溫暖的毛皮，做成被子能讓人一覺到天亮。' },
  bearClaw:    { name: '迷夢熊利爪',   type: 'material', price: 40000,  icon: ['claw', '#efe2c4'], desc: '能斬斷大樹的利爪，可用於武器鍛造。' },
  bearPaw:     { name: '迷夢熊的肉球', type: 'material', price: 150000, icon: ['blob', '#f2a6b0'], desc: '（稀有）軟綿綿的肉球。收藏家願意出高價。' },
  // 霸甲蟲王（平原的頭目）
  kingArmor:   { name: '霸甲蟲硬甲',   type: 'material', price: 160000, icon: ['shell', '#a8322a'], desc: '高耐熱、高防禦的硬甲，頂級防具素材。' },
  cannonPart:  { name: '炮管殘件',     type: 'material', price: 240000, icon: ['pipe', '#5a4a40'], desc: '可用於製作火器或機械的炮管碎片。' },
  stinkCore:   { name: '濃縮臭彈核',   type: 'material', price: 80000,  icon: ['blob', '#f2b84a'], desc: '具強烈臭氣與燃性，特殊調合材料。' },
  // 紫霆蛛后（礦坑的頭目）
  spiderSilk:  { name: '帶電蛛絲',     type: 'material', price: 100000, icon: ['coil', '#a996d0'], desc: '高導電性的蛛絲，魔法材料。' },
  thunderCore: { name: '雷絲晶核',     type: 'material', price: 300000, icon: ['gem', '#9a6ad8'], desc: '穩定的電能結晶，可用於魔導裝置。' },
  spiderEgg:   { name: '紫霆蛛卵',     type: 'material', price: 1000000, icon: ['egg', '#a888d8'], desc: '（稀有）高價收購品，傳說可以孵化成幼蛛……需特殊處理。' },
};
// 經濟調整：武器、魔石 ×5，素材依稀有度重新定價（頭目素材價值最高，讓冒險者也住得起旅館）
for (const it of Object.values(ITEMS)) if (it.type === 'weapon' || it.type === 'stone') it.price *= 5;
Object.assign(ITEMS.moonHerb, { price: 600 }); Object.assign(ITEMS.windFeather, { price: 2000 }); Object.assign(ITEMS.flowerDew, { price: 4000 }); Object.assign(ITEMS.windCrystal, { price: 20000 });
Object.assign(ITEMS.slimeGel, { price: 500 }); Object.assign(ITEMS.acidGel, { price: 1500 }); Object.assign(ITEMS.metalGel, { price: 8000 });

// ---- 旅館「綿羊亭」：房型、租法、浮動價格 -------------------------------------------------------------------------------
// 定價基準：標準房月租 30 天 = 400 金幣（＝每天約 13.3 金幣）。日租沒有長租折扣，約月租日均的 1.35 倍 ≈ 18 金幣；
// 休息 3 小時約日租的 28% ≈ 5 金幣。房型倍率：閣樓小單人房 ×0.6、標準房 ×1、星空景觀套房 ×1.8
const ROOM_TIERS = [
  { id: 'small', name: '閣樓小單人房', mult: 0.6, desc: '屋頂下的小房間，天花板斜斜的，有一扇圓窗。' },
  { id: 'std',   name: '標準房',       mult: 1.0, desc: '有一張大床和書桌，床單每天都有曬太陽。' },
  { id: 'suite', name: '星空景觀套房', mult: 1.8, desc: '二樓最裡面的房間，天窗可以看到星星，還有暖爐。' },
];
const STAY_TYPES = [
  { id: 'rest',  name: '休息 3 小時', base: 50000 },
  { id: 'day',   name: '住宿一晚（隔天 12:00 退房）', base: 180000 },
  { id: 'month', name: '月租 30 天', base: 4000000 },
];
// 浮動：節慶、週末、淡季、每天的行情，以及入住的時間（深夜臨時入住比較貴，清晨、午後比較便宜）。月租只受一半的節慶影響
function innEvents(day) {
  const dom = ((day - 1) % 30) + 1, dow = (day - 1) % 7, out = [];
  if (dom >= 10 && dom <= 12) out.push(['風鈴祭（旅客湧入）', 0.4]);
  else if (dom === 20) out.push(['月光祭', 0.25]);
  else if (dom === 1) out.push(['新月市集', 0.1]);
  if (dow === 5 || dow === 6) out.push(['週末', 0.15]);
  const r = qrng(day * 2654435761 + 99);
  if (!out.length && r() < 0.25) out.push(['淡季優惠', -0.15]);
  out.push(['今日行情', Math.round((r() - 0.5) * 12) / 100]);
  return out;
}
const festivalOf = (day) => innEvents(day).find(([n]) => /祭|市集/.test(n));
function innPrice(tierId, typeId, day, min) {
  const tier = ROOM_TIERS.find((t) => t.id === tierId), type = STAY_TYPES.find((t) => t.id === typeId);
  let adj = innEvents(day).filter(([, v]) => v);
  if (typeId === 'month') adj = adj.filter(([n]) => n !== '今日行情').map(([n, v]) => [n + '（月租減半計）', v / 2]);
  else {
    if (min >= 22 * 60 || min < 4 * 60) adj.push(['深夜臨時入住', 0.3]);
    else if (min < 7 * 60) adj.push(['清晨入住優惠', -0.1]);
    else if (typeId === 'rest' && min >= 13 * 60 && min < 16 * 60) adj.push(['午後空房多', -0.1]);
  }
  const k = 1 + adj.reduce((s, [, v]) => s + v, 0);
  const raw = type.base * tier.mult * k, unit = typeId === 'rest' ? 1000 : 10000;   // 休息算到 10 銀幣，其他算到 1 金幣
  return { price: Math.max(unit, Math.round(raw / unit) * unit), base: Math.round(type.base * tier.mult), adj };
}
// 露珊娜的旅館委託（每天 2 件，從這 6 種裡抽）
const INN_NAMES = ['瑪莉', '湯瑪斯', '艾德溫', '小蕾', '葛瑞塔', '巴尼', '佩托拉', '奧斯卡'];
const INN_JOB_TPL = {
  beds:      () => ({ title: '整理客房', desc: '二樓三間客房（201、202、203）的被子都亂亂的……請、請上樓幫我把床鋪整理好。', goal: { steps: ['b-small', 'b-std', 'b-suite'] }, reward: { money: 10000 } }),
  sheets:    (r) => { const t = pickOf(r, ROOM_TIERS); const no = { small: '201', std: '202', suite: '203' }[t.id];
    return { title: `清洗床單（${no} 號房）`, desc: `請上二樓到 ${no} 號房（${t.name}）把床單拆下來，拿到旅館外面西邊的洗衣桶洗乾淨，再晾到旁邊的曬衣架上。`, goal: { steps: ['strip', 'wash', 'hang'], room: t.id }, reward: { money: 15000, items: ['restTicket'] } }; },
  towels:    () => ({ title: '摺毛巾', desc: '籃子裡的毛巾要照著步驟摺好，一共 4 條。……摺成三折最好看喔。', goal: { towels: 4 }, reward: { money: 8000 } }),
  register:  (r) => { const lines = [], d0 = intIn(r, 2, 20);
    const a = pickOf(r, INN_NAMES), n1 = intIn(r, 2, 6); lines.push({ text: `旅客 ${a}：第 ${d0} 天入住，住 ${n1} 晚，退房是第幾天`, unit: '天', ans: d0 + n1 });
    const room = pickOf(r, [101, 102, 103, 201, 202]), n2 = intIn(r, 2, 5), p = pickOf(r, [80, 120, 180]); lines.push({ text: `${room} 號房：住 ${n2} 晚 × 每晚 ${p} 銀幣，合計`, unit: '銀幣', ans: n2 * p });
    const c = intIn(r, 5, 12), i = intIn(r, 2, 6), o = intIn(r, 1, Math.min(4, c)); lines.push({ text: `原本住了 ${c} 位旅客，今天有 ${i} 位入住、${o} 位退房，現在住幾位`, unit: '位', ans: c + i - o });
    return { title: '登記住宿名單', desc: '幫我把今天的住宿名冊算好、寫上去……我、我算數有點慢……', goal: { docs: 3, sheet: lines, sheetTitle: '綿羊亭　住宿名冊' }, reward: { money: 12000 } }; },
  lost:      () => ({ title: '整理遺失物品', desc: '客人忘記帶走的東西掉在大廳各處……請撿起來，放進櫃台旁的失物招領箱。', goal: { steps: ['L0', 'L1', 'L2', 'L3', 'box'] }, reward: { money: 10000, items: ['restTicket'] } }),
  breakfast: () => ({ title: '協助準備早餐', desc: '早上 5 點到 10 點之間到廚房的爐灶：把吐司放上烤架、雞蛋打在煎台上，顧好火候別烤焦煎焦，做出三份「吐司＋荷包蛋」的早餐。', goal: { plates: 3 }, reward: { money: 13000, items: ['bread', 'milk'] } }),
};
const innJobsFor = (day) => { const r = qrng(day * 6151 + 3), keys = Object.keys(INN_JOB_TPL).map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(([, k]) => k);
  return keys.map((k, i) => ({ id: `inn-${k}-${day}`, tpl: 'inn-' + k, day, inn: true, type: '旅館', client: '綿羊亭 露珊娜', ...INN_JOB_TPL[k](qrng(day * 31 + i * 7 + 5)) })); };
const TRUST_LV = (t) => (t >= 60 ? 3 : t >= 30 ? 2 : t >= 10 ? 1 : 0);
const TRUST_NAME = ['陌生', '有點熟', '熟悉', '信任'];
// 魔物資料：史萊姆族群三種型態（依設定圖）與小型風精靈。lv 等級範圍、hp/atk 為 Lv1 的數值（每升一級 +15%）
// shot：牠們的攻擊（蓄力後射出），effect：命中後的附加效果
export const FOES = {
  blue:   { name: '藍色史萊姆',   lv: [1, 3], hp: 14, atk: 4, shot: '黏液水彈', color: '#6fb0f0', effect: 'slow',   speed: 8,  range: 7, money: [300, 700],  drops: [['slimeGel', 0.6]], y: 1.6 },
  teal:   { name: '藍綠色史萊姆', lv: [2, 4], hp: 22, atk: 5, shot: '酸液彈',   color: '#7fe07a', effect: 'acid',   speed: 9,  range: 7.5, money: [600, 1200], drops: [['acidGel', 0.45], ['slimeGel', 0.3]], y: 1.6 },
  metal:  { name: '白鐵色史萊姆', lv: [3, 5], hp: 34, atk: 6, shot: '水銀彈',   color: '#c8ccd4', effect: 'poison', speed: 10, range: 8, money: [1500, 3000], drops: [['metalGel', 0.3], ['slimeGel', 0.35]], y: 1.8 },
  spirit: { name: '小型風精靈',   lv: [1, 5], hp: 30, atk: 4, shot: '風之漩渦', color: '#d6e2ff', effect: 'none',   speed: 11, range: 9, money: [1000, 2500], drops: [['windFeather', 0.7], ['flowerDew', 0.3], ['windCrystal', 0.1]], y: 3.2 },
  baby:   { name: '糞甲蟲寶',     lv: [2, 4], hp: 20, atk: 5, shot: '臭彈',     color: '#8a6a3a', effect: 'stink',  speed: 8,  range: 7, money: [800, 1600], drops: [['babyShell', 0.5], ['stinkBall', 0.35], ['richSoil', 0.4]], y: 1.5 },
};
// 頭目（BOSS）：數值、攻擊與素材（依設定圖）。hp 為滿血（再乘 BOSS_HP_MUL），money 單位銅幣，respawnGM 為遊戲分鐘
// 血量依現有傷害估算（中期劍類每下約 14～18）：迷夢熊約 50 下、紫霆蛛后約 80 下、霸甲蟲王約 100 下（暫定，見 UPDATE_DECISIONS.md）
const BOSS_HP_MUL = 1;
const BOSS_DEF = {
  bear:   { name: '迷夢熊', rank: 'A', area: '迷夢森林', hp: 900, money: [120000, 180000], drops: [['bearPelt', 1], ['bearClaw', 0.7], ['bearPaw', 0.2]], y: 7.4, respawnGM: 120,
    // 普通（熟睡）與爆走兩種狀態分開管理：熟睡時偷襲傷害較高、不會攻擊；爆走後才會移動與出手
    states: { calm: { takenMul: 1.25 }, rage: { takenMul: 1, speed: 3.8, claw: 18, dirt: 9 } },
    lore: '喜愛睡眠、性情溫和的森林熊型魔物。睡眠受到干擾或領域遭到入侵，便會進入極具破壞性的爆走狀態。' },
  king:   { name: '霸甲蟲王', rank: 'S', area: '甲蟲平原', hp: 1800, money: [300000, 450000], drops: [['kingArmor', 1], ['cannonPart', 0.6], ['stinkCore', 0.8]], y: 5.4, respawnGM: 144,
    lore: '糞甲蟲寶群體的首領。背負大型加農炮台，能連續發射火土糞球進行大範圍壓制，命中後會附加「惡臭」。' },
  spider: { name: '紫霆蛛后', rank: 'B', area: '紫晶礦坑', hp: 1400, money: [225000, 375000], drops: [['spiderSilk', 1], ['thunderCore', 0.6], ['spiderEgg', 0.15]], y: 5.0, respawnGM: 132,
    lore: '統領迷宮深處的巨大蜘蛛型魔物。能放出帶電的蛛網，造成束縛與麻痺。對風屬性攻擊較為敏感。' },
};
const EFFECT_TEXT = { slow: '被黏液黏住了，腳步變慢！', acid: '酸液腐蝕！', poison: '中毒了！', stink: '好臭……！沾上「惡臭」了', none: '' };
export const SHOPS = {
  weapon: { name: '武器店', keeper: '鐵匠阿德', hello: '歡迎！要找趁手的傢伙嗎？防具也有喔。', stock: ['woodSword', 'ironSword', 'dagger', 'bow', 'staff', 'shield', 'leatherCap', 'ironHelm', 'clothTunic', 'leatherVest', 'travelSkirt', 'leatherPants', 'softBoots', 'ironBoots', 'travelCloak'], buys: ['weapon', 'armor'] },
  stone:  { name: '魔石店', keeper: '占星師露米', hello: '魔石會選擇它的主人喔。素材我也收～', stock: ['fireStone', 'waterStone', 'windStone', 'earthStone', 'lightStone', 'starStone', 'copperRing', 'moonPendant'], buys: ['stone', 'material', 'accessory'] },
  food:   { name: '食品店', keeper: '麵包師朵朵', hello: '今天的麵包剛出爐！',         stock: ['bread', 'apple', 'skewer', 'cake', 'soup', 'milk'], buys: ['food'] },
};
const TYPE_NAME = { weapon: '武器', armor: '防具／服裝', accessory: '飾品', stone: '魔石', food: '食品', material: '素材', quest: '任務道具', ticket: '票券' };
// 九個裝備位置：[存檔用的鍵, 顯示名稱, 可以放的 slot 種類]
const GEAR = [['head', '頭部', 'head'], ['body', '上衣', 'body'], ['legs', '下身', 'legs'], ['feet', '鞋子', 'feet'], ['cloak', '外套', 'cloak'],
  ['weapon', '武器', 'weapon'], ['offhand', '副手', 'offhand'], ['acc1', '飾品 1', 'acc'], ['acc2', '飾品 2', 'acc']];
const GEAR_KEYS = GEAR.map(([k]) => k), STAT_KEYS = ['atk', 'def', 'mag', 'hp'];
const SLOT_NAME = { weapon: '武器', offhand: '副手', head: '頭部', body: '上衣', legs: '下身', feet: '鞋子', cloak: '外套', acc: '飾品' };
// 品質（製作系統產出；商店商品一律「標準」）：數值倍率（暫定）
const QUALITY = { 優良: 1.15, 標準: 1, 普通: 0.9, 瑕疵: 0.75 };
// 背包分類
const BAG_TABS = [['all', '全部'], ['weapon', '武器'], ['armor', '防具／服裝'], ['acc', '飾品'], ['stone', '魔石'], ['material', '素材'], ['food', '食品'], ['quest', '任務道具'], ['other', '其他']];
const tabOf = (it) => (it.slot === 'weapon' || it.slot === 'offhand' ? 'weapon' : ['head', 'body', 'legs', 'feet', 'cloak'].includes(it.slot) ? 'armor' : it.type === 'accessory' ? 'acc'
  : it.type === 'stone' ? 'stone' : it.type === 'material' ? 'material' : it.type === 'food' ? 'food' : it.type === 'quest' ? 'quest' : 'other');
const SLOTS = 24, SELL_RATE = 0.5, BASE = { atk: 2, def: 1, mag: 0, hp: 100 };

// ---- 貨幣 -----------------------------------------------------------------------------------------------------------
const split = (c) => [Math.floor(c / 10000), Math.floor((c % 10000) / 100), c % 100];
export const moneyText = (c) => { const [g, s, b] = split(Math.max(0, Math.round(c))); const p = []; if (g) p.push(`${g} 金幣`); if (s) p.push(`${s} 銀幣`); if (b || !p.length) p.push(`${b} 銅幣`); return p.join(' '); };
const moneyHTML = (c) => { const [g, s, b] = split(Math.max(0, Math.round(c))); return `<span class="pc-money">${g ? `<span><i class="cg"></i>${g}</span>` : ''}${s ? `<span><i class="cs"></i>${s}</span>` : ''}${b || (!g && !s) ? `<span><i class="cc"></i>${b}</span>` : ''}</span>`; };

// ---- 任務 -----------------------------------------------------------------------------------------------------------
const QTYPE = { 討伐: '#b4523c', 採集: '#5f8a4a', 勞動: '#a8703f', 文書處理: '#4c5996', 調查: '#7a4a78', 旅館: '#7a8fb8', 交付: '#8a6a2a' };
// 任務範本：每天（遊戲時間）用當天的種子抽出公佈欄上的委託，數量和報酬每天不同
const qrng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pickOf = (r, a) => a[Math.floor(r() * a.length)];
const intIn = (r, a, b) => a + Math.floor(r() * (b - a + 1));
// 帳簿上的一行：text（題目）、unit（答案的單位）、ans（正確答案，整數）
const LEDGER_LINES = [
  (r) => { const it = pickOf(r, [['麵包', 80], ['蘋果', 50], ['牧場牛奶', 100], ['烤肉串', 180], ['藥草湯', 240]]), q = intIn(r, 3, 14); return { text: `${it[0]} ${q} 份 × 每份 ${it[1]} 銅幣，合計`, unit: '銅幣', ans: q * it[1] }; },
  (r) => { const a = intIn(r, 1, 9), b = intIn(r, 1, 19) * 5; return { text: `收入 ${a} 銀幣 ${b} 銅幣，全部換算成銅幣`, unit: '銅幣', ans: a * 100 + b }; },
  (r) => { const g = intIn(r, 1, 4), s = intIn(r, 0, 9) * 10, x = intIn(r, 1, 9) * 5; return { text: `錢袋裡有 ${g} 金幣 ${s} 銀幣，付掉 ${x} 銀幣後，全部換算成銀幣還剩多少`, unit: '銀幣', ans: g * 100 + s - x }; },
  (r) => { const it = pickOf(r, [['木劍', 40], ['獵人匕首', 90], ['圓盾', 110], ['短弓', 130]]), q = intIn(r, 2, 6); return { text: `武器店進貨 ${it[0]} ${q} 把 × 每把 ${it[1]} 銀幣`, unit: '銀幣', ans: q * it[1] }; },
  (r) => { const a = intIn(r, 12, 98) * 5, b = intIn(r, 12, 98) * 5, c = intIn(r, 4, 40) * 5; return { text: `今日營收 ${a} 銅幣 ＋ ${b} 銅幣 ＋ ${c} 銅幣`, unit: '銅幣', ans: a + b + c }; },
  (r) => { const s = intIn(r, 2, 9) * 50; return { text: `${s * 100} 銅幣換算成銀幣`, unit: '銀幣', ans: s }; },
];
const QUEST_TPL = {
  slime:   (r) => { const n = intIn(r, 3, 6), who = pickOf(r, ['東邊農夫 漢斯', '牧場主人 瑪莎', '麵包師 朵朵']); return { type: '討伐', title: '史萊姆討伐', client: who, desc: `史萊姆跑進田裡啃蔬菜了，請擊倒 ${n} 隻（任何顏色都算）。`, goal: { kill: 'slime', n }, reward: { money: n * 2000 + intIn(r, 0, 4) * 500 } }; },
  teal:    (r) => { const n = intIn(r, 2, 3); return { type: '討伐', title: '酸液史萊姆討伐', client: '藥師 莉莉', desc: `東邊草原的藍綠色史萊姆把藥草田腐蝕了，請擊倒 ${n} 隻。`, goal: { kill: 'slime', variant: 'teal', n }, reward: { money: n * 5000 + 2000 } }; },
  metal:   (r) => { const n = intIn(r, 1, 2); return { type: '討伐', title: '白鐵色史萊姆討伐', client: '鐵匠 阿德', desc: `西邊森林風之祠附近出現了白鐵色史萊姆，水銀彈有毒，請小心擊倒 ${n} 隻。`, goal: { kill: 'slime', variant: 'metal', n }, reward: { money: n * 15000 + 10000 } }; },
  spirit:  (r) => { const n = intIn(r, 1, 3); return { type: '討伐', title: '讓風精靈安分一點', client: '廣場的攤販們', desc: `廣場上的小型風精靈惡作劇太過頭了，請擊退 ${n} 隻讓牠們冷靜一下。`, goal: { kill: 'spirit', n }, reward: { money: n * 8000 } }; },
  herb:    (r) => { const n = intIn(r, 2, 5); return { type: '採集', title: '月光草採集', client: '藥師 莉莉', desc: `到東邊的月光草原採集 ${n} 株月光草。`, goal: { item: 'moonHerb', n }, reward: { money: n * 2500, items: r() < 0.5 ? ['soup'] : [] } }; },
  feather: (r) => { const n = intIn(r, 1, 3); return { type: '採集', title: '風靈羽收集', client: '魔石店 露米', desc: `想做新的風鈴，需要 ${n} 片風靈羽（擊退風精靈時有機會掉落）。`, goal: { item: 'windFeather', n }, reward: { money: n * 12000 } }; },
  gel:     (r) => { const n = intIn(r, 2, 4); return { type: '採集', title: '史萊姆凝膠收購', client: '雜貨商 湯姆', desc: `做緩衝材要用，收購 ${n} 團史萊姆凝膠。`, goal: { item: 'slimeGel', n }, reward: { money: n * 3000 } }; },
  acid:    (r) => { const n = intIn(r, 1, 2); return { type: '採集', title: '酸性膠液收購', client: '藥師 莉莉', desc: `製藥需要 ${n} 份酸性膠液（藍綠色史萊姆身上才有）。`, goal: { item: 'acidGel', n }, reward: { money: n * 8000 } }; },
  clean:   (r) => { const all = [0, 1, 2, 3], piles = all.filter(() => r() < 0.85); if (piles.length < 3) piles.splice(0, piles.length, 0, 1, 2); return { type: '勞動', title: '公會大掃除', client: '冒險者公會', desc: `公會大廳的地板上有 ${piles.length} 處灰塵堆，請打掃乾淨。`, goal: { clean: piles.length, piles }, reward: { money: 3000 * piles.length + 2000, items: ['bread', 'milk'] } }; },
  docs:    (r) => { const k = intIn(r, 3, 4), order = LEDGER_LINES.map((f, i) => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map(([, i]) => i); return { type: '文書處理', title: '帳簿整理', client: '冒險者公會', desc: `核對今天的帳目（共 ${k} 筆）。接下後先到櫃台找艾琳報到，再到大廳左邊的桌子用計算機算好、把答案寫在帳簿上。`, goal: { docs: k, sheet: order.map((i) => LEDGER_LINES[i](r)) }, reward: { money: 5000 * k } }; },
  beetles: (r) => { const n = intIn(r, 3, 5); return { type: '討伐', title: '糞甲蟲寶驅除', client: '西部農會', desc: `甲蟲平原的糞甲蟲寶在田邊亂丟臭彈，農夫們都不敢下田了。請擊倒 ${n} 隻。（小心惡臭！）`, goal: { kill: 'beetle', n }, reward: { money: n * 4000 } }; },
  // 頭目討伐（高危險・高報酬）與頭目素材收購：不是每天都有
  boss_bear:   () => ({ type: '討伐', boss: true, minRank: 'E', title: '【頭目】迷夢熊討伐', client: '伐木工頭 葛倫', desc: '伐木工不小心吵醒了迷夢熊，牠爆走後在森林裡橫衝直撞，伐木場被毀了一半！請到村子西邊的迷夢森林擊倒牠。（危險度 A）', goal: { kill: 'bear', n: 1 }, reward: { money: 600000 } }),
  boss_king:   () => ({ type: '討伐', boss: true, minRank: 'C', title: '【頭目】霸甲蟲王討伐', client: '西部農會 會長 瑪格麗特', desc: '霸甲蟲王的群體逼近西邊的麥田，炮擊把整片田都燒焦了……再這樣下去今年就沒有收成了！（危險度 S）', goal: { kill: 'king', n: 1 }, reward: { money: 1500000, items: ['starStone'] } }),
  boss_spider: () => ({ type: '討伐', boss: true, minRank: 'D', title: '【頭目】紫晶礦坑解封', client: '礦工頭 布魯諾', desc: '紫晶礦坑深處出現了紫霆蛛后，整條坑道被電網封住，礦工們進不去。請擊倒牠讓礦坑重新開工。（危險度 B・弱點：風屬性）', goal: { kill: 'spider', n: 1 }, reward: { money: 1100000 } }),
  mat_pelt:    () => ({ type: '交付', title: '迷夢熊毛皮收購', client: '綿羊亭 露珊娜', desc: '想、想幫客人做一條特別暖的被子……需要 1 張迷夢熊毛皮……（小聲）', goal: { item: 'bearPelt', n: 1 }, reward: { money: 200000, items: ['restTicket'] } }),
  mat_silk:    () => ({ type: '交付', title: '帶電蛛絲收購', client: '魔導工坊 艾德溫', desc: '研究導電魔導線，需要 2 捆帶電蛛絲（紫霆蛛后的素材）。', goal: { item: 'spiderSilk', n: 2 }, reward: { money: 350000 } }),
  mat_armor:   () => ({ type: '交付', title: '霸甲蟲硬甲收購', client: '鐵匠 阿德', desc: '想打一面擋得住炮擊的盾，需要 1 片霸甲蟲硬甲。', goal: { item: 'kingArmor', n: 1 }, reward: { money: 400000 } }),
  mat_shell:   () => ({ type: '交付', title: '糞甲蟲甲殼收購', client: '防具店學徒 莉亞', desc: '練習做防具，需要 3 片糞甲蟲甲殼（甲蟲平原的糞甲蟲寶身上有）。', goal: { item: 'babyShell', n: 3 }, reward: { money: 25000 } }),
  invest:  () => ({ type: '調查', title: '廣場的異變', client: '風鈴鎮 鎮長', desc: '最近廣場常颳起怪風。請調查廣場上 3 處可疑的地方（魔法陣、攤位、路燈），再回櫃台報告。', goal: { clues: ['circle', 'awning', 'lamp'] }, reward: { money: 150000, items: ['lightStone'] }, once: true }),
};
const RANKS = [['F', 0], ['E', 2], ['D', 5], ['C', 9], ['B', 14], ['A', 20]];
const rankOf = (pts) => RANKS.filter(([, p]) => pts >= p).pop()[0];
const rankIdx = (r) => RANKS.findIndex(([k]) => k === r);
const MAX_ACTIVE = 3;

// ==== 集中設定（數值平衡都改這裡；標「暫定」的見 UPDATE_DECISIONS.md） ==========================================
// 世界時間（全遊戲唯一的時鐘）：現實 2 小時＝遊戲 24 小時，倍率 12（現實 1 秒＝遊戲 12 秒，現實 5 秒＝遊戲 1 分鐘）
const TIME = { realSecondsPerDay: 7200, gameSecondsPerDay: 86400, multiplier: 12 };
const GAME_MIN_PER_SEC = TIME.multiplier / 60;
// 營業時間（遊戲分鐘）；打烊前提醒（遊戲分鐘）
const HOURS = { guild: [9 * 60, 22 * 60], food: [5 * 60, 19 * 60], weapon: [9 * 60, 22 * 60], magic: [11 * 60, 23 * 60], tailor: [10 * 60, 21 * 60], inn: [0, 24 * 60] };
const CLOSING_WARN = [30, 10];
const GUILD_OPEN = HOURS.guild[0], GUILD_CLOSE = HOURS.guild[1];
// 魔物、素材重生（遊戲分鐘，跟世界時鐘走：睡覺跳過時間也會重生）
const RESPAWN_GM = { slime: 5, beetle: 5, spirit: 8, herb: 9 };
// 死亡懲罰與復活（暫定，溫和）
const DEATH = {
  moneyPct: 0.05, moneyCap: 50000,          // 損失持有金錢 5%，最多 5 金幣
  matMaxPrice: 10000,                       // 只會掉「普通」素材（單價 1 金以下；頭目素材、任務道具、裝備都不會掉）
  matStacks: 2, matPct: 0.25,               // 最多 2 種素材，各損失約 1/4（至少 1 個）
  reviveHpPct: 0.6, safeSeconds: 6,         // 復活 HP 60%，復活後 6 秒無敵
};
const TOWNS = { 風鈴鎮: { revive: 'town', label: '風鈴鎮 冒險者公會前' } };   // 復活點（之後新增城鎮就加在這裡）
const DEFAULT_TOWN = '風鈴鎮', TOWN_EDGE_X = -50;

// 公會任務池：依冒險者等級（minRank）與權重（weight）每天抽一次，抽好的公佈欄存進存檔，不會因重開或重整而重抽
const QUEST_POOL = {
  討伐: { n: 2, list: [['slime', 5], ['teal', 3], ['metal', 2, 'E'], ['spirit', 3], ['beetles', 3]] },
  採集: { n: 2, list: [['herb', 5], ['feather', 3], ['gel', 4], ['acid', 3]] },
  勞動: { n: 1, list: [['clean', 1]] },
  文書處理: { n: 1, list: [['docs', 1]] },
  頭目: { chance: 0.6, n: 1, list: [['boss_bear', 4, 'E'], ['boss_spider', 3, 'D'], ['boss_king', 2, 'C']] },
  交付: { chance: 0.55, n: 1, list: [['mat_shell', 4], ['mat_pelt', 3, 'E'], ['mat_silk', 2, 'D'], ['mat_armor', 2, 'C']] },
};
// 今天的公佈欄（用日期當種子，同一天永遠抽出同一份）；調查委託還沒完成過才會貼
function postingsFor(day, doneOnce = {}, rank = 'F') {
  const r = qrng(day * 7919 + 17), list = [];
  const pick = ({ n, list: opts }) => {
    const pool = opts.filter(([, , min]) => !min || rankIdx(rank) >= rankIdx(min)).map(([k, w]) => [k, w]);
    for (let i = 0; i < n && pool.length; i++) {
      let t = r() * pool.reduce((s, [, w]) => s + w, 0), j = 0;
      while (j < pool.length - 1 && (t -= pool[j][1]) > 0) j++;
      list.push(pool.splice(j, 1)[0][0]);
    }
  };
  for (const [cat, g] of Object.entries(QUEST_POOL)) { if (g.chance !== undefined ? r() < g.chance : true) pick(g); void cat; }
  if (!doneOnce.invest) list.push('invest');
  return list.map((tpl, i) => ({ id: `${tpl}-${day}-${i}`, tpl, day, ...QUEST_TPL[tpl](qrng(day * 104729 + i * 31 + 7)) }));
}
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const CLUES = {
  circle: '地上的魔法陣光紋被吹得歪歪扭扭，像是有什麼小東西在上面轉圈圈玩耍過。',
  awning: '遮棚的縫隙裡卡著幾片半透明、閃閃發亮的羽毛……這是風靈羽？',
  lamp: '路燈下掛著的玻璃風鈴叮噹作響，四周飄著淡淡的花香。風精靈好像很喜歡這裡。',
  shrine: '古老的石碑上刻著：「風鈴響處，風之子嬉遊。勿以刃驚之，以花香待之。」',
};

// ---- 紙片風格的小圖示（SVG，深棕切邊 + 亮面） ----------------------------------------------------------------------
const INK = '#3a2412';
function iconSVG(item) {
  const [kind, a = '#ccc', b = '#888'] = item.icon;
  const s = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const hi = 'fill="rgba(255,246,226,.55)"';
  const body = {
    sword: `<path d="M34 6 L40 8 L42 14 L20 34 L14 28 Z" fill="${a}" ${s}/><path d="M36 9 L39 10 L19 30 L17 28 Z" ${hi}/><path d="M10 26 L22 38 L19 41 L7 29 Z" fill="#e0b24a" ${s}/><path d="M14 34 L8 40 L10 42 L16 36 Z" fill="${b}" ${s}/><circle cx="7" cy="42" r="3" fill="#e0b24a" ${s}/>`,
    dagger: `<path d="M30 10 L38 10 L38 18 L22 32 L16 26 Z" fill="${a}" ${s}/><path d="M32 12 L36 12 L21 28 L19 26 Z" ${hi}/><path d="M12 24 L24 36 L21 39 L9 27 Z" fill="#8a5a34" ${s}/><path d="M15 33 L9 39 L11 41 L17 35 Z" fill="${b}" ${s}/>`,
    bow: `<path d="M12 6 Q44 24 12 42" fill="none" stroke="${INK}" stroke-width="7"/><path d="M12 6 Q44 24 12 42" fill="none" stroke="${a}" stroke-width="4"/><path d="M12 6 L12 42" stroke="${b}" stroke-width="1.6"/><path d="M8 24 L40 24" ${s} /><path d="M36 20 L42 24 L36 28 Z" fill="#cfd6dc" ${s}/><path d="M8 21 L12 24 L8 27" fill="#e0603f" ${s}/>`,
    staff: `<path d="M14 44 L30 14" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M14 44 L30 14" stroke="${a}" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="11" r="8" fill="#e0b24a" ${s}/><path d="M33 4 L38 11 L33 18 L28 11 Z" fill="${b}" ${s}/><path d="M33 6 L35 11 L33 11 Z" ${hi}/>`,
    shield: `<path d="M24 5 L41 11 Q41 32 24 43 Q7 32 7 11 Z" fill="${a}" ${s}/><path d="M24 11 L35 15 Q35 29 24 37 Q13 29 13 15 Z" fill="none" stroke="${b}" stroke-width="2.5"/><circle cx="24" cy="22" r="4" fill="${b}" ${s}/><path d="M11 13 L22 9 L20 13 L12 17 Z" ${hi}/>`,
    helm: `<path d="M8 32 Q8 10 24 9 Q40 10 40 32 Z" fill="${a}" ${s}/><path d="M6 32 L42 32 L42 37 L6 37 Z" fill="${b}" ${s}/><path d="M24 9 L24 32" stroke="${INK}" stroke-width="1.6"/><path d="M12 28 Q12 15 22 13 L16 26 Z" ${hi}/>`,
    shirt: `<path d="M16 7 L24 11 L32 7 L42 14 L37 22 L33 19 L33 42 L15 42 L15 19 L11 22 L6 14 Z" fill="${a}" ${s}/><path d="M24 11 L24 42" stroke="${b}" stroke-width="2"/><circle cx="24" cy="19" r="1.6" fill="${b}"/><circle cx="24" cy="27" r="1.6" fill="${b}"/><path d="M17 20 L20 13 L22 15 L18 30 Z" ${hi}/>`,
    skirt: `<path d="M15 8 L33 8 L42 40 Q24 45 6 40 Z" fill="${a}" ${s}/><path d="M14 8 L34 8 L34 13 L14 13 Z" fill="${b}" ${s}/><path d="M18 14 L13 39 M24 14 L24 42 M30 14 L35 39" stroke="rgba(40,20,20,.35)" stroke-width="1.6"/><path d="M16 15 L20 15 L12 36 L9 37 Z" ${hi}/>`,
    boots: `<path d="M8 8 L20 8 L20 30 L36 32 Q42 34 42 40 L8 40 Z" fill="${a}" ${s}/><path d="M8 36 L42 36 L42 41 L8 41 Z" fill="${b}" ${s}/><path d="M8 13 L20 13" stroke="${b}" stroke-width="2.5"/><path d="M11 15 L15 15 L15 30 L11 32 Z" ${hi}/>`,
    cloak: `<path d="M18 6 L30 6 Q34 8 36 14 L44 42 Q24 46 4 42 L12 14 Q14 8 18 6 Z" fill="${a}" ${s}/><path d="M18 6 Q24 14 30 6" fill="none" stroke="${b}" stroke-width="3"/><circle cx="24" cy="11" r="3" fill="#e0b24a" ${s}/><path d="M13 16 L18 12 L11 38 L8 39 Z" ${hi}/>`,
    ring: `<ellipse cx="24" cy="29" rx="13" ry="11" fill="none" stroke="${INK}" stroke-width="7"/><ellipse cx="24" cy="29" rx="13" ry="11" fill="none" stroke="${a}" stroke-width="4"/><path d="M24 6 L31 13 L24 20 L17 13 Z" fill="${b}" ${s}/><path d="M24 8 L27 13 L24 13 Z" ${hi}/>`,
    pendant: `<path d="M10 6 Q24 24 38 6" fill="none" stroke="${a}" stroke-width="2.5"/><circle cx="24" cy="31" r="11" fill="${b}" ${s}/><circle cx="24" cy="31" r="6" fill="${a}" ${s}/><path d="M24 15 L24 20" stroke="${INK}" stroke-width="2.5"/><ellipse cx="20" cy="27" rx="3" ry="2" ${hi}/>`,
    gem: `<path d="M24 4 L38 16 L32 42 L16 42 L10 16 Z" fill="${a}" ${s}/><path d="M24 4 L30 18 L24 42 L18 18 Z" fill="rgba(255,255,255,.18)"/><path d="M10 16 L38 16" stroke="${INK}" stroke-width="1.4"/><path d="M24 4 L18 18 L13 16 Z" ${hi}/><path d="M30 18 L38 16 L32 42 L24 42 Z" fill="rgba(40,20,40,.22)"/>`,
    bread: `<path d="M6 30 Q6 14 24 14 Q42 14 42 30 Q42 36 36 36 L12 36 Q6 36 6 30 Z" fill="#d9a35a" ${s}/><path d="M15 20 L19 26 M23 18 L27 25 M31 20 L34 26" stroke="#8a5a2a" stroke-width="2.5" stroke-linecap="round"/><path d="M10 26 Q12 18 22 17 L14 24 Z" ${hi}/>`,
    apple: `<circle cx="24" cy="28" r="14" fill="#c8453a" ${s}/><path d="M24 14 Q24 9 27 6" stroke="${INK}" stroke-width="2.5" fill="none"/><path d="M26 11 Q34 6 37 12 Q30 15 26 11 Z" fill="#7f9a5a" ${s}/><ellipse cx="18" cy="23" rx="4" ry="3" ${hi}/>`,
    skewer: `<path d="M6 42 L42 6" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/><rect x="11" y="27" width="10" height="10" rx="3" transform="rotate(-45 16 32)" fill="#9a4a2a" ${s}/><rect x="19" y="19" width="10" height="10" rx="3" transform="rotate(-45 24 24)" fill="#7f9a5a" ${s}/><rect x="27" y="11" width="10" height="10" rx="3" transform="rotate(-45 32 16)" fill="#9a4a2a" ${s}/>`,
    cake: `<path d="M6 30 L42 22 L42 38 L6 42 Z" fill="#f3e6c8" ${s}/><path d="M6 30 L42 22 L42 28 L6 35 Z" fill="#e0b24a" ${s}/><path d="M6 30 L24 12 L42 22 Z" fill="#f6ecd4" ${s}/><circle cx="25" cy="16" r="3.5" fill="#c8453a" ${s}/>`,
    soup: `<path d="M6 22 L42 22 Q42 40 24 40 Q6 40 6 22 Z" fill="#7a4a78" ${s}/><ellipse cx="24" cy="22" rx="18" ry="4" fill="#9fb05a" ${s}/><path d="M18 14 Q16 10 19 7 M26 15 Q24 10 27 6" stroke="#f3e6c8" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M10 26 Q12 34 18 36 L12 30 Z" ${hi}/>`,
    milk: `<path d="M18 6 L30 6 L30 12 L34 18 L34 42 L14 42 L14 18 L18 12 Z" fill="#f6f1e6" ${s}/><rect x="14" y="24" width="20" height="10" fill="#4f9ad0" ${s}/><rect x="17" y="3" width="14" height="5" rx="1.5" fill="#c8453a" ${s}/><path d="M16 19 L20 13 L20 22 Z" ${hi}/>`,
    herb: `<path d="M24 44 L24 22" stroke="#5f7f50" stroke-width="3"/><path d="M24 34 Q12 32 10 22 Q20 24 24 32 Z" fill="#7f9a5a" ${s}/><path d="M24 30 Q36 28 38 18 Q28 20 24 28 Z" fill="#7f9a5a" ${s}/>${[0, 1, 2, 3, 4].map((k) => { const an = k / 5 * Math.PI * 2; return `<ellipse cx="${24 + Math.cos(an) * 6}" cy="${13 + Math.sin(an) * 6}" rx="5" ry="3.2" transform="rotate(${an * 57.3} ${24 + Math.cos(an) * 6} ${13 + Math.sin(an) * 6})" fill="#cfe6ff" ${s}/>`; }).join('')}<circle cx="24" cy="13" r="2.6" fill="#e0b24a"/>`,
    feather: `<path d="M38 6 Q20 10 10 38 Q30 32 38 6 Z" fill="#dfe4ff" ${s}/><path d="M38 6 L8 42" stroke="#8a9ad0" stroke-width="2"/><path d="M33 14 L24 16 M30 20 L19 23 M26 26 L15 30" stroke="#b8c4ee" stroke-width="1.6"/><path d="M34 9 Q24 12 18 22 Z" ${hi}/>`,
    dew: `<path d="M24 5 Q38 24 34 32 Q30 42 24 42 Q18 42 14 32 Q10 24 24 5 Z" fill="#f6d6e6" ${s}/><path d="M24 18 l2 5 5 0 -4 3 2 5 -5 -3 -5 3 2 -5 -4 -3 5 0 Z" fill="#e0b24a"/><ellipse cx="19" cy="26" rx="3" ry="5" ${hi}/>`,
    gel: `<path d="M6 38 Q6 14 24 12 Q42 14 42 38 Z" fill="${a}" ${s}/><ellipse cx="17" cy="22" rx="5" ry="3.4" ${hi}/><circle cx="31" cy="26" r="2.2" fill="rgba(255,255,255,.5)"/><path d="M8 38 L40 38" stroke="${INK}" stroke-width="2"/>`,
    shell: `<path d="M8 32 Q8 10 24 8 Q40 10 40 32 Q32 38 24 38 Q16 38 8 32 Z" fill="${a}" ${s}/><path d="M24 9 L24 37" stroke="${INK}" stroke-width="1.6"/><path d="M13 18 Q18 14 22 15" stroke="#ffd8b0" stroke-width="2" fill="none"/>`,
    blob: `<path d="M10 30 Q6 18 16 14 Q20 6 30 10 Q42 12 40 24 Q44 36 30 38 Q14 42 10 30 Z" fill="${a}" ${s}/><ellipse cx="19" cy="19" rx="5" ry="3" ${hi}/>`,
    pelt: `<path d="M8 12 Q24 4 40 12 L42 34 Q34 42 24 38 Q14 42 6 34 Z" fill="${a}" ${s}/><path d="M14 18 l3 6 M22 14 l2 7 M30 16 l2 6 M18 28 l3 5 M28 27 l2 6" stroke="#f3d9b0" stroke-width="2" stroke-linecap="round"/>`,
    claw: `<path d="M10 40 Q14 18 30 6 Q24 22 20 40 Z" fill="${a}" ${s}/><path d="M22 40 Q26 22 40 12 Q34 26 32 40 Z" fill="${a}" ${s}/>`,
    pipe: `<rect x="6" y="18" width="34" height="13" rx="3" fill="${a}" ${s}/><rect x="36" y="15" width="7" height="19" rx="2" fill="#c8a03a" ${s}/><rect x="14" y="16" width="5" height="17" fill="#c8a03a" ${s}/><circle cx="41" cy="24" r="3" fill="#2a1a10"/>`,
    coil: `<path d="M10 30 Q6 14 24 14 Q40 14 36 28 Q32 38 22 32 Q14 26 24 22 Q32 20 30 28" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M10 30 Q6 14 24 14 Q40 14 36 28 Q32 38 22 32 Q14 26 24 22 Q32 20 30 28" fill="none" stroke="${a}" stroke-width="3.5" stroke-linecap="round"/><path d="M34 8 l-3 6 4 0 -3 6" stroke="#f2d36a" stroke-width="2" fill="none"/>`,
    egg: `<ellipse cx="24" cy="26" rx="14" ry="17" fill="${a}" ${s}/><path d="M14 22 Q20 16 26 22 Q32 28 36 22 M13 32 Q20 26 26 32 Q31 37 35 32" stroke="#e0e85a" stroke-width="2" fill="none"/><ellipse cx="18" cy="18" rx="4" ry="3" ${hi}/>`,
    ticket: `<path d="M5 14 L43 14 L43 20 Q39 24 43 28 L43 34 L5 34 L5 28 Q9 24 5 20 Z" fill="#f6efe2" ${s}/><path d="M14 14 L14 34" stroke="${INK}" stroke-width="1.5" stroke-dasharray="2 2"/><ellipse cx="27" cy="23" rx="6" ry="4" fill="#fff"  ${s}/><circle cx="34" cy="19" r="2.2" fill="#e0b24a"/>`,
    swirl: `<circle cx="24" cy="24" r="18" fill="#cfe2ff" ${s}/><path d="M24 24 m-10 0 a10 10 0 1 1 10 10 a6 6 0 1 1 -6 -6 a3 3 0 1 1 3 3" fill="none" stroke="#6f8ad8" stroke-width="3" stroke-linecap="round"/><ellipse cx="17" cy="15" rx="5" ry="3" ${hi}/>`,
  }[kind] || '';
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
}

// ---- 帳簿的文具：鉛筆和橡皮擦（按鈕圖示與滑鼠游標，鉛筆的筆尖／橡皮擦的中心就是落筆的位置） ----------------------------------------
const PENCIL_SVG = `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M3 29 L6 21 L24 3 L29 8 L11 26 Z" fill="#e0b24a" stroke="#3a2412" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 29 L6 21 L11 26 Z" fill="#f3d9b0" stroke="#3a2412" stroke-width="1.3" stroke-linejoin="round"/><path d="M3 29 L4.4 25.2 L6.8 27.6 Z" fill="#2a1a30"/><path d="M20.5 6.5 L25.5 11.5" stroke="#3a2412" stroke-width="1.6"/><path d="M24 3 L29 8 L27 10 L22 5 Z" fill="#e2808f" stroke="#3a2412" stroke-width="1.3"/></svg>`;
const ERASER_SVG = `<svg viewBox="0 0 32 32" width="26" height="26"><g transform="rotate(-35 16 16)"><rect x="4" y="10" width="24" height="12" rx="2.5" fill="#f2a6b0" stroke="#3a2412" stroke-width="1.6"/><rect x="4" y="10" width="9" height="12" rx="2.5" fill="#6f9ad0" stroke="#3a2412" stroke-width="1.6"/><path d="M15 12 L26 12" stroke="#fff" stroke-width="1.4" opacity=".6"/></g></svg>`;
const svgCursor = (svg, x, y, fallback) => `url("data:image/svg+xml,${encodeURIComponent(svg.replace('width="26" height="26"', 'width="32" height="32" xmlns="http://www.w3.org/2000/svg"'))}") ${x} ${y}, ${fallback}`;
const PENCIL_CURSOR = svgCursor(PENCIL_SVG, 3, 29, 'crosshair'), ERASER_CURSOR = svgCursor(ERASER_SVG, 16, 16, 'cell');

// ---- 樣式 -----------------------------------------------------------------------------------------------------------
const CSS = `
.pc-ui { --paper:#f6ecd4; --paper2:#ecdcb8; --ink:#3a2412; --edge:#5a3a2a; --gold:#e0b24a; --lilac:#a996d0; --teal:#3f7f80; --red:#b4523c;
  font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif; color: var(--ink); }
.pc-hud { position: fixed; top: 14px; left: 14px; display: flex; gap: 10px; z-index: 20; pointer-events: none; flex-wrap: wrap; max-width: calc(100vw - 340px); }
.pc-chip { background: var(--paper); border: 2px solid var(--edge); border-radius: 10px; padding: 6px 12px; font-weight: 700; font-size: 15px;
  box-shadow: 0 3px 0 #b99a6a, 0 6px 12px rgba(58,36,18,.25); display: flex; align-items: center; gap: 8px; }
.pc-money { display: inline-flex; gap: 8px; align-items: center; font-weight: 700; white-space: nowrap; }
.pc-money > span { display: inline-flex; align-items: center; gap: 3px; }
.pc-money i { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--ink); display: inline-block; flex: none; }
.pc-money i.cg { background: radial-gradient(circle at 35% 35%, #ffeeb0, #e0b24a 60%, #a8782a); }
.pc-money i.cs { background: radial-gradient(circle at 35% 35%, #ffffff, #c4ccd4 60%, #7d8790); }
.pc-money i.cc { background: radial-gradient(circle at 35% 35%, #f6c8a0, #c07a4a 60%, #7a4424); }
.pc-hp { width: 90px; height: 10px; border: 1.5px solid var(--ink); border-radius: 6px; background: #e8d8b8; overflow: hidden; display: inline-block; }
.pc-hp > i { display: block; height: 100%; background: linear-gradient(#e2808f, #c8453a); transition: width .25s; }
.pc-keys { position: fixed; top: 14px; right: 64px; z-index: 20; pointer-events: none; font-size: 13px; }
.pc-gearbtn { position: fixed; top: 14px; right: 14px; z-index: 21; width: 40px; height: 36px; justify-content: center; font-size: 20px; cursor: pointer; padding: 0; }
.pc-gearbtn:hover { background: #fff3c4; }
.pc-death .rows { display: grid; gap: 6px; margin-top: 6px; }
.pc-death .rows > div { display: grid; grid-template-columns: 130px 1fr; gap: 10px; padding: 8px 10px; background: #fbf4e2; border: 1.5px solid #c9ad7e; border-radius: 8px; }
.pc-death .rows b { color: #8a2a2a; }
.pc-death .note { margin-top: 10px; font-size: 13px; color: #6a4a32; }
.pc-settings .row { display: grid; grid-template-columns: 130px 1fr auto; gap: 12px; align-items: center; padding: 12px 4px; border-bottom: 1px dashed #c9b89a; font-weight: 700; }
.pc-settings input[type=range] { width: 100%; accent-color: #7a4a78; }
.pc-settings .val { font-variant-numeric: tabular-nums; min-width: 48px; text-align: right; }
.pc-settings .note { font-size: 12px; color: #8a6a4a; font-weight: 400; grid-column: 1 / -1; margin-top: -4px; }
@media (max-width: 900px) { .pc-keys { display: none; } .pc-hud { max-width: calc(100vw - 28px); } }
.pc-track { position: fixed; top: 64px; left: 14px; z-index: 19; pointer-events: none; display: flex; flex-direction: column; gap: 6px; max-width: 300px; }
.pc-track .t { background: rgba(246,236,212,.92); border: 2px solid var(--edge); border-radius: 9px; padding: 4px 10px; font-size: 13px; font-weight: 700; box-shadow: 0 2px 0 #b99a6a; }
.pc-track .t.ready { background: #fff3c4; }
.pc-tag { display: inline-block; font-size: 11px; font-weight: 700; color: #fff8ea; padding: 0 6px; border-radius: 5px; border: 1.5px solid var(--ink); margin-right: 6px; white-space: nowrap; }
.pc-prompt { position: fixed; z-index: 21; transform: translate(-50%, -100%); pointer-events: none; background: var(--paper); border: 2px solid var(--edge);
  border-radius: 10px; padding: 5px 12px; font-size: 15px; font-weight: 700; white-space: nowrap; box-shadow: 0 3px 0 #b99a6a, 0 6px 12px rgba(58,36,18,.3); transition: opacity .15s; }
.pc-prompt::after { content: ''; position: absolute; left: 50%; bottom: -8px; margin-left: -7px; border: 7px solid transparent; border-top-color: var(--edge); border-bottom: 0; }
.pc-kbd { display: inline-block; min-width: 18px; text-align: center; padding: 0 5px; margin: 0 3px; border: 1.5px solid var(--ink); border-radius: 5px;
  background: #fff8ea; box-shadow: 0 2px 0 var(--ink); font-family: Georgia, serif; }
.pc-veil { position: fixed; inset: 0; z-index: 30; background: rgba(46,31,42,.28); display: none; align-items: center; justify-content: center; padding: 16px 16px 86px; box-sizing: border-box; }
.pc-veil.open { display: flex; }
.pc-panel { position: relative; width: min(900px, 100%); max-height: calc(100vh - 102px); overflow: auto; box-sizing: border-box; background:
  repeating-linear-gradient(0deg, rgba(120,90,50,.035) 0 2px, transparent 2px 5px), var(--paper);
  border: 3px solid var(--edge); border-radius: 14px; padding: 18px 20px 20px; box-shadow: 0 5px 0 #b99a6a, 0 8px 0 var(--edge), 0 18px 40px rgba(30,15,20,.45);
  animation: pc-pop .32s cubic-bezier(.2,1.6,.4,1); transform-origin: 50% 100%; }
@keyframes pc-pop { from { transform: perspective(900px) rotateX(70deg); } to { transform: perspective(900px) rotateX(0); } }
.pc-panel h2 { margin: 0; font-size: 22px; letter-spacing: .08em; }
.pc-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 2px dashed #c9ad7e; flex-wrap: wrap; }
.pc-head .pc-say { flex: 1; font-size: 14px; color: #6a4a32; min-width: 160px; }
.pc-close { margin-left: auto; cursor: pointer; border: 2px solid var(--edge); background: var(--paper2); border-radius: 8px; padding: 4px 10px; font: inherit; font-weight: 700; }
.pc-cols { display: grid; grid-template-columns: 1.15fr 1fr; gap: 16px; }
.pc-cols.gear { grid-template-columns: 300px 1fr; }
.pc-slot .u { position: absolute; left: 3px; top: 2px; font-size: 10px; font-weight: 800; color: #fff8ea; background: #7a4a78; border-radius: 5px; padding: 0 3px; pointer-events: none; }
.pc-slot .qb { position: absolute; right: 3px; top: 2px; font-size: 10px; font-weight: 800; color: #fff; border-radius: 50%; width: 16px; height: 16px; display: grid; place-items: center; pointer-events: none; }
.pc-slot .q-優良 { background: #d0a020; } .pc-slot .q-普通 { background: #8a8a8a; } .pc-slot .q-瑕疵 { background: #a8584a; }
.pc-detail .cmp { margin-top: 4px; font-size: 12px; color: #6a4a32; }
.pc-detail .cmp .up { color: #3f8a4a; } .pc-detail .cmp .down { color: #c8453a; }
.pc-hot .u { position: absolute; left: 3px; top: 1px; font-size: 10px; font-weight: 800; color: #fff8ea; background: #7a4a78; border-radius: 5px; padding: 0 3px; pointer-events: none; }
canvas.aiming { cursor: crosshair !important; }
.pc-status.buff { background: #e6f2d8; border-color: #6fa83a; color: #2f6a2a; }
@media (max-width: 760px) { .pc-cols, .pc-cols.gear { grid-template-columns: 1fr; } }
.pc-sub { font-size: 14px; font-weight: 700; margin: 0 0 8px; color: #6a4a32; letter-spacing: .1em; }
.pc-list { display: flex; flex-direction: column; gap: 8px; }
.pc-row { display: flex; align-items: center; gap: 10px; background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 10px; padding: 6px 8px; }
.pc-row:hover { border-color: var(--edge); }
.pc-ico { width: 44px; height: 44px; flex: none; background: var(--paper2); border-radius: 8px; border: 1.5px solid #c9ad7e; display: grid; place-items: center; }
.pc-ico svg { width: 38px; height: 38px; filter: drop-shadow(1px 2px 0 rgba(58,30,10,.3)); }
.pc-info { flex: 1; min-width: 0; }
.pc-name { font-weight: 700; font-size: 15px; }
.pc-desc { font-size: 12px; color: #7a5a40; }
.pc-btn { cursor: pointer; border: 2px solid var(--edge); border-radius: 8px; padding: 5px 12px; font: inherit; font-weight: 700; font-size: 14px;
  background: var(--gold); color: var(--ink); box-shadow: 0 3px 0 var(--edge); white-space: nowrap; }
.pc-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--edge); }
.pc-btn.alt { background: #cfe3dc; }
.pc-btn:disabled { opacity: .45; cursor: not-allowed; }
.pc-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 68px)); gap: 8px; justify-content: center; }
.pc-cols.gear .pc-grid { grid-template-columns: repeat(6, minmax(0, 64px)); }
@media (max-width: 620px) { .pc-grid, .pc-cols.gear .pc-grid { grid-template-columns: repeat(6, minmax(0, 60px)); } }
.pc-slot { position: relative; aspect-ratio: 1; background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 10px; display: grid; place-items: center; cursor: pointer; user-select: none; touch-action: none; }
.pc-slot svg { width: 72%; height: 72%; filter: drop-shadow(1px 2px 0 rgba(58,30,10,.3)); pointer-events: none; }
.pc-slot.sel { border-color: var(--edge); box-shadow: 0 0 0 3px var(--lilac); }
.pc-slot .n { position: absolute; right: 4px; bottom: 2px; font-weight: 700; font-size: 13px; text-shadow: 0 0 3px #fff8ea, 0 0 3px #fff8ea; pointer-events: none; }
.pc-slot.dragging, .pc-gslot.dragging { opacity: .4; }
.pc-ghost { position: fixed; z-index: 50; width: 58px; height: 58px; transform: translate(-50%, -50%) rotate(-6deg); pointer-events: none;
  background: #fff8ea; border: 2px solid var(--edge); border-radius: 10px; display: grid; place-items: center; box-shadow: 0 8px 16px rgba(58,36,18,.35); }
.pc-ghost svg { width: 80%; height: 80%; }
.pc-tabs { display: flex; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
.pc-tab { cursor: pointer; border: 2px solid #c9ad7e; border-radius: 8px; padding: 3px 10px; background: #fbf4e2; font: inherit; font-size: 13px; font-weight: 700; }
.pc-tab.on { border-color: var(--edge); background: var(--lilac); color: #fff8ea; }
.pc-detail { margin-top: 12px; min-height: 64px; background: #fbf4e2; border: 2px dashed #c9ad7e; border-radius: 10px; padding: 10px; display: flex; gap: 12px; align-items: center; }
.pc-detail .pc-info { font-size: 14px; }
.pc-empty { color: #9a7a5a; font-size: 14px; padding: 8px; }
.pc-toast { position: fixed; left: 50%; top: 70px; transform: translateX(-50%); z-index: 40; background: var(--paper); border: 2px solid var(--edge); border-radius: 10px;
  padding: 7px 16px; font-weight: 700; box-shadow: 0 3px 0 #b99a6a, 0 8px 16px rgba(58,36,18,.3); pointer-events: none; animation: pc-toast 2.4s ease forwards; }
@keyframes pc-toast { 0% { opacity: 0; transform: translate(-50%, -10px); } 10%, 80% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; } }
.pc-doll { display: grid; grid-template-columns: 60px 1fr 60px; grid-template-rows: repeat(5, 60px); gap: 12px 10px; align-items: center; background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 12px; padding: 10px 10px 16px; }
.pc-doll .pc-portrait { grid-column: 2; grid-row: 1 / span 5; height: 100%; display: grid; place-items: center; }
.pc-doll .pc-portrait img { max-height: 330px; max-width: 100%; filter: drop-shadow(2px 4px 0 rgba(58,30,10,.25)); }
.pc-gslot { position: relative; width: 60px; height: 60px; border: 2px dashed #b99a6a; border-radius: 12px; background: var(--paper2); display: grid; place-items: center; cursor: pointer; touch-action: none; }
.pc-gslot.full { border-style: solid; border-color: var(--edge); background: #fff8ea; }
.pc-gslot svg { width: 74%; height: 74%; filter: drop-shadow(1px 2px 0 rgba(58,30,10,.3)); pointer-events: none; }
.pc-gslot .lab { position: absolute; bottom: -9px; left: 50%; transform: translateX(-50%); font-size: 11px; font-weight: 700; background: var(--teal); color: #fff8ea; padding: 0 6px; border-radius: 5px; border: 1.5px solid var(--ink); white-space: nowrap; pointer-events: none; }
.pc-gslot.ok { box-shadow: 0 0 0 3px var(--gold); }
.pc-gslot.over, .pc-bagdrop.over { box-shadow: 0 0 0 3px var(--lilac); }
.pc-stats { margin-top: 14px; background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 12px; padding: 10px 12px; font-size: 14px; }
.pc-stats .r { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dashed #dcc69c; gap: 10px; }
.pc-stats .r:last-child { border-bottom: 0; }
.pc-stats b { font-size: 15px; }
.pc-stats .plus { color: var(--teal); font-size: 12px; margin-left: 4px; }
.pc-bagdrop { border-radius: 12px; padding: 4px; }
.pc-float { position: fixed; z-index: 22; pointer-events: none; font: 800 20px/1 Georgia, "Microsoft JhengHei", serif; color: #fff8ea; transform: translate(-50%, -50%);
  text-shadow: -2px -2px 0 var(--ink), 2px -2px 0 var(--ink), -2px 2px 0 var(--ink), 2px 2px 0 var(--ink), 0 4px 6px rgba(0,0,0,.3); animation: pc-float 0.9s ease-out forwards; white-space: nowrap; }
.pc-float.hurt { color: #ff9a8a; } .pc-float.gold { color: #ffe08a; font-size: 15px; } .pc-float.item { color: #cfe6ff; font-size: 15px; }
@keyframes pc-float { 0% { opacity: 0; margin-top: 0; } 15% { opacity: 1; } 100% { opacity: 0; margin-top: -46px; } }
/* 文字 RPG 對話框 */
.pc-talk { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); width: min(880px, calc(100vw - 24px)); z-index: 32; display: none; }
.pc-talk.open { display: block; animation: pc-pop .3s cubic-bezier(.2,1.6,.4,1); }
.pc-talk .box { position: relative; display: flex; gap: 14px; background: repeating-linear-gradient(0deg, rgba(120,90,50,.035) 0 2px, transparent 2px 5px), var(--paper);
  border: 3px solid var(--edge); border-radius: 14px; padding: 14px 16px 14px 14px; box-shadow: 0 5px 0 #b99a6a, 0 8px 0 var(--edge), 0 18px 40px rgba(30,15,20,.45); min-height: 150px; }
.pc-talk .por { width: 132px; flex: none; position: relative; }
.pc-talk .por img { position: absolute; left: 50%; bottom: -14px; transform: translateX(-50%); height: 250px; filter: drop-shadow(2px 4px 0 rgba(58,30,10,.25)); pointer-events: none; }
.pc-talk .por.none { width: 0; }
.pc-talk .who { position: absolute; top: -16px; left: 150px; background: var(--teal); color: #fff8ea; border: 2px solid var(--ink); border-radius: 8px; padding: 2px 12px; font-weight: 700; font-size: 15px; }
.pc-talk .por.none ~ .who { left: 16px; }
.pc-talk .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.pc-talk .txt { font-size: 17px; line-height: 1.65; min-height: 56px; white-space: pre-wrap; }
.pc-talk .txt.sys { color: #6a4a32; font-style: italic; }
.pc-talk .more { position: absolute; right: 16px; bottom: 10px; font-size: 13px; color: #8a6a4a; animation: pc-blink 1s infinite; }
@keyframes pc-blink { 50% { opacity: .3; } }
.pc-talk .ch { display: flex; flex-direction: column; gap: 6px; }
.pc-talk .ch button { text-align: left; cursor: pointer; border: 2px solid #c9ad7e; background: #fbf4e2; border-radius: 9px; padding: 6px 12px; font: inherit; font-size: 15px; font-weight: 700; color: var(--ink); }
.pc-talk .ch button:hover, .pc-talk .ch button:focus { border-color: var(--edge); background: #fff3c4; outline: none; }
.pc-talk .ch button b { display: inline-block; width: 22px; color: #9a7a5a; }
.pc-talk .inp { display: flex; gap: 8px; }
.pc-talk .inp input { flex: 1; font: inherit; font-size: 16px; padding: 6px 10px; border: 2px solid var(--edge); border-radius: 8px; background: #fffaf0; }
/* 任務公佈欄 */
/* 公布欄：木板＋釘上去的牛皮紙／羊皮紙委託單（顏色、泛黃、皺褶、缺角、捲邊、圖釘位置都依委託單 id 固定隨機） */
.pc-board { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 22px 18px; align-items: start; padding: 26px 22px 30px; border-radius: 10px;
  background: radial-gradient(ellipse at 30% 20%, rgba(255,220,160,.12), transparent 60%),
    repeating-linear-gradient(90deg, rgba(0,0,0,.10) 0 2px, transparent 2px 120px),
    repeating-linear-gradient(0deg, rgba(60,30,10,.06) 0 1px, transparent 1px 7px),
    linear-gradient(#8a5a34, #6e4426);
  border: 8px solid #4a2e1e; box-shadow: inset 0 0 0 2px #a8703f, inset 0 6px 18px rgba(0,0,0,.35), 0 4px 0 #3a2214; }
.pc-note { position: relative; padding: 16px 14px 12px; color: #3a2414; transform: translateY(var(--dy, 0)) rotate(var(--r)); transition: transform .18s, box-shadow .18s; z-index: 1;
  background:
    radial-gradient(circle at var(--sx, 70%) var(--sy, 30%), rgba(150,100,40,var(--stain, .12)) 0 18%, transparent 45%),
    radial-gradient(circle at 15% 85%, rgba(140,90,30,calc(var(--stain, .12) * .8)) 0 12%, transparent 35%),
    linear-gradient(var(--crease, 115deg), transparent 47%, rgba(120,80,30,.13) 49%, rgba(255,255,255,.25) 51%, transparent 53%),
    linear-gradient(170deg, transparent 60%, rgba(120,80,30,.08) 62%, transparent 64%),
    var(--tone, #f1e0b8);
  box-shadow: 2px 5px 6px rgba(30,15,5,.45); border-radius: 2px; }
.pc-note:hover { transform: translateY(var(--dy, 0)) rotate(0deg) scale(1.02); z-index: 3; box-shadow: 3px 8px 14px rgba(30,15,5,.5); }
.pc-note.torn-tr { clip-path: polygon(0 -16px, 80% -16px, 80% 0, 86% 0, 91% 4%, 94% 2%, 100% 9%, 100% 100%, 0 100%); }
.pc-note.torn-bl { clip-path: polygon(0 -16px, 100% -16px, 100% 100%, 12% 100%, 8% 96%, 5% 98%, 0 90%); }
.pc-note.torn-br { clip-path: polygon(0 -16px, 100% -16px, 100% 88%, 96% 93%, 98% 96%, 90% 100%, 0 100%); }
.pc-note.curl::after { content: ''; position: absolute; right: 0; bottom: 0; width: 34px; height: 34px; background: linear-gradient(135deg, transparent 50%, #d9c08a 50%, #fff3d0 70%, #c9a86a 100%); box-shadow: -2px -2px 4px rgba(0,0,0,.18); border-top-left-radius: 6px; }
.pc-note::before { content: ''; position: absolute; top: -6px; left: var(--px, 50%); margin-left: -8px; width: 16px; height: 16px; border-radius: 50%; z-index: 2;
  background: radial-gradient(circle at 35% 30%, #ff9a8a, #c8453a 55%, #7a1e18); box-shadow: 1px 3px 2px rgba(0,0,0,.45); }
.pc-note.pin-brass::before { background: radial-gradient(circle at 35% 30%, #fff1b0, #e0b24a 55%, #8a6220); }
.pc-note.pin-nail::before { width: 11px; height: 11px; margin-left: -5px; top: -3px; background: radial-gradient(circle at 35% 30%, #e8e8ec, #8a8a94 60%, #4a4a52); }
.pc-note.boss { border: 3px solid #8a2a2a; box-shadow: 0 0 0 2px rgba(200,69,58,.35), 2px 5px 8px rgba(30,15,5,.5); }
.pc-note .seal { position: absolute; top: 8px; right: 8px; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; transform: rotate(-12deg);
  background: radial-gradient(circle at 35% 30%, #e0584a, #a8281e 60%, #6e140e); color: #ffe6d8; font: 900 22px "Microsoft JhengHei", serif; box-shadow: 1px 3px 3px rgba(0,0,0,.4), inset 0 0 0 3px rgba(255,200,180,.25); }
.pc-note .danger { display: block; margin: 2px 52px 4px 0; padding: 3px 8px; background: repeating-linear-gradient(45deg, #2a1a14 0 8px, #c8453a 8px 16px); color: #fff; font-size: 12px; font-weight: 900; letter-spacing: .08em; text-shadow: 0 1px 2px #000; border-radius: 3px; }
.pc-note.boss h3 { color: #8a1e16; padding-right: 50px; }
.pc-note h3 { margin: 4px 0 4px; font-size: 16px; }
.pc-note .cl { font-size: 12px; color: #8a6a4a; }
.pc-note p { margin: 6px 0; font-size: 13px; line-height: 1.5; }
.pc-note .rw { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pc-note .act { margin-top: 8px; display: flex; gap: 8px; align-items: center; justify-content: space-between; }
.pc-note.done { opacity: .6; }
.pc-note .st { font-size: 13px; font-weight: 700; color: var(--teal); }
.pc-card { display: flex; gap: 14px; align-items: center; background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 10px; padding: 8px 12px; margin-bottom: 12px; font-size: 14px; }
.pc-card .rk { font: 800 28px/1 Georgia, serif; color: #fff8ea; background: var(--red); border: 2px solid var(--ink); border-radius: 8px; width: 44px; height: 44px; display: grid; place-items: center; }
/* 快捷列 1~9 */
.pc-hotbar { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 31; display: flex; gap: 6px; padding: 6px 8px; background: rgba(246,236,212,.92);
  border: 2px solid var(--edge); border-radius: 12px; box-shadow: 0 3px 0 #b99a6a, 0 6px 14px rgba(58,36,18,.3); }
.pc-hot { position: relative; width: 50px; height: 50px; border: 2px solid #c9ad7e; border-radius: 9px; background: #fbf4e2; display: grid; place-items: center; cursor: pointer; touch-action: none; user-select: none; }
.pc-hot svg { width: 76%; height: 76%; filter: drop-shadow(1px 2px 0 rgba(58,30,10,.3)); pointer-events: none; }
.pc-hot .k { position: absolute; left: 4px; top: 1px; font: 700 12px Georgia, serif; color: #8a6a4a; pointer-events: none; }
.pc-hot .n { position: absolute; right: 4px; bottom: 1px; font-weight: 700; font-size: 12px; text-shadow: 0 0 3px #fff8ea, 0 0 3px #fff8ea; pointer-events: none; }
.pc-hot.empty svg, .pc-hot.out svg { opacity: .3; }
.pc-hot.eq { border-color: var(--teal); box-shadow: inset 0 0 0 2px var(--teal); }
.pc-hot.over { box-shadow: 0 0 0 3px var(--lilac); }
.pc-hot.flash { animation: pc-hotflash .35s; }
@keyframes pc-hotflash { 0% { transform: translateY(0); } 40% { transform: translateY(-6px); background: #fff3c4; } 100% { transform: translateY(0); } }
.pc-talk.open ~ .pc-hotbar { display: none; }
/* 體力條（主角頭上）、魔物名牌 */
.pc-stam { position: fixed; z-index: 21; width: 64px; height: 9px; transform: translate(-50%, -100%); border: 2px solid var(--ink); border-radius: 6px; background: #e8d8b8; overflow: hidden; pointer-events: none; transition: opacity .3s; }
.pc-stam > i { display: block; height: 100%; background: linear-gradient(#bfe58a, #6fa83a); }
.pc-stam.tired > i { background: linear-gradient(#f0c08a, #c8783a); }
.pc-plate { position: fixed; z-index: 20; transform: translate(-50%, -100%); pointer-events: none; text-align: center; font-size: 12px; font-weight: 700; white-space: nowrap; transition: opacity .2s;
  text-shadow: 0 0 3px #fff8ea, 0 0 3px #fff8ea, 0 0 3px #fff8ea; }
.pc-plate .bar { width: 58px; height: 6px; margin: 2px auto 0; border: 1.5px solid var(--ink); border-radius: 4px; background: #e8d8b8; overflow: hidden; }
.pc-plate .bar i { display: block; height: 100%; background: linear-gradient(#ef8a7a, #c8453a); }
.pc-plate .warn { display: inline-block; color: #fff8ea; background: #c8453a; border: 2px solid var(--ink); border-radius: 50%; width: 22px; height: 22px; line-height: 19px; font: 900 16px/19px Georgia, serif; margin-bottom: 2px; animation: pc-warn .25s infinite alternate; }
@keyframes pc-warn { to { transform: scale(1.15); } }
.pc-status { font-size: 12px !important; }
.pc-status.slow { background: #d6e8ff; } .pc-status.poison { background: #e6d6f0; } .pc-status.stink { background: #e8dcb0; }
/* 多選賣出 */
.pc-row.sellrow { cursor: default; }
.pc-row.sellrow.on { border-color: var(--gold); background: #fff8dc; }
.pc-row.sellrow input.sel { width: 18px; height: 18px; accent-color: #c8a03a; cursor: pointer; flex: none; }
.pc-row .qty { display: flex; align-items: center; gap: 4px; }
.pc-row .qty button { width: 26px; height: 26px; border: 2px solid var(--edge); border-radius: 6px; background: #fbf4e2; font-weight: 800; cursor: pointer; padding: 0; }
.pc-row .qty button.all { width: auto; padding: 0 6px; font-size: 12px; }
.pc-row .qty span { min-width: 22px; text-align: center; font-weight: 800; }
.sellbar { position: sticky; bottom: -20px; margin-top: 10px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; background: var(--paper); border-top: 2px dashed #c9ad7e; padding: 8px 0; }
.sellbar .tot { flex: 1; text-align: right; font-weight: 700; display: inline-flex; gap: 6px; justify-content: flex-end; align-items: center; }
/* 頭目的血條 */
.pc-bossbar { position: fixed; bottom: 84px; left: 50%; transform: translateX(-50%); z-index: 21; width: min(520px, calc(100vw - 32px)); pointer-events: none; opacity: 0; transition: opacity .3s;
  background: rgba(46,31,42,.88); border: 2px solid #c8a060; border-radius: 12px; padding: 6px 14px 8px; color: #fff3dc; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
.pc-bossbar.on { opacity: 1; }
.pc-bossbar .bn { font-weight: 800; font-size: 16px; letter-spacing: .1em; }
.pc-bossbar .bn small { font-weight: 600; font-size: 12px; margin-left: 8px; color: #e8d8c0; letter-spacing: 0; }
.pc-bossbar .bn small.warn { color: #ff9a8a; }
.pc-bossbar .rk { display: inline-block; background: #c8453a; color: #fff; border: 1.5px solid #fff3dc; border-radius: 6px; padding: 0 6px; margin-right: 8px; font: 800 13px Georgia, serif; }
.pc-bossbar .hb { height: 12px; border: 2px solid #fff3dc; border-radius: 7px; background: #3a1a1a; overflow: hidden; margin-top: 4px; }
.pc-bossbar .hb i { display: block; height: 100%; background: linear-gradient(#ff8a6a, #c8302a); transition: width .2s; }
.pc-bossbar .hn { font-size: 11px; margin-top: 2px; color: #e8d8c0; }
/* 帳簿整理 */
.pc-ledger { display: grid; grid-template-columns: minmax(0, 1fr) 250px; gap: 18px; align-items: start; }
/* 題目區自己捲動，計算機一直留在右邊看得到的地方 */
.pc-ledger .paper { max-height: calc(100vh - 250px); overflow-y: auto; overscroll-behavior: contain; }
.pc-ledger .calc { position: sticky; top: 0; }
@media (max-width: 760px) { .pc-ledger { grid-template-columns: minmax(0, 1fr); } .pc-ledger .paper { max-height: 42vh; } .pc-ledger .calc { position: sticky; bottom: 0; top: auto; padding: 8px; } .pc-ledger .keys { gap: 5px; margin-top: 6px; } .pc-ledger .keys button { padding: 4px 0; font-size: 16px; } .pc-ledger .chint { display: none; } }
@media (max-height: 700px) { .pc-ledger .calc { padding: 8px; } .pc-ledger .keys { gap: 5px; margin-top: 6px; } .pc-ledger .keys button { padding: 4px 0; font-size: 16px; } .pc-ledger .disp { font-size: 21px; } .pc-ledger .chint { display: none; } }
.pc-ledger .modes { display: inline-flex; gap: 4px; margin-right: 6px; }
.pc-ledger .modes button { padding: 3px 10px; }
.pc-ledger .hand-only { display: inline-flex; gap: 8px; align-items: center; }
.pc-ledger.mode-keys .hand-only, .pc-ledger.mode-keys canvas.hand, .pc-ledger.mode-keys .read { display: none; }
.pc-ledger.mode-hand input.kin { display: none; }
.pc-ledger input.kin { width: 270px; max-width: 60vw; height: 60px; box-sizing: border-box; padding: 0 14px; font: 700 30px Georgia, serif; letter-spacing: .25em; color: #2a1a30; background: rgba(255,255,255,.8); border: 2px solid #b99a6a; border-radius: 8px; outline: none; }
.pc-ledger input.kin:focus { border-color: var(--edge); background: #fff; box-shadow: 0 0 0 3px #f2d27a; }
.pc-ledger input.kin::placeholder { font: 14px "Microsoft JhengHei", sans-serif; letter-spacing: 0; color: #b0987a; }
.pc-ledger .line.ok input.kin { border-color: #6fa83a; background: #f2fae6; }
.pc-ledger .line.bad input.kin { border-color: #c8453a; }
.pc-ledger .paper { background: repeating-linear-gradient(0deg, #fffdf4 0 31px, #d8e4f0 31px 32px), #fffdf4; border: 2px solid #c9ad7e; border-radius: 6px; padding: 14px 16px 12px 46px; position: relative;
  box-shadow: 3px 5px 0 rgba(90,58,42,.25); }
.pc-ledger .paper::before { content: ''; position: absolute; left: 32px; top: 0; bottom: 0; width: 2px; background: #e8a0a0; }
.pc-ledger .ptitle { font-weight: 800; font-size: 16px; letter-spacing: .1em; margin-bottom: 8px; color: #4a2e1e; }
.pc-ledger .line { padding: 6px 0 8px; border-bottom: 1px dashed #c9b89a; }
.pc-ledger .line .qq { font-size: 15px; font-weight: 700; margin-bottom: 4px; }
.pc-ledger .line .w { display: flex; align-items: center; gap: 8px; }
.pc-ledger canvas.hand { background: rgba(255,255,255,.65); border: 2px solid #b99a6a; border-radius: 8px; cursor: ${PENCIL_CURSOR}; touch-action: none; }
.pc-ledger canvas.hand.eraser, .pc-ledger canvas.hand.rubbing { cursor: ${ERASER_CURSOR}; }
.pc-ledger canvas.hand:hover { border-color: var(--edge); background: #fff; }
.pc-ledger .rate { font-size: 12px; color: #6a4a32; background: #fff3c4; border: 1.5px dashed #c9ad7e; border-radius: 6px; padding: 3px 8px; margin-bottom: 8px; display: inline-block; }
.pc-ledger .tools { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
.pc-ledger .tools button { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; border: 2px solid #c9ad7e; border-radius: 9px; background: #fbf4e2; font: inherit; font-weight: 700; font-size: 13px; padding: 3px 10px 3px 6px; }
.pc-ledger .tools button.on { border-color: var(--edge); background: #fff3c4; box-shadow: 0 0 0 2px var(--gold); }
.pc-ledger .tools .tip { font-size: 12px; color: #8a6a4a; }
.pc-crumb { position: fixed; z-index: 60; pointer-events: none; border-radius: 1.5px; border: 1px solid rgba(58,36,18,.35); animation: pc-crumb .85s cubic-bezier(.2,.6,.4,1) forwards; }
@keyframes pc-crumb { 0% { transform: translate(0, 0) rotate(0); opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) rotate(var(--r)); opacity: 0; } }
.pc-ledger .unit { font-weight: 700; font-size: 15px; }
.pc-ledger .mark { font: 900 26px Georgia, serif; width: 28px; text-align: center; }
.pc-ledger .line.ok .mark { color: #3f8a4a; } .pc-ledger .line.bad .mark { color: #c8453a; }
.pc-ledger .line.ok canvas.hand { border-color: #6fa83a; background: #f2fae6; cursor: default; }
.pc-ledger .line.bad canvas.hand { border-color: #c8453a; }
.pc-ledger .rd { display: flex; align-items: center; gap: 10px; margin-top: 4px; min-height: 30px; }
.pc-ledger .read { font-size: 13px; color: #6a4a32; flex: 1; }
.pc-ledger .rd .pc-btn { padding: 2px 10px; font-size: 12px; box-shadow: 0 2px 0 var(--edge); }
.pc-ledger .sub { text-align: right; margin-top: 10px; }
.pc-ledger .shake { animation: pc-shake .35s; }
@keyframes pc-shake { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.pc-ledger .calc { background: linear-gradient(#7a5a8a, #5a4070); border: 3px solid var(--ink); border-radius: 16px; padding: 12px; box-shadow: 0 5px 0 #3a2440, 0 10px 18px rgba(30,15,30,.35); }
.pc-ledger .cname { color: #f2e6ff; font-weight: 800; letter-spacing: .2em; font-size: 13px; text-align: center; margin-bottom: 6px; }
.pc-ledger .disp { background: linear-gradient(#cfeff2, #9fd6dc); border: 2px solid var(--ink); border-radius: 8px; padding: 6px 10px; text-align: right; font: 700 26px/1.2 Georgia, monospace; color: #1e3a40; min-height: 32px; overflow: hidden; box-shadow: inset 0 2px 4px rgba(0,0,0,.2); }
.pc-ledger .keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-top: 10px; }
.pc-ledger .keys button { cursor: pointer; border: 2px solid var(--ink); border-radius: 9px; background: #fbf4e2; font: 700 19px Georgia, serif; padding: 8px 0; box-shadow: 0 3px 0 var(--ink); }
.pc-ledger .keys button:active, .pc-ledger .keys button.hit { transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
.pc-ledger .keys button.op { background: #e0b24a; } .pc-ledger .keys button.fn { background: #e8b8b0; } .pc-ledger .keys button.eq { background: #9fd07a; grid-row: span 2; }
.pc-ledger .keys button.zero { grid-column: span 2; }
.pc-ledger .chint { color: #e8dcf2; font-size: 11px; margin-top: 8px; text-align: center; }
/* 睡覺：畫面暗下來 */
.pc-sleep { position: fixed; inset: 0; z-index: 90; background: #1a1428; opacity: 0; transition: opacity .9s; display: grid; place-items: center; pointer-events: none; }
.pc-sleep.on { opacity: 1; pointer-events: auto; }
.pc-sleep div { color: #e8dcf2; font: 700 28px "Microsoft JhengHei", Georgia, serif; letter-spacing: .3em; }
/* 摺毛巾 */
.pc-towel { display: grid; grid-template-columns: 220px 1fr; grid-template-rows: auto auto; gap: 14px 18px; align-items: center; }
@media (max-width: 700px) { .pc-towel { grid-template-columns: 1fr; } }
.pc-towel .memo { grid-row: span 2; background: #fffdf4; border: 2px solid #c9ad7e; border-radius: 6px; padding: 12px; transform: rotate(-1.5deg); box-shadow: 2px 4px 0 rgba(90,58,42,.25); font-size: 15px; }
.pc-towel .memo b { display: block; margin-bottom: 8px; color: #6a4a32; }
.pc-towel .memo .st { padding: 5px 6px; border-radius: 6px; margin-bottom: 4px; }
.pc-towel .memo .st.now { background: #fff3c4; font-weight: 800; }
.pc-towel .memo .st.ok { color: #3f8a4a; }
.pc-towel .memo .cnt { margin-top: 8px; font-size: 13px; color: #8a6a4a; }
.pc-towel .stage { height: 200px; display: grid; place-items: center; background: repeating-linear-gradient(45deg, #e8d8bc 0 10px, #e2d0b0 10px 20px); border: 2px solid #c9ad7e; border-radius: 12px; }
.pc-towel .towel { background: repeating-linear-gradient(90deg, var(--c) 0 14px, color-mix(in srgb, var(--c) 82%, #3a2412) 14px 16px); border: 2px solid #5a3a2a; border-radius: 6px; box-shadow: 3px 5px 0 rgba(58,36,18,.25); transition: width .35s cubic-bezier(.3,1.4,.5,1), height .35s cubic-bezier(.3,1.4,.5,1), border-radius .35s; }
.pc-towel .towel.rolled { border-radius: 50%; background: repeating-radial-gradient(circle, var(--c) 0 6px, color-mix(in srgb, var(--c) 75%, #3a2412) 6px 8px); }
.pc-towel .towel.shake { animation: pc-shake .35s; }
.pc-towel .acts { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.pc-cook { display: grid; grid-template-columns: 150px 1fr; gap: 14px 18px; }
@media (max-width: 760px) { .pc-cook { grid-template-columns: 1fr; } .pc-cook .bins { flex-direction: row !important; align-items: center; } .pc-cook .bin { flex: 1; padding: 6px !important; } .pc-cook .bin .ic { font-size: 22px !important; } .pc-cook .slot { height: 120px !important; } .pc-cook .stove { grid-template-columns: 1fr !important; } }
.pc-cook .bins { display: flex; flex-direction: column; gap: 10px; }
.pc-cook .bin { font: 700 16px "Microsoft JhengHei", serif; color: #5a3a2a; background: #f3e2bc; border: 2px solid #a8804a; border-radius: 10px; padding: 10px 6px; cursor: pointer; box-shadow: 2px 3px 0 rgba(90,58,42,.25); }
.pc-cook .bin:hover { background: #fff3c4; transform: translateY(-1px); }
.pc-cook .bin .ic { display: block; font-size: 30px; }
.pc-cook .trash { font-size: 13px; color: #8a6a4a; text-align: center; }
.pc-cook .stove { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #4a4048; border: 3px solid #2a2028; border-radius: 12px; padding: 12px; box-shadow: inset 0 -8px 0 rgba(0,0,0,.25); }
.pc-cook .zone .zt { color: #f2c07a; font-weight: 800; margin-bottom: 6px; letter-spacing: .2em; }
.pc-cook .row { display: flex; gap: 10px; }
.pc-cook .slot { flex: 1; min-width: 0; height: 150px; border-radius: 10px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; padding: 8px; cursor: pointer; position: relative; }
.pc-cook .slot.grill { background: repeating-linear-gradient(90deg, #2a2224 0 8px, #6a5a5e 8px 11px); }
.pc-cook .slot.pan { background: radial-gradient(circle at 50% 40%, #3a3a40 0 52%, #22222a 53% 60%, transparent 61%), #5a5058; }
.pc-cook .slot.ready { outline: 3px solid #8cc07a; }
.pc-cook .slot.burnt { outline: 3px solid #c0392b; }
.pc-cook .slot.smoke::before { content: '～'; position: absolute; top: 4px; left: 50%; color: rgba(230,230,230,.8); font-size: 24px; animation: pc-smoke 1s infinite; }
@keyframes pc-smoke { 0% { transform: translate(-50%, 10px); opacity: 0; } 50% { opacity: 1; } 100% { transform: translate(-50%, -12px); opacity: 0; } }
.pc-cook .food { width: 62px; height: 56px; margin-bottom: auto; margin-top: 18px; visibility: hidden; position: relative; }
.pc-cook .food.toast { visibility: visible; border-radius: 14px 14px 6px 6px; border: 3px solid #7a4a22; box-shadow: 2px 3px 0 rgba(0,0,0,.35); }
.pc-cook .food.egg { visibility: visible; border-radius: 48% 52% 44% 56%; box-shadow: 1px 2px 0 rgba(0,0,0,.35); width: 70px; }
.pc-cook .food .yolk { display: none; }
.pc-cook .food.egg .yolk { display: block; position: absolute; left: 24px; top: 16px; width: 22px; height: 22px; border-radius: 50%; background: #f2a82a; box-shadow: inset -3px -3px 0 rgba(160,80,0,.3); }
.pc-cook .slot.burnt .food.egg .yolk { background: #6a3a10; }
.pc-cook .bar { width: 100%; height: 10px; border-radius: 5px; position: relative; background: linear-gradient(90deg, #d8ccb4 0 60%, #8cc07a 60% 90%, #e8c05a 90% 100%); border: 1px solid #2a2028; }
.pc-cook .slot.burnt .bar { background: #c0392b; }
.pc-cook .bar b { position: absolute; top: -4px; width: 4px; height: 16px; margin-left: -2px; background: #fff; border: 1px solid #2a2028; border-radius: 2px; }
.pc-cook .lbl { color: #fff3dc; font-size: 13px; font-weight: 700; }
.pc-cook .plates { grid-column: 2; display: flex; gap: 12px; justify-content: center; }
@media (max-width: 760px) { .pc-cook .plates { grid-column: 1; } }
.pc-cook .plate { text-align: center; font-size: 13px; color: #6a4a32; }
.pc-cook .plate .dish { width: 96px; height: 64px; border-radius: 50%; background: radial-gradient(ellipse, #fffdf4 0 55%, #e8dcc4 56% 70%, #fffdf4 71%); border: 2px solid #c9ad7e; position: relative; }
.pc-cook .plate.done .dish { border-color: #3f8a4a; }
.pc-cook .plate .t { position: absolute; left: 14px; top: 14px; width: 34px; height: 32px; border-radius: 10px 10px 4px 4px; background: #d08a3e; border: 2px solid #7a4a22; }
.pc-cook .plate .t.ok { background: #9a5a26; }
.pc-cook .plate .e { position: absolute; left: 46px; top: 16px; width: 38px; height: 30px; border-radius: 48% 52% 44% 56%; background: #fbfaf4; border: 1px solid #c8b890; }
.pc-cook .plate .e.ok { background: #f0d8a8; }
.pc-cook .plate .e i { position: absolute; left: 12px; top: 8px; width: 13px; height: 13px; border-radius: 50%; background: #f2a82a; }
.pc-cook .msg { grid-column: 1 / -1; text-align: center; font-weight: 700; color: #5a3a2a; min-height: 1.4em; }
/* 任務清單（Q） */
.pc-log .q { background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; }
.pc-log .q h3 { margin: 2px 0 4px; font-size: 16px; }
.pc-log .q p { margin: 4px 0; font-size: 13px; line-height: 1.5; }
.pc-log .prog { height: 10px; border: 1.5px solid var(--ink); border-radius: 6px; background: #e8d8b8; overflow: hidden; margin: 6px 0; }
.pc-log .prog i { display: block; height: 100%; background: linear-gradient(#a8d880, #5f8a4a); }
.pc-log .hint { font-size: 12px; color: var(--teal); font-weight: 700; }
`;

// ---- 手寫數字辨識：$P 點雲辨識法（Vatavu, Anthony & Wobbrock 2012），對筆順、筆畫方向和筆畫數都不敏感 ----------------------
const PN = 32;
const pDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pathLen = (pts) => { let d = 0; for (let i = 1; i < pts.length; i++) if (pts[i].id === pts[i - 1].id) d += pDist(pts[i - 1], pts[i]); return d; };
function resample(points, n) {
  const pts = points.map((p) => ({ ...p })), I = pathLen(pts) / (n - 1), out = [{ ...pts[0] }];
  if (!(I > 0)) { while (out.length < n) out.push({ ...pts[0] }); return out; }
  let D = 0;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].id !== pts[i - 1].id) continue;
    const d = pDist(pts[i - 1], pts[i]);
    if (D + d >= I && d > 0) { const t = (I - D) / d, q = { x: pts[i - 1].x + t * (pts[i].x - pts[i - 1].x), y: pts[i - 1].y + t * (pts[i].y - pts[i - 1].y), id: pts[i].id }; out.push(q); pts.splice(i, 0, q); D = 0; }
    else D += d;
  }
  while (out.length < n) out.push({ ...pts[pts.length - 1] });
  return out.slice(0, n);
}
function normCloud(points) {
  const pts = resample(points, PN);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const s = Math.max(x1 - x0, y1 - y0) || 1; let cx = 0, cy = 0;
  const q = pts.map((p) => { const r = { x: (p.x - x0) / s, y: (p.y - y0) / s, id: p.id }; cx += r.x / PN; cy += r.y / PN; return r; });
  return q.map((p) => ({ x: p.x - cx, y: p.y - cy, id: p.id }));
}
function cloudDistance(a, b, start) {
  const n = a.length, used = new Array(n).fill(false); let sum = 0, i = start;
  do { let min = Infinity, idx = 0; for (let j = 0; j < n; j++) if (!used[j]) { const d = pDist(a[i], b[j]); if (d < min) { min = d; idx = j; } } used[idx] = true; sum += (1 - ((i - start + n) % n) / n) * min; i = (i + 1) % n; } while (i !== start);
  return sum;
}
const greedyMatch = (a, b) => { const step = Math.floor(Math.sqrt(PN)); let m = Infinity; for (let i = 0; i < PN; i += step) m = Math.min(m, cloudDistance(a, b, i), cloudDistance(b, a, i)); return m; };
// digit templates: strokes in a unit box (x right, y down), several writing styles per digit
const arcP = (cx, cy, rx, ry, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const PI = Math.PI;
const DIGIT_SHAPES = [
  [0, [arcP(0.5, 0.5, 0.3, 0.48, -PI / 2, 1.5 * PI, 24)]], [0, [arcP(0.5, 0.5, 0.4, 0.48, -PI / 2, 1.5 * PI, 24)]],
  [1, [[[0.5, 0], [0.5, 1]]]], [1, [[[0.3, 0.22], [0.5, 0], [0.5, 1]]]], [1, [[[0.3, 0.22], [0.5, 0], [0.5, 1]], [[0.28, 1], [0.72, 1]]]], [1, [[[0.56, 0], [0.44, 1]]]],
  [2, [[...arcP(0.5, 0.3, 0.32, 0.28, PI * 1.05, PI * 2.2, 14), [0.12, 1], [0.9, 1]]]], [2, [[...arcP(0.5, 0.28, 0.3, 0.26, PI * 1.1, PI * 2.35, 14), [0.15, 0.98], [0.5, 0.9], [0.9, 1]]]],
  [3, [[...arcP(0.47, 0.26, 0.3, 0.25, PI * 1.15, PI * 2.5, 14), ...arcP(0.47, 0.74, 0.34, 0.26, PI * 1.5, PI * 2.85, 14)]]], [3, [[[0.15, 0.02], [0.85, 0.02], [0.45, 0.45], ...arcP(0.47, 0.72, 0.34, 0.28, PI * 1.5, PI * 2.85, 14)]]],
  [4, [[[0.62, 1], [0.62, 0], [0.1, 0.66], [0.9, 0.66]]]], [4, [[[0.6, 0], [0.1, 0.66], [0.9, 0.66]], [[0.64, 0.3], [0.64, 1]]]], [4, [[[0.22, 0], [0.16, 0.6], [0.86, 0.6]], [[0.68, 0.05], [0.68, 1]]]],
  [5, [[[0.8, 0], [0.26, 0], [0.22, 0.44], ...arcP(0.48, 0.68, 0.34, 0.3, -PI * 0.8, PI * 0.85, 14)]]], [5, [[[0.26, 0], [0.22, 0.44], ...arcP(0.48, 0.68, 0.34, 0.3, -PI * 0.8, PI * 0.85, 14)], [[0.26, 0], [0.82, 0]]]],
  [6, [[[0.72, 0.02], [0.42, 0.16], [0.24, 0.42], ...arcP(0.5, 0.7, 0.3, 0.29, PI, PI * 3, 20)]]], [6, [[[0.65, 0], [0.3, 0.35], ...arcP(0.5, 0.72, 0.28, 0.27, PI * 1.1, PI * 3.1, 20)]]],
  [7, [[[0.1, 0], [0.9, 0], [0.38, 1]]]], [7, [[[0.1, 0], [0.9, 0], [0.38, 1]], [[0.3, 0.52], [0.75, 0.52]]]], [7, [[[0.1, 0.15], [0.1, 0], [0.9, 0], [0.42, 1]]]],
  [8, [[...arcP(0.5, 0.27, 0.26, 0.26, PI * 0.5, PI * 2.5, 18), ...arcP(0.5, 0.73, 0.3, 0.27, -PI * 0.5, -PI * 2.5, 18)]]], [8, [arcP(0.5, 0.27, 0.24, 0.26, 0, PI * 2, 18), arcP(0.5, 0.73, 0.3, 0.27, 0, PI * 2, 18)]],
  [9, [[...arcP(0.48, 0.3, 0.3, 0.28, 0, PI * 2, 18), [0.78, 0.3], [0.72, 1]]]], [9, [arcP(0.48, 0.3, 0.3, 0.28, 0, PI * 2, 18), [[0.78, 0.22], [0.76, 1]]]], [9, [[...arcP(0.48, 0.3, 0.3, 0.28, 0, PI * 2, 18), [0.78, 0.3], [0.6, 1]]]],
].map(([d, strokes]) => [d, normCloud(strokes.flatMap((s, id) => s.map(([x, y]) => ({ x, y, id }))))]);
// strokes: [[{x, y}...]...] → a digit 0-9, or null when nothing was written
function recognizeDigit(strokes) {
  const pts = strokes.flatMap((s, id) => s.map((p) => ({ x: p.x, y: p.y, id })));
  if (pts.length < 2 || pathLen(pts) < 6) return null;
  const c = normCloud(pts); let best = null, bd = Infinity;
  for (const [d, t] of DIGIT_SHAPES) { const s = greedyMatch(c, t); if (s < bd) { bd = s; best = d; } }
  return best;
}

// ---- 存檔 -----------------------------------------------------------------------------------------------------------
const SAVE = 'papercraft-town-save-v2', SAVE_V1 = 'papercraft-town-save-v1';
// 存檔版本：每一步遷移只跑一次（看 saveVersion），遷移前先把舊存檔另外備份一份（papercraft-town-save-v2-backup-v<舊版本>）
// 背包格的資料：同 id、同品質、同剩餘次數才算「同一種」可以疊；魔石新品帶 uses
const newEntry = (id, extra = {}) => ({ id, ...(ITEMS[id] && ITEMS[id].type === 'stone' ? { uses: ITEMS[id].uses } : {}), ...extra });
const sameKind = (a, b) => a.id === b.id && (a.q || '') === (b.q || '') && (a.uses ?? null) === (b.uses ?? null);
function bagPut(bag, proto, n = 1) {
  const { n: _n, ...p } = proto; void _n;
  for (let k = 0; k < n; k++) { const e = bag.find((x) => sameKind(x, p) && x.n < 99); if (e) e.n++; else if (bag.length < SLOTS) bag.push({ ...p, n: 1 }); else return false; }
  return true;
}
const SAVE_VERSION = 4;
const MIGRATIONS = [
  { to: 2, note: '更新第 1 階段：玩家設定（文書模式、腳步聲音量）', run: (st) => { st.settings = { docMode: 'hand', stepVol: 0.5, ...(st.settings || {}) }; } },
  { to: 3, note: '更新第 2 階段：時間倍率 12（日期、時間、租期、任務原樣保留）、死亡與復活、最後到訪城鎮', run: (st) => { st.lastTown = st.lastTown || '風鈴鎮'; st.revive = st.revive || null; } },
  { to: 4, note: '更新第 3 階段：九個裝備欄（裝備改存 {id, q}）、魔石改成有使用次數的消耗品（從飾品欄搬回背包，取消永久加成）',
    run: (st) => {
      st.mailbox = st.mailbox || [];
      for (const e of st.bag) if (ITEMS[e.id] && ITEMS[e.id].type === 'stone' && e.uses == null) e.uses = ITEMS[e.id].uses;
      const g = st.gear || {}, obj = (v) => (typeof v === 'string' ? { id: v } : v && v.id ? v : null);
      const out = Object.fromEntries(GEAR_KEYS.map((k) => [k, obj(g[k])]));
      [['charm1', 'acc1'], ['charm2', 'acc2']].forEach(([old, to]) => {
        const v = obj(g[old]); if (!v || !ITEMS[v.id]) return;
        if (ITEMS[v.id].type === 'stone' || ITEMS[v.id].slot !== 'acc') { const p = newEntry(v.id); if (!bagPut(st.bag, p)) st.mailbox.push({ ...p, n: 1 }); }   // 魔石搬回背包（滿了進暫存區）
        else if (!out[to]) out[to] = v; else { const p = newEntry(v.id, v.q ? { q: v.q } : {}); if (!bagPut(st.bag, p)) st.mailbox.push({ ...p, n: 1 }); }
      });
      st.gear = out;                                              // 舊的 charm1／charm2 欄位就此移除，所以這一步不會重複搬
    } },
];
const fresh = () => ({ saveVersion: SAVE_VERSION, lastTown: '風鈴鎮', revive: null, money: 30000, hp: 80, bag: [{ id: 'bread', n: 2 }, { id: 'apple', n: 3 }], mailbox: [], gear: Object.fromEntries(GEAR_KEYS.map((k) => [k, null])), kills: 0,
  guild: { reg: false, name: '', pts: 0 }, quests: {}, done: {}, board: null, lodging: null, rosanna: { trust: 0, talkDay: 0, chatDay: 0, seen: [] }, settings: { docMode: 'hand', stepVol: 0.5 }, clock: { day: 1, min: 8 * 60 + 30 }, hot: ['bread', 'apple', null, null, null, null, null, null, null] });
function load() {
  const clean = (s) => {
    const st = { ...fresh(), ...s, bag: (s.bag || []).filter((e) => ITEMS[e.id] && e.n > 0), gear: { ...fresh().gear, ...(s.gear || {}) }, guild: { ...fresh().guild, ...(s.guild || {}) }, quests: s.quests || {} };
    st.hot = Array.from({ length: 9 }, (_, i) => (s.hot && ITEMS[s.hot[i]] ? s.hot[i] : s.hot ? null : fresh().hot[i]));
    // 舊版任務（沒有每日內容）：清掉，改用每天更新的公佈欄
    for (const [k, q] of Object.entries(st.quests)) if (!q || !q.def) delete st.quests[k];
    st.clock = { ...fresh().clock, ...(s.clock || {}) }; st.done = s.done || {};
    st.rosanna = { ...fresh().rosanna, ...(s.rosanna || {}) }; st.lodging = s.lodging || null;
    st.settings = { ...fresh().settings, ...(s.settings || {}) };   // 玩家設定（文書模式、腳步聲音量）：舊存檔沒有就用預設值
    // 舊版的旅館委託（床在一樓、早餐用步驟）：換成新的做法，進度重來
    for (const q of Object.values(st.quests)) {
      const k = q.def.inn && q.s === 'active' && q.def.tpl.slice(4), g = q.def.goal;
      if ((k === 'beds' && g.steps.includes('b0')) || (k === 'sheets' && !g.room) || (k === 'breakfast' && !g.plates)) { Object.assign(q.def, INN_JOB_TPL[k](qrng(q.def.day * 31 + 5))); q.found = []; q.n = 0; }
    }
    // 舊的帳簿題目措辭不清楚（沒說要把金幣也換成銀幣）：改成新的說法，答案不變
    const reword = (ln) => { const m = /^(\d+) 金幣 (\d+) 銀幣，付掉 (\d+) 銀幣後還剩$/.exec(ln.text); if (m) ln.text = `錢袋裡有 ${m[1]} 金幣 ${m[2]} 銀幣，付掉 ${m[3]} 銀幣後，全部換算成銀幣還剩多少`; };
    for (const q of Object.values(st.quests)) (q.def.goal.sheet || []).forEach(reword);
    for (const p of (st.board && st.board.list) || []) (p.goal.sheet || []).forEach(reword);
    // 版本遷移
    const v0 = s.saveVersion || 1;
    if (v0 < SAVE_VERSION) {
      try { localStorage.setItem(`${SAVE}-backup-v${v0}`, JSON.stringify(s)); } catch (e) { /* 空間不足就略過備份 */ }
      for (const m of MIGRATIONS) if (m.to > v0) m.run(st);
    }
    st.saveVersion = SAVE_VERSION;
    // 裝備格整理：只留九個位置，每格是 {id, q} 或 null；不存在的物品或放錯位置的東西退回背包（放不下就進暫存區），不會消失
    st.mailbox = Array.isArray(st.mailbox) ? st.mailbox.filter((e) => ITEMS[e.id]) : [];
    const gearIn = st.gear || {}; st.gear = {};
    for (const [k, , kind] of GEAR) {
      let v = gearIn[k]; v = typeof v === 'string' ? { id: v } : v && v.id ? v : null;
      if (v && !ITEMS[v.id]) v = null;
      if (v && ITEMS[v.id].slot !== kind) { const p = newEntry(v.id, v.q ? { q: v.q } : {}); if (!bagPut(st.bag, p)) st.mailbox.push({ ...p, n: 1 }); v = null; }
      st.gear[k] = v;
    }
    return st;
  };
  try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && Array.isArray(s.bag)) return clean(s); } catch (e) { /* 沒有存檔 */ }
  try {                                                         // 舊版存檔：金幣數 → 以「銀幣」換算（舊價格大約是現在的百分之一）
    const s = JSON.parse(localStorage.getItem(SAVE_V1));
    if (s && Array.isArray(s.bag)) {
      const st = clean({ ...s, money: (s.gold || 0) * 100 });
      if (s.equip && ITEMS[s.equip]) { const i = st.bag.findIndex((e) => e.id === s.equip); if (i >= 0) { if (--st.bag[i].n <= 0) st.bag.splice(i, 1); st.gear[ITEMS[s.equip].slot === 'offhand' ? 'offhand' : 'weapon'] = { id: s.equip }; } }
      delete st.gold; delete st.equip; return st;
    }
  } catch (e) { /* 沒有舊存檔 */ }
  return fresh();
}
function save(st) { try { localStorage.setItem(SAVE, JSON.stringify(st)); } catch (e) { /* 無痕模式等 */ } }

// ---- 主程式 ---------------------------------------------------------------------------------------------------------
// H：harness；world：{ go(to), show(h, on, delay), dust[], herbs[], inside }；inter：互動點 [{ kind, x, z, y, r, label, ... }]
// foes：[{ h, kind: 'slime' | 'spirit' }]；fx：paper-life bursts；swing：主角揮擊用的 Group；portraits：{ erin, hero }
export function initGame({ H, world, inter = [], foes: foeList = [], bosses: bossList = [], fx = null, swing = null, portraits = {} }) {
  if (H.flags.TEST) return null;
  const THREE = H.THREE;
  const st = load();
  let dying = false, safeUntil = 0, deathInfo = null;              // 死亡流程狀態（倒下中／復活保護到期時間／結算資料）
  let clock = 0;                                                   // 戰鬥時鐘（秒，真實時間）：攻擊間隔、異常狀態、加持
  const buffs = { haste: 0, hasteMul: 1, wind: false, guard: 0, guardDef: 0 };   // 魔石的暫時加持（到期時間用 clock）
  let aiming = null;                                               // 正在瞄準施放的魔石 { id }
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.className = 'pc-ui'; document.body.appendChild(root);
  const capture = new URLSearchParams(location.search).has('capture');
  root.innerHTML = `
    <div class="pc-hud"><div class="pc-chip" id="pc-clock"></div><div class="pc-chip" id="pc-moneychip"></div>
      <div class="pc-chip">HP <span class="pc-hp"><i id="pc-hpbar"></i></span><span id="pc-hpn" style="font-size:13px"></span></div>
      <div class="pc-chip" style="font-size:13px">攻擊 <span id="pc-atk"></span>　防禦 <span id="pc-def"></span></div><span id="pc-stat" style="display:contents"></span></div>
    <div class="pc-track" id="pc-track"></div>
    <button class="pc-gearbtn pc-chip" id="pc-gearbtn" title="設定（腳步聲音量等）">⚙</button>
    <div class="pc-keys pc-chip"><span class="pc-kbd">左鍵</span>攻擊 <span class="pc-kbd">Shift</span>奔跑 <span class="pc-kbd">B</span>背包 <span class="pc-kbd">C</span>裝備 <span class="pc-kbd">Q</span>任務 <span class="pc-kbd">E</span>互動</div>
    <div class="pc-stam" id="pc-stam" style="opacity:0"><i></i></div>
    <div id="pc-plates"></div>
    <div class="pc-prompt" id="pc-prompt" style="opacity:0"></div>
    <div class="pc-veil" id="pc-veil"><div class="pc-panel" id="pc-panel" role="dialog" aria-modal="true"></div></div>
    <div class="pc-talk" id="pc-talk"><div class="box"><div class="por" id="pc-por"></div><div class="who" id="pc-who"></div><div class="body"><div class="txt" id="pc-txt"></div><div class="ch" id="pc-ch"></div></div><div class="more" id="pc-more">▼ 空白鍵 / 點擊 繼續</div></div></div>
    <div class="pc-hotbar" id="pc-hotbar"></div>`;
  if (capture) { root.querySelector('.pc-keys').style.display = 'none'; root.querySelector('.pc-gearbtn').style.display = 'none'; }
  const $ = (id) => root.querySelector('#' + id);
  const veil = $('pc-veil'), panel = $('pc-panel'), prompt = $('pc-prompt');
  let mode = null, shopKey = null, bagTab = 'all', selected = -1, near = null;

  // ---- 數值、HUD ------------------------------------------------------------------------------------------------------
  // 能力值＝基礎能力＋九個裝備格的加成（依品質倍率）＋魔石加持；每次都從頭算，反覆穿脫不會累加
  const gid = (k) => (st.gear[k] ? st.gear[k].id : null);
  const itemStat = (id, q, p) => Math.round((ITEMS[id][p] || 0) * (QUALITY[q] ?? 1));
  const stats = () => {
    const s = { ...BASE };
    for (const k of GEAR_KEYS) { const g = st.gear[k]; if (g && ITEMS[g.id]) for (const p of STAT_KEYS) s[p] += itemStat(g.id, g.q, p); }
    if (buffs.guard > clock) s.def += buffs.guardDef;
    return s;
  };
  const maxHP = () => stats().hp;
  const sellPrice = (id) => Math.max(1, Math.floor(ITEMS[id].price * SELL_RATE));
  const toast = (msg) => { const t = document.createElement('div'); t.className = 'pc-toast'; t.textContent = msg; root.appendChild(t); setTimeout(() => t.remove(), 2500); };
  const count = (id) => st.bag.filter((e) => e.id === id).reduce((s, e) => s + e.n, 0);
  // 接下的委託：st.quests[id] = { def（委託內容）, s: 'active', n, found, checkin, solved }
  const actives = () => Object.values(st.quests).filter((q) => q.s === 'active');
  const guildActives = () => actives().filter((q) => !q.def.inn), innActives = () => actives().filter((q) => q.def.inn);
  const activeWhere = (f) => actives().filter((q) => f(q.def.goal, q.def));
  const progress = (q) => {
    const g = q.def.goal;
    if (g.kill) return [Math.min(q.n || 0, g.n), g.n];
    if (g.item) return [Math.min(count(g.item), g.n), g.n];
    if (g.clean) return [(q.found || []).length, g.clean];
    if (g.docs) return [q.n || 0, g.docs];
    if (g.clues) return [(q.found || []).filter((c) => g.clues.includes(c)).length, g.clues.length];
    if (g.steps) return [(q.found || []).filter((c) => g.steps.includes(c)).length, g.steps.length];
    if (g.towels) return [Math.min(q.n || 0, g.towels), g.towels];
    if (g.plates) return [Math.min(q.n || 0, g.plates), g.plates];
    return [0, 1];
  };
  const isReady = (q) => { const [a, b] = progress(q); return q.s === 'active' && a >= b; };
  // 遊戲時間與每日公佈欄
  const guildOpen = () => st.clock.min >= GUILD_OPEN && st.clock.min < GUILD_CLOSE;
  const worldMin = () => (st.clock.day - 1) * 1440 + st.clock.min;   // 世界時鐘的絕對時間（遊戲分鐘），重生計時都用它
  const warned = new Set();                                          // 打烊提醒：每天每個門檻只提醒一次
  // 換日：統一的每日刷新事件（公會公佈欄；旅館委託每天由日期決定；之後的商店庫存、NPC 行程也接在這裡）
  const newDay = (quiet = false) => {
    refreshBoard();
    if (!quiet) toast(`第 ${st.clock.day} 天開始了！公會公佈欄的委託換新了`);
    save(st);
  };
  const refreshBoard = () => {
    if (st.board && st.board.day === st.clock.day) return;
    st.board = { day: st.clock.day, list: postingsFor(st.clock.day, st.done, rankOf(st.guild.pts)) };
    for (const [k, q] of Object.entries(st.quests)) if (q.s === 'done') delete st.quests[k];   // yesterday's finished notes come down
  };
  refreshBoard();
  const hud = () => {
    const s = stats(); st.hp = Math.min(st.hp, s.hp);
    $('pc-moneychip').innerHTML = moneyHTML(st.money);
    $('pc-hpbar').style.width = (st.hp / s.hp * 100) + '%'; $('pc-hpn').textContent = `${st.hp}/${s.hp}`;
    $('pc-atk').textContent = s.atk + (s.mag && gid('weapon') && ITEMS[gid('weapon')].magic ? `+${s.mag}` : ''); $('pc-def').textContent = s.def;
    renderHot(); renderStatus();
    $('pc-track').innerHTML = actives().map((q) => { const [a, b] = progress(q), r = a >= b, d = q.def; const step = d.goal.docs && !q.checkin && !r ? '　→ 先到櫃台報到' : ''; return `<div class="t ${r ? 'ready' : ''}"><span class="pc-tag" style="background:${QTYPE[d.type]}">${d.type}</span>${d.title}　${a}/${b}${r ? (d.inn ? '　✔ 回旅館櫃台報告' : '　✔ 回公會報告') : step}</div>`; }).join('');
    renderClock();
  };
  const commit = () => { save(st); hud(); render(); };
  // ---- 快捷列 1~9 -----------------------------------------------------------------------------------------------------
  const renderHot = () => {
    $('pc-hotbar').innerHTML = st.hot.map((id, i) => {
      const it = id && ITEMS[id], n = id ? count(id) : 0, eq = !!id && GEAR_KEYS.some((k) => gid(k) === id);
      return `<div class="pc-hot ${!it ? 'empty' : !n && !eq ? 'out' : ''} ${eq ? 'eq' : ''}" data-hot="${i}" title="${it ? `${it.name}（按 ${i + 1} 使用・右鍵或拖出去清除）` : '把食物、魔石或裝備拖到這裡'}"><span class="k">${i + 1}</span>${it ? iconSVG(it) : ''}${it && n ? `<span class="n">${n}</span>` : ''}${it && it.type === 'stone' && n ? `<span class="u">${stoneEntries(id)[0][0].uses ?? it.uses}次</span>` : ''}</div>`;
    }).join('');
  };
  const useHot = (i) => {
    if (dying) return;                                             // 倒下中不能使用道具
    const id = st.hot[i]; if (!id) return;
    const it = ITEMS[id], el = $('pc-hotbar').children[i]; if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    const bi = st.bag.findIndex((e) => e.id === id);
    if (it.type === 'food') { if (bi < 0) return toast(`${it.name}已經吃完了`); eat(bi); return; }
    if (it.type === 'stone') { useStone(id); return; }
    if (it.slot) { if (bi < 0) return toast(GEAR_KEYS.some((k) => gid(k) === id) ? `「${it.name}」已經裝備中` : `背包裡沒有${it.name}`); equipAt(bi); }
  };
  const hotAssign = (id) => { if (st.hot.includes(id)) return toast(`「${ITEMS[id].name}」已經在快捷鍵 ${st.hot.indexOf(id) + 1}`); const k = st.hot.indexOf(null); if (k < 0) return toast('快捷列滿了，先拖走一個'); st.hot[k] = id; toast(`「${ITEMS[id].name}」放到快捷鍵 ${k + 1}`); commit(); };

  // ---- 背包操作 -----------------------------------------------------------------------------------------------------
  // 背包格：{ id, n, q（品質，可省略＝標準）, uses（魔石剩餘次數） }。只有「完全相同」的才會疊在一起，個別資料不會因堆疊而遺失
  const addEntry = (proto, n = 1) => bagPut(st.bag, proto, n);
  const canAdd = (proto) => st.bag.some((x) => sameKind(x, proto) && x.n < 99) || st.bag.length < SLOTS;
  const add = (id, n = 1, extra = {}) => addEntry(newEntry(id, extra), n);
  const takeAt = (i) => { const e = st.bag[i]; if (!e) return null; const { n, ...one } = e; void n; if (--e.n <= 0) st.bag.splice(i, 1); return one; };
  const remove = (id, n = 1) => { for (let k = 0; k < n; k++) { const i = st.bag.findIndex((x) => x.id === id); if (i < 0) return false; takeAt(i); } return true; };
  // 暫存區：背包滿了放不下的東西（例如舊版魔石搬回背包時），有空位就自動放回
  const deliverMailbox = () => { if (!st.mailbox || !st.mailbox.length) return 0; let moved = 0; st.mailbox = st.mailbox.filter((e) => { const { n = 1, ...p } = e; if (canAdd(p) && addEntry(p, n)) { moved += n; return false; } return true; }); if (moved) toast(`暫存區的 ${moved} 件物品放回背包了`); return moved; };
  const slotFor = (id) => { const it = ITEMS[id]; if (!it || !it.slot) return null; if (it.slot !== 'acc') return GEAR.find((g) => g[2] === it.slot)[0]; return !st.gear.acc1 ? 'acc1' : !st.gear.acc2 ? 'acc2' : 'acc1'; };
  const accepts = (slotKey, id) => { const g = GEAR.find((x) => x[0] === slotKey); return !!(g && ITEMS[id] && ITEMS[id].slot === g[2]); };
  const cantEquip = (it, slotKey) => (it.type === 'food' ? '食物不能裝備，雙擊可以吃掉' : it.type === 'stone' ? '魔石是消耗品，不能裝備；雙擊或放到快捷鍵使用'
    : it.slot && slotKey ? `「${it.name}」要裝在「${SLOT_NAME[it.slot]}」，不能放進「${GEAR.find((g) => g[0] === slotKey)[1]}」` : '這個不能裝備');
  const equipAt = (i, slotKey = null) => {
    const e = st.bag[i]; if (!e) return false;
    const it = ITEMS[e.id]; slotKey = slotKey || slotFor(e.id);
    if (!slotKey || !accepts(slotKey, e.id)) { toast(cantEquip(it, slotKey)); return false; }
    const old = st.gear[slotKey];
    if (old && e.n > 1 && !canAdd(old)) { toast('背包滿了，換不下來！'); return false; }   // 拿走一件後格子還在：換下來的要有地方放
    const one = takeAt(i); st.gear[slotKey] = { id: one.id, ...(one.q ? { q: one.q } : {}) };
    if (old) addEntry(old);
    toast(`裝備了「${it.name}」${old ? `（換下「${ITEMS[old.id].name}」）` : ''}`); selected = -1; commit(); return true;
  };
  const unequip = (slotKey) => { const g = st.gear[slotKey]; if (!g) return; if (!canAdd(g)) return toast('背包滿了！先整理一下背包'); addEntry(g); st.gear[slotKey] = null; toast(`卸下了「${ITEMS[g.id].name}」`); commit(); };
  const eat = (i) => { const e = st.bag[i], it = e && ITEMS[e.id]; if (!it || it.type !== 'food') return; if (st.hp >= maxHP()) return toast('已經吃飽了～'); takeAt(i); st.hp = Math.min(maxHP(), st.hp + it.heal); toast(`吃了「${it.name}」HP +${it.heal}`); selected = -1; commit(); };
  const useAt = (i) => { const e = st.bag[i]; if (!e) return; const it = ITEMS[e.id]; if (it.type === 'food') eat(i); else if (it.type === 'stone') { close(); useStone(e.id); } else if (it.slot) equipAt(i); else toast(`${it.name}：${it.desc}`); };
  // ---- 魔石：消耗品。只有效果成功發動才扣 1 次；先用剩餘次數少的那顆；次數用完就消失 ----
  const stoneEntries = (id) => st.bag.map((e, i) => [e, i]).filter(([e]) => e.id === id).sort((a, b) => (a[0].uses ?? 0) - (b[0].uses ?? 0));
  const spendStone = (id) => {
    const pick = stoneEntries(id)[0]; if (!pick) return -1;
    const [e, i] = pick, left = (e.uses ?? ITEMS[id].uses) - 1;
    takeAt(i);
    if (left > 0 && !addEntry({ id, uses: left })) { (st.mailbox = st.mailbox || []).push({ id, n: 1, uses: left }); toast('背包滿了，用過的魔石先放進暫存區'); }
    return left;
  };
  const badStatus = () => ['slow', 'poison', 'stink', 'bind', 'stun'].some((k) => status[k] > clock);
  const stoneDone = (id, extra = '') => { const it = ITEMS[id], left = spendStone(id); toast(`${it.use.label}！${extra}${left > 0 ? `（${it.name}剩 ${left} 次）` : `（${it.name}的力量用盡，碎掉了）`}`); commit(); };
  const useStone = (id) => {
    const it = ITEMS[id], u = it && it.use; if (!u) return;
    if (dying) return; if (!stoneEntries(id).length) return toast(`背包裡沒有${it.name}`);
    const hp = H.hero.group.position;
    if (u.kind === 'aim') { aiming = { id }; canvas.classList.add('aiming'); toast(`${u.label}：點擊地面施放（射程 ${u.range}）・右鍵或 Esc 取消`); return; }
    if (u.kind === 'heal') {
      if (st.hp >= maxHP() && !(u.cleanse && badStatus())) return toast('HP 是滿的，現在不需要使用（沒有消耗）');
      const before = st.hp; st.hp = Math.min(maxHP(), st.hp + u.heal); if (u.cleanse) { status.slow = status.poison = status.stink = status.bind = status.stun = 0; }
      if (fx) fx.spawn([hp.x, 2.5, hp.z], { count: 18, scale: 0.9 }); floatText(hp.x, 4.6, hp.z, `+${st.hp - before}`, 'item');
      return stoneDone(id, `HP +${st.hp - before}${u.cleanse ? '，異常狀態解除' : ''}`);
    }
    if (u.kind === 'buff') {
      if (u.buff === 'haste') { buffs.haste = clock + u.secs; buffs.hasteMul = u.speed; buffs.wind = !!u.wind; }
      else if (u.buff === 'guard') { buffs.guard = clock + u.secs; buffs.guardDef = u.def; }
      if (fx) fx.spawn([hp.x, 2.5, hp.z], { count: 14, scale: 0.8 });
      return stoneDone(id, `${u.secs} 秒`);
    }
  };
  const cancelAim = (quiet = false) => { if (!aiming) return; aiming = null; canvas.classList.remove('aiming'); if (!quiet) toast('取消施放（魔石沒有消耗）'); };
  const castAim = (cx, cy) => {
    const id = aiming.id, u = ITEMS[id].use, T = aimAt(cx, cy), hp = H.hero.group.position; if (!T) return;
    const d = Math.hypot(T.x - hp.x, T.z - hp.z);
    if (d > u.range) { toast(`太遠了（${d.toFixed(0)} / 射程 ${u.range}），再靠近一點`); return; }   // 目標無效：還在瞄準，不消耗
    cancelAim(true); if (!stoneEntries(id).length) return;
    ring.visible = true; ring.position.set(T.x, 0.15, T.z); ring.material.color.set(u.color);
    fxList.push({ t: 0, dur: 0.5, update: (k) => { ring.scale.setScalar(0.3 + Math.min(1, k) * u.radius); ring.material.opacity = 1 - Math.max(0, k - 0.6) / 0.4; }, end: () => { ring.visible = false; ring.material.opacity = 1; ring.material.color.set('#c9b8f0'); } });
    if (fx) fx.spawn([T.x, 1.2, T.z], { count: 26, scale: 1.2 });
    const dir = new THREE.Vector3(T.x - hp.x, 0, T.z - hp.z).normalize(), dmg = u.dmg + stats().mag; let n = 0;
    for (const f of targets()) { const p = f.h.group.position; if (Math.hypot(p.x - T.x, p.z - T.z) < u.radius) { hit(f, dmg, dir); n++; } }
    stoneDone(id, n ? `命中 ${n} 個目標` : '');
  };
  const buy = (id) => { const it = ITEMS[id]; if (st.money < it.price) return toast('錢不夠喔…'); if (!add(id)) return toast('背包滿了！'); st.money -= it.price; toast(`買了「${it.name}」（${moneyText(it.price)}）`); commit(); };
  const sell = (id) => { if (remove(id)) { st.money += sellPrice(id); toast(`賣掉「${ITEMS[id].name}」+${moneyText(sellPrice(id))}`); commit(); } };

  // ---- 面板畫面 -----------------------------------------------------------------------------------------------------
  const statTxt = (it) => { const p = []; if (it.atk) p.push(`攻擊 +${it.atk}`); if (it.def) p.push(`防禦 +${it.def}`); if (it.mag) p.push(`魔力 +${it.mag}`); if (it.hp) p.push(`HP上限 +${it.hp}`); if (it.heal) p.push(`HP +${it.heal}`); return p.length ? ` <small>${p.join('　')}</small>` : ''; };
  function shopView() {
    const sh = SHOPS[shopKey], sellable = st.bag.filter((e) => sh.buys.includes(ITEMS[e.id].type));
    return `<div class="pc-head"><h2>${sh.name}</h2><div class="pc-say">${sh.keeper}：「${sh.hello}」</div>${moneyHTML(st.money)}<button class="pc-close" data-act="close">關閉 <span class="pc-kbd">E</span></button></div>
      <div class="pc-cols"><div><p class="pc-sub">商品</p><div class="pc-list">${sh.stock.map((id) => { const it = ITEMS[id]; return `
        <div class="pc-row"><div class="pc-ico">${iconSVG(it)}</div><div class="pc-info"><div class="pc-name">${it.name}${statTxt(it)}</div><div class="pc-desc">${it.desc}</div></div>
        ${moneyHTML(it.price)}<button class="pc-btn" data-act="buy" data-id="${id}" ${st.money < it.price ? 'disabled' : ''}>購買</button></div>`; }).join('')}</div></div>
      <div><p class="pc-sub">賣出（${sh.buys.map((t) => TYPE_NAME[t]).join('、')}，半價收購）　勾選後可以一次賣很多</p>${sellView(sh)}</div></div>`;
  }
  // 多選賣出：每種東西一個勾選框和數量，底下顯示合計，一次賣掉
  let sellSel = {};
  const sellables = (sh) => { const m = new Map(); for (const e of st.bag) if (sh.buys.includes(ITEMS[e.id].type)) m.set(e.id, (m.get(e.id) || 0) + e.n); return [...m.entries()]; };
  function sellView(sh) {
    const list = sellables(sh);
    if (!list.length) return `<div class="pc-empty">背包裡沒有可以賣給這家店的東西（裝備中的要先卸下）。</div>`;
    for (const k of Object.keys(sellSel)) if (!list.some(([id]) => id === k)) delete sellSel[k];
    let total = 0, cnt = 0;
    const rows = list.map(([id, n]) => { const it = ITEMS[id], q = sellSel[id] ? Math.min(sellSel[id], n) : 0; if (q) { total += q * sellPrice(id); cnt += q; }
      return `<div class="pc-row sellrow ${q ? 'on' : ''}"><input type="checkbox" class="sel" data-sel="${id}" ${q ? 'checked' : ''}><div class="pc-ico">${iconSVG(it)}</div><div class="pc-info"><div class="pc-name">${it.name}　<small>持有 ${n}</small></div><div class="pc-desc">單價 ${moneyText(sellPrice(id))}</div></div>
        <div class="qty"><button data-q="${id}" data-d="-1">−</button><span>${q || 0}</span><button data-q="${id}" data-d="1">＋</button><button data-q="${id}" data-d="all" class="all">全</button></div></div>`; }).join('');
    return `<div class="pc-list">${rows}</div>
      <div class="sellbar"><button class="pc-btn alt" data-act="selall">全部勾選</button><button class="pc-btn alt" data-act="selnone">取消</button><span class="tot">${cnt} 件　合計 ${moneyHTML(total)}</span><button class="pc-btn" data-act="sellsel" ${cnt ? '' : 'disabled'}>賣出選取</button></div>`;
  }
  const sellSelected = () => {
    const sh = SHOPS[shopKey]; let total = 0, cnt = 0;
    for (const [id, n] of sellables(sh)) { const q = Math.min(sellSel[id] || 0, n); for (let k = 0; k < q; k++) if (remove(id)) { total += sellPrice(id); cnt++; } }
    if (!cnt) return; st.money += total; sellSel = {}; toast(`賣出了 ${cnt} 件，+${moneyText(total)}`); commit();
  };
  const reRender = () => { const top = panel.scrollTop; render(); panel.scrollTop = top; };
  panel.addEventListener('change', (e) => { const c = e.target.closest('input.sel'); if (!c || mode !== 'shop') return; const n = sellables(SHOPS[shopKey]).find(([id]) => id === c.dataset.sel)?.[1] || 0; sellSel[c.dataset.sel] = c.checked ? n : 0; reRender(); });
  panel.addEventListener('click', (e) => {
    if (mode !== 'shop') return;
    const b = e.target.closest('[data-q]'); if (b) { const id = b.dataset.q, n = sellables(SHOPS[shopKey]).find(([x]) => x === id)?.[1] || 0; const cur = sellSel[id] || 0; sellSel[id] = b.dataset.d === 'all' ? n : Math.max(0, Math.min(n, cur + +b.dataset.d)); reRender(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'selall') { for (const [id, n] of sellables(SHOPS[shopKey])) sellSel[id] = n; reRender(); }
    else if (a.dataset.act === 'selnone') { sellSel = {}; reRender(); }
    else if (a.dataset.act === 'sellsel') sellSelected();
  });
  const qName = (e) => e.q || '標準';
  const bagCells = (filter) => {
    const shown = st.bag.map((e, i) => ({ ...e, i })).filter((e) => filter === 'all' || tabOf(ITEMS[e.id]) === filter);
    const cells = [];
    for (let k = 0; k < SLOTS; k++) {
      const e = shown[k]; if (!e) { cells.push(`<div class="pc-slot" style="cursor:default"></div>`); continue; }
      const it = ITEMS[e.id], tip = `${it.name}${e.q && e.q !== '標準' ? `（${e.q}）` : ''}${it.type === 'stone' ? `　剩 ${e.uses ?? it.uses}/${it.uses} 次` : ''}${it.slot ? `　裝備位置：${SLOT_NAME[it.slot]}` : ''}`;
      cells.push(`<div class="pc-slot ${e.i === selected ? 'sel' : ''}" data-act="pick" data-i="${e.i}" title="${tip}">${iconSVG(it)}${e.n > 1 ? `<span class="n">${e.n}</span>` : ''}${it.type === 'stone' ? `<span class="u">${e.uses ?? it.uses}次</span>` : ''}${e.q && e.q !== '標準' ? `<span class="qb q-${e.q}">${e.q[0]}</span>` : ''}</div>`);
    }
    return cells.join('');
  };
  // 物品數值（含品質倍率）與「跟目前裝備比較」
  const statLine = (id, q) => STAT_KEYS.map((p) => [p, itemStat(id, q, p)]).filter(([, v]) => v).map(([p, v]) => `${{ atk: '攻擊', def: '防禦', mag: '魔力', hp: 'HP上限' }[p]} +${v}`).join('　');
  const compareTxt = (e) => {
    const it = ITEMS[e.id]; if (!it.slot) return '';
    const k = slotFor(e.id), cur = st.gear[k];
    const diff = STAT_KEYS.map((p) => [p, itemStat(e.id, e.q, p) - (cur ? itemStat(cur.id, cur.q, p) : 0)]).filter(([, v]) => v);
    const nm = { atk: '攻擊', def: '防禦', mag: '魔力', hp: 'HP' };
    return `<div class="cmp">與目前「${GEAR.find((g) => g[0] === k)[1]}」${cur ? `的${ITEMS[cur.id].name}` : '（空）'}比較：${diff.length ? diff.map(([p, v]) => `<b class="${v > 0 ? 'up' : 'down'}">${nm[p]} ${v > 0 ? '+' : ''}${v}</b>`).join('　') : '數值相同'}</div>`;
  };
  const detail = () => {
    const sel = st.bag[selected], it = sel && ITEMS[sel.id];
    if (!it) return `<div class="pc-empty">點一格看說明；雙擊可以裝備、吃掉或使用魔石，也可以把物品拖到裝備格或快捷列。${st.mailbox && st.mailbox.length ? `<br>📦 暫存區有 ${st.mailbox.reduce((s, e) => s + (e.n || 1), 0)} 件物品，背包有空位時會自動放回。` : ''}</div>`;
    const action = it.type === 'food' ? '食用' : it.type === 'stone' ? '使用' : it.slot ? '裝備' : '';
    const info = [TYPE_NAME[it.type] || '其他'];
    if (it.slot) info.push(`裝備位置：${SLOT_NAME[it.slot]}`, `品質：${qName(sel)}`);
    if (it.type === 'stone') info.push(`屬性：${it.elem}`, `效果：${it.use.label}${it.use.dmg ? `（範圍傷害 ${it.use.dmg}＋魔力）` : it.use.heal ? `（HP +${it.use.heal}${it.use.cleanse ? '、解除異常' : ''}）` : it.use.secs ? `（${it.use.secs} 秒${it.use.def ? `、防禦 +${it.use.def}` : ''}${it.use.speed ? '、移動加快、攻擊帶風屬性' : ''}）` : ''}`, `剩餘 ${sel.uses ?? it.uses}/${it.uses} 次`);
    if (it.heal) info.push(`HP +${it.heal}`);
    const sl = statLine(sel.id, sel.q);
    return `<div class="pc-ico">${iconSVG(it)}</div><div class="pc-info"><div class="pc-name">${it.name} ×${sel.n}　<small>${info.join('・')}${sl ? '・' + sl : ''}</small></div><div class="pc-desc">${it.desc}　（賣價 ${moneyText(sellPrice(sel.id))}）</div>${compareTxt(sel)}</div>
      ${action ? `<button class="pc-btn alt" data-act="hot" data-id="${sel.id}" title="放進快捷列（1~9）">設為快捷鍵</button><button class="pc-btn" data-act="use" data-i="${selected}">${action}</button>` : ''}`;
  };
  const tabs = () => `<div class="pc-tabs">${BAG_TABS.map(([k, n]) => `<button class="pc-tab ${bagTab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('')}</div>`;
  function bagView() {
    return `<div class="pc-head"><h2>背包</h2><div class="pc-say">${st.bag.length}/${SLOTS} 格　·　按 <span class="pc-kbd">C</span> 打開裝備欄</div>${moneyHTML(st.money)}<button class="pc-close" data-act="close">關閉 <span class="pc-kbd">B</span></button></div>
      ${tabs()}<div class="pc-bagdrop" data-drop="bag"><div class="pc-grid">${bagCells(bagTab)}</div></div><div class="pc-detail">${detail()}</div>`;
  }
  function gearView() {
    const s = stats(), plus = (k) => s[k] - BASE[k] ? `<span class="plus">(+${s[k] - BASE[k]})</span>` : '';
    const slot = ([k, label], col, row) => { const g = st.gear[k], it = g && ITEMS[g.id]; return `<div class="pc-gslot ${it ? 'full' : ''}" style="grid-column:${col};grid-row:${row}" data-gear="${k}" title="${it ? `${it.name}${g.q && g.q !== '標準' ? `（${g.q}）` : ''}　${statLine(g.id, g.q)}（雙擊卸下）` : label + '（空）'}">${it ? iconSVG(it) : ''}<span class="lab">${label}</span></div>`; };
    const w = gid('weapon') && ITEMS[gid('weapon')];
    const left = GEAR.slice(0, 4).map((g, r) => slot(g, 1, r + 1)).join(''), right = GEAR.slice(4).map((g, r) => slot(g, 3, r + 1)).join('');
    return `<div class="pc-head"><h2>裝備</h2><div class="pc-say">雙擊背包物品或拖到對應的格子就能裝備；雙擊或拖回背包可卸下。魔石是消耗品，放快捷鍵使用。</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">C</span></button></div>
      <div class="pc-cols gear"><div>
        <div class="pc-doll">${left}<div class="pc-portrait"><img src="${portraits.hero || ''}" alt="主角" draggable="false"></div>${right}</div>
        <div class="pc-stats">
          <div class="r"><span>冒險者</span><b>${st.guild.reg ? `${st.guild.name}（等級 ${rankOf(st.guild.pts)}）` : '尚未登記'}</b></div>
          <div class="r"><span>HP</span><b>${st.hp} / ${s.hp}${plus('hp')}</b></div>
          <div class="r"><span>攻擊</span><b>${s.atk}${plus('atk')}</b></div>
          <div class="r"><span>防禦</span><b>${s.def}${plus('def')}</b></div>
          <div class="r"><span>魔力</span><b>${s.mag}${plus('mag')}</b></div>
          <div class="r"><span>武器</span><b>${w ? w.name + (w.ranged ? '（遠程）' : w.magic ? '（魔法）' : '') : '空手'}</b></div>
          <div class="r"><span>擊倒魔物</span><b>${st.kills}</b></div>
          <div class="r"><span>錢包</span><b>${moneyHTML(st.money)}</b></div>
        </div></div>
        <div><p class="pc-sub">背包</p>${tabs()}<div class="pc-bagdrop" data-drop="bag"><div class="pc-grid">${bagCells(bagTab)}</div></div><div class="pc-detail">${detail()}</div></div>
      </div>`;
  }
  function boardView() {
    refreshBoard();
    const g = st.guild, active = guildActives().length;
    const card = g.reg ? `<div class="pc-card"><div class="rk">${rankOf(g.pts)}</div><div><b>冒險者卡片　${g.name}</b><br>完成委託 ${g.pts} 件　·　進行中 ${active}/${MAX_ACTIVE}</div></div>`
      : `<div class="pc-card"><div class="rk" style="background:#9a8a7a">?</div><div><b>還沒有冒險者卡片</b><br>接受委託前，請先到櫃台找艾琳登記成為冒險者。</div></div>`;
    // 每張委託單的樣子：用 id 當種子的固定亂數，每次打開公布欄都長得一樣（角度小，不影響閱讀與點擊）
    const noteLook = (id) => {
      let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
      const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); return ((h >>>= 0) % 10000) / 10000; };
      const tones = ['#f3e4c0', '#efdcb0', '#e9d2a2', '#f5e9cc', '#e6cb98', '#ecd8ae'];
      const torn = ['', '', '', 'torn-tr', 'torn-bl', 'torn-br'][Math.floor(r() * 6)], pin = ['', '', 'pin-brass', 'pin-nail'][Math.floor(r() * 4)];
      return { cls: `${torn} ${pin} ${r() < 0.3 ? 'curl' : ''}`,
        style: `--r:${((r() - 0.5) * 4).toFixed(2)}deg;--dy:${Math.round(r() * 16 - 4)}px;--tone:${tones[Math.floor(r() * tones.length)]};--stain:${(0.06 + r() * 0.16).toFixed(2)};--sx:${Math.round(20 + r() * 60)}%;--sy:${Math.round(15 + r() * 60)}%;--px:${Math.round(30 + r() * 40)}%;--crease:${Math.round(95 + r() * 60)}deg` };
    };
    // today's postings first, then the ones she took on earlier days (still on her list)
    const today = st.board.list, older = guildActives().filter((q) => !today.some((p) => p.id === q.def.id)).map((q) => q.def);
    return `<div class="pc-head"><h2>任務公佈欄</h2><div class="pc-say">第 ${st.clock.day} 天的委託　·　每天 0:00 換新　·　討伐、採集、勞動、文書處理、調查</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">E</span></button></div>
      ${card}<div class="pc-board">${[...today, ...older].map((d, i) => {
        const q = st.quests[d.id], [a, b] = q ? progress(q) : [0, 1];
        let act;
        if (q && q.s === 'active') act = a >= b ? `<span class="st">可以回報了！到櫃台找艾琳</span>` : `<span class="st">進行中 ${a}/${b}</span><button class="pc-btn alt" data-act="drop" data-q="${d.id}">放棄</button>`;
        else if (q && q.s === 'done') act = `<span class="st">已完成 ✔</span>`;
        else act = `<span></span><button class="pc-btn" data-act="take" data-q="${d.id}" ${!g.reg || active >= MAX_ACTIVE ? 'disabled' : ''}>接受委託</button>`;
        const look = noteLook(d.id);
        return `<div class="pc-note ${look.cls} ${d.boss ? 'boss' : ''} ${q && q.s === 'done' ? 'done' : ''}" style="${look.style}">${d.boss ? '<div class="seal" title="高危險委託">危</div>' : ''}<span class="pc-tag" style="background:${QTYPE[d.type]}">${d.type}</span>${d.day !== st.clock.day ? `<span class="pc-tag" style="background:#8a7a6a">第 ${d.day} 天</span>` : ''}
          ${d.boss ? `<span class="danger">⚠ 高危險・建議 ${d.minRank} 級以上</span>` : ''}<h3>${d.title}</h3><div class="cl">委託人：${d.client}</div><p>${d.desc}</p>
          <div class="rw">報酬：${moneyHTML(d.reward.money)}${(d.reward.items || []).map((id) => `＋${ITEMS[id].name}`).join('')}</div><div class="act">${act}</div></div>`;
      }).join('')}</div>`;
  }
  function render() {
    if (mode === 'shop') panel.innerHTML = shopView(); else if (mode === 'bag') panel.innerHTML = bagView();
    else if (mode === 'gear') panel.innerHTML = gearView(); else if (mode === 'board') panel.innerHTML = boardView(); else if (mode === 'log') panel.innerHTML = logView(); else if (mode === 'settings') panel.innerHTML = settingsView(); else if (mode === 'death') panel.innerHTML = deathView();
  }

  // ---- 任務操作 -----------------------------------------------------------------------------------------------------
  // the dust piles that any cleaning quest still needs swept, and the ledger desk, follow the quests
  const syncWorld = (delay = 0.1) => {
    const need = new Set(); for (const q of activeWhere((g) => g.clean)) for (const i of q.def.goal.piles) if (!(q.found || []).includes(i)) need.add(i);
    world.dust.forEach((h, i) => { const on = need.has(i); if (on !== !!h._shown) { h._shown = on; world.show(h, on, delay + i * 0.12); } });
    const vis = (h, on, d = delay) => { if (h && on !== !!h._shown) { h._shown = on; world.show(h, on, d); } };
    vis(world.desk, guildActives().some((q) => q.def.goal.docs && q.checkin && !isReady(q)));
    const inn = world.inn; if (!inn) return;
    const job = (k) => innActives().find((q) => q.def.tpl === 'inn-' + k);
    const bq = job('beds'), sq = job('sheets'), lq = job('lost'), fq = job('breakfast');
    for (const [tier, h] of Object.entries(inn.beds || {})) vis(h, (!!bq && !bq.found.includes('b-' + tier)) || (!!sq && sq.def.goal.room === tier && !sq.found.includes('strip')), delay);
    vis(inn.hung, !!sq && sq.found.includes('hang'));
    inn.lost.forEach((h, i) => vis(h, !!lq && !lq.found.includes('L' + i), delay + i * 0.1));
    inn.trays.forEach((h, i) => vis(h, !!fq && (fq.n || 0) > i));
  };
  const takeQuest = (id) => {
    const d = st.board.list.find((p) => p.id === id); if (!d) return;
    if (!st.guild.reg) return toast('請先到櫃台登記成為冒險者');
    if (guildActives().length >= MAX_ACTIVE) return toast(`同時最多只能接 ${MAX_ACTIVE} 個委託`);
    if (d.minRank && RANKS.findIndex(([k]) => k === rankOf(st.guild.pts)) < RANKS.findIndex(([k]) => k === d.minRank)) return toast(`這是高危險委託，需要冒險者等級 ${d.minRank} 以上（目前 ${rankOf(st.guild.pts)}）`);
    st.quests[id] = { def: d, s: 'active', n: 0, found: [], checkin: false, solved: [] };
    toast(d.goal.docs ? `接下委託「${d.title}」——先到櫃台找艾琳報到` : `接下委託「${d.title}」`); syncWorld(); commit();
  };
  const dropQuest = (id) => { if (!st.quests[id]) return; delete st.quests[id]; toast('放棄了委託'); syncWorld(); commit(); };
  const bump = (kind, extra, variant) => {     // 任務進度：kill / clean / docs / clue
    for (const q of actives()) {
      const g = q.def.goal, before = isReady(q);
      if (kind === 'kill' && g.kill === extra && (!g.variant || g.variant === variant)) q.n = (q.n || 0) + 1;
      else if (kind === 'clean' && g.clean && g.piles.includes(extra) && !q.found.includes(extra)) q.found.push(extra);
      else if (kind === 'clue' && g.clues && g.clues.includes(extra) && !q.found.includes(extra)) q.found.push(extra);
      else continue;
      if (!before && isReady(q)) toast(`「${q.def.title}」完成條件達成！回公會向艾琳報告吧`);
    }
    save(st); hud();
  };
  const turnIn = (q) => {
    const d = q.def;
    if (d.goal.item) remove(d.goal.item, d.goal.n);
    st.money += d.reward.money; for (const id of d.reward.items || []) add(id);
    const r0 = rankOf(st.guild.pts); st.guild.pts++; const r1 = rankOf(st.guild.pts);
    st.done[d.tpl] = (st.done[d.tpl] || 0) + 1;
    if (st.board && st.board.day === d.day) { const p = st.board.list.find((x) => x.id === d.id); if (p) q.s = 'done'; }
    if (q.s !== 'done') delete st.quests[d.id]; else st.quests[d.id] = { def: d, s: 'done' };
    save(st); hud(); syncWorld();
    return r1 !== r0 ? r1 : null;
  };

  // ---- 文字 RPG 對話 --------------------------------------------------------------------------------------------------
  // page：{ who: 'erin' | 'hero' | 'sys', text, choices?: [[label, fn]], input?: { value, ok(v) } }；fn 回傳新的 pages 或 null（結束）
  const NAMES = { erin: '櫃台 艾琳', hero: () => st.guild.name || '我', sys: '' };
  let talk = null, typing = null;
  const talkEl = $('pc-talk'), txtEl = $('pc-txt'), chEl = $('pc-ch'), porEl = $('pc-por'), whoEl = $('pc-who'), moreEl = $('pc-more');
  const sayTo = (pages, sticky = false) => { if (!pages || !pages.length) return endTalk(); talk = { pages, i: 0, sticky }; mode = 'talk'; talkEl.classList.add('open'); dispatchEvent(new Event('blur')); prompt.style.opacity = 0; showPage(); };
  const endTalk = () => { talk = null; clearInterval(typing); typing = null; talkEl.classList.remove('open'); if (mode === 'talk') mode = null; };
  function showPage() {
    const p = talk.pages[talk.i]; clearInterval(typing);
    const who = p.who || 'erin', name = typeof NAMES[who] === 'function' ? NAMES[who]() : NAMES[who];
    porEl.className = 'por' + (who === 'sys' ? ' none' : ''); porEl.innerHTML = who === 'sys' ? '' : `<img src="${portraits[who] || ''}" alt="">`;
    whoEl.style.display = name ? '' : 'none'; whoEl.textContent = name; whoEl.style.background = who === 'hero' ? 'var(--lilac)' : 'var(--teal)';
    txtEl.className = 'txt' + (who === 'sys' ? ' sys' : ''); chEl.innerHTML = ''; moreEl.style.display = 'none';
    const full = p.text; let k = 0; txtEl.textContent = '';
    const finish = () => { clearInterval(typing); typing = null; txtEl.textContent = full; afterType(p); };
    talk.finish = finish;
    typing = setInterval(() => { k += 2; txtEl.textContent = full.slice(0, k); if (k >= full.length) finish(); }, 28);
  }
  function afterType(p) {
    if (p.choices) {
      chEl.innerHTML = p.choices.map(([label], i) => `<button data-c="${i}" tabindex="-1"><b>${i + 1}.</b>${label}</button>`).join('');
    } else if (p.input) {
      chEl.innerHTML = `<div class="inp"><input id="pc-inp" maxlength="12" value="${p.input.value || ''}" placeholder="${p.input.placeholder || ''}"><button class="pc-btn" data-ok="1">決定</button></div>`;
      const inp = chEl.querySelector('#pc-inp'); inp.focus(); inp.select();
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submitInput(); });
    } else moreEl.style.display = '';
  }
  const choose = (i) => { const p = talk && talk.pages[talk.i]; if (!p || !p.choices || !p.choices[i]) return; sayTo(p.choices[i][1]()); };
  const submitInput = () => { const p = talk && talk.pages[talk.i]; const v = chEl.querySelector('#pc-inp')?.value.trim(); if (!v) return; sayTo(p.input.ok(v)); };
  const advance = () => {
    if (!talk) return; const p = talk.pages[talk.i];
    if (typing) { talk.finish(); return; }
    if (p.choices || p.input) return;
    if (p.then) { sayTo(p.then()); return; }
    talk.i++; if (talk.i >= talk.pages.length) endTalk(); else showPage();
  };
  talkEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) { choose(+b.dataset.c); return; } if (e.target.closest('[data-ok]')) { submitInput(); return; } if (!e.target.closest('input')) advance(); });

  const E = (text) => ({ who: 'erin', text }), ME = (text) => ({ who: 'hero', text }), SYS = (text) => ({ who: 'sys', text });
  // 艾琳的對話樹
  const erinMenu = (greet = null) => {
    const ready = guildActives().filter(isReady), toCheckIn = guildActives().filter((q) => q.def.goal.docs && !q.checkin && !isReady(q));
    const ch = [];
    if (!st.guild.reg) ch.push(['我想登記成為冒險者', registerTalk]);
    if (ready.length) ch.push([`回報任務（${ready.length} 件）`, reportTalk]);
    if (toCheckIn.length) ch.push(['我來報到，做帳簿整理的工作', () => checkInTalk(toCheckIn[0])]);
    ch.push(['有什麼工作嗎？', () => [E('委託都貼在右邊的公佈欄上喔！分成五種：討伐、採集、勞動、文書處理和調查。'), E('討伐就是打倒魔物；採集是收集指定的素材；勞動是幫忙出力氣；文書處理要坐下來算帳；調查則是去現場找線索。'),
      E('公佈欄每天半夜 0 點會換上新的委託，數量和報酬每天都不一樣。接下的委託就算過了一天也還算數，不用急～'),
      E(`帳簿整理的工作要先到我這裡報到，我會把帳簿和魔導計算機擺到大廳左邊的桌上。`),
      { ...E(`公會的營業時間是 ${hhmm(GUILD_OPEN)} 到 ${hhmm(GUILD_CLOSE)}。一次最多接 ${MAX_ACTIVE} 件，完成後回櫃台找我回報就能領報酬～`), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    if (st.guild.reg) ch.push(['看看我的冒險者卡片', () => [{ ...E(`${st.guild.name}，冒險者等級 ${rankOf(st.guild.pts)}，目前完成了 ${st.guild.pts} 件委託。${nextRankText()}`), then: () => erinMenu('還有什麼事嗎？') }]]);
    ch.push(['錢要怎麼換算？', () => [E('這個國家的錢有三種：銅幣、銀幣和金幣。'), E('100 枚銅幣可以換 1 枚銀幣，100 枚銀幣可以換 1 枚金幣。'), { ...E('一個麵包大約 80 銅幣，一把好的鐵劍要 1 金幣 60 銀幣。委託的報酬也是用這三種錢支付喔！'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['廣場上那些飄來飄去的是？', () => [E('那是小型風精靈，由風元素凝聚而成的小生命，大概只有手掌那麼大。'), E('牠們喜歡花香、清晨的微風，還有會發出清脆聲響的東西，像是風鈴。個性活潑又好奇，很少主動攻擊人……'), E('不過被打擾的話會吹起一陣怪風惡作劇，要小心喔。擊退牠們時偶爾會留下風靈羽、花香凝露，運氣好還有稀有的風之結晶！'), { ...E('最近廣場上的特別調皮，鎮長好像也在擔心，公佈欄上有相關的調查委託。'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['史萊姆是什麼樣的魔物？', () => [E('史萊姆族是由高含水凝膠構成的柔軟魔物，屬性是水。會依環境吸收的物質改變顏色、性質和攻擊方式。'),
      E('最常見的是「藍色史萊姆」，會射出黏液水彈，被打中腳會被黏住、走不快。東邊草原多是「藍綠色史萊姆」，會噴有腐蝕性的酸液彈。'),
      E('西邊森林偶爾會出現吸收了金屬的「白鐵色史萊姆」，牠的水銀彈有毒，被打中會中毒一陣子，要特別小心！'),
      E('牠們領地意識不強，但受驚或感到威脅時會主動攻擊。看到頭上冒出「！」就是要出手了，趕快移動或按 Shift 衝刺閃開～'),
      { ...E('打倒後可以拿到史萊姆凝膠、酸性膠液，運氣好還有稀有的金屬凝膠，魔石店都會收購喔。'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['這裡是什麼地方？', () => [E('這裡是「風鈴鎮」的冒險者公會！小鎮中央有水晶噴泉和市集，東邊是長滿月光草的草原，西邊的森林裡還有一座古老的風之祠。'), { ...E('北邊那條路一直走下去，就能看到王都的城堡喔。'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['先這樣，再見', () => [E(st.guild.reg ? `路上小心喔，${st.guild.name}！` : '歡迎隨時再來～')]]);
    const hello = greet || (st.guild.reg ? `歡迎回來，${st.guild.name}！今天要做什麼呢？` : '歡迎來到風鈴鎮的冒險者公會！我是櫃台的艾琳～是第一次來嗎？');
    return [{ ...E(hello), choices: ch }];
  };
  const nextRankText = () => { const i = RANKS.findIndex(([r]) => r === rankOf(st.guild.pts)); const nx = RANKS[i + 1]; return nx ? `再完成 ${nx[1] - st.guild.pts} 件就能升上 ${nx[0]} 級了！` : '已經是最高等級了，好厲害！'; };
  const registerTalk = () => [E('想成為冒險者嗎？太好了！'), E('登記很簡單，只要在這張登記表上寫下名字就可以了。'),
    { who: 'erin', text: '請寫下你的名字～', input: { value: '貓耳旅人', placeholder: '你的名字', ok: (v) => {
      st.guild = { reg: true, name: v, pts: 0 }; save(st);
      return [E(`「${v}」……好的！請稍等一下喔。`), SYS('艾琳在卡片上蓋了一個大大的印章。咚！'), SYS(`獲得了【冒險者卡片】　等級 F`), E('這就是你的冒險者卡片！大家都從 F 級開始，完成委託就能累積實績升級喔。'), { ...E('委託都貼在右邊的公佈欄上，去看看吧！'), then: () => erinMenu('還有什麼想問的嗎？') }];
    } } }];
  const reportTalk = () => {
    const pages = [], ready = guildActives().filter(isReady);
    for (const q of ready) {
      const d = q.def;
      const extra = { invest: [E('魔法陣上的痕跡、卡在遮棚裡的風靈羽、叮噹響的風鈴……'), E('原來如此！是風精靈被廣場的風鈴聲和花香吸引過來，在那裡玩耍呢。這樣鎮長就能放心了！')],
        docs: [E('我看看……每一筆都對上了，字也寫得很工整呢！幫了大忙！')], clean: [E('哇，地板亮晶晶的！大家一定會很開心～')] }[d.tpl] || [];
      pages.push(...extra);
      const up = turnIn(q);
      pages.push(E(`「${d.title}」辛苦了！這是報酬。`), SYS(`獲得 ${moneyText(d.reward.money)}${(d.reward.items || []).map((id) => `、${ITEMS[id].name}`).join('')}`));
      if (up) pages.push(SYS(`冒險者等級提升到 ${up}！`), E(`恭喜升上 ${up} 級！越來越可靠了呢～`));
    }
    pages.push({ ...E('還有其他事嗎？'), then: () => erinMenu('還有什麼事嗎？') });
    return pages;
  };
  // 帳簿整理：先報到，艾琳把帳簿和魔導計算機放到大廳左邊的桌上
  const checkInTalk = (q) => [ME('我是來做帳簿整理的！'), E(`啊，是接了「${q.def.title}」的${st.guild.name}吧？謝謝你來幫忙～`),
    E(`今天要核對的帳目有 ${q.def.goal.docs} 筆。我把帳簿和魔導計算機放在大廳左邊那張桌子上了。`),
    E('算好之後，用筆把答案一個字一個字寫在帳簿的格子裡，寫錯了可以擦掉重寫喔。'),
    { ...E('全部寫完按「交給艾琳檢查」，再回來跟我回報就可以了！'), then: () => { q.checkin = true; save(st); syncWorld(); hud(); return [SYS('（左邊桌上出現了帳簿和計算機）')]; } }];

  // ---- 開關介面 -----------------------------------------------------------------------------------------------------
  const open = (m, key = null) => { endTalk(); if (m === 'bag' || m === 'gear') deliverMailbox(); mode = m; shopKey = key; selected = -1; sellSel = {}; veil.classList.add('open'); dispatchEvent(new Event('blur')); render(); };
  const close = () => { if (mode === 'talk') { endTalk(); return; } if (mode === 'death') safeUntil = Math.max(safeUntil, clock + DEATH.safeSeconds); mode = null; ledger = null; towel = null; cook = null; veil.classList.remove('open'); panel.innerHTML = ''; };

  panel.addEventListener('click', (e) => {
    if (justDragged) return;
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') close();
    else if (act === 'buy') buy(b.dataset.id);
    else if (act === 'sell') sell(b.dataset.id);
    else if (act === 'use') useAt(+b.dataset.i);
    else if (act === 'tab') { bagTab = b.dataset.tab; selected = -1; render(); }
    else if (act === 'pick') { selected = +b.dataset.i; render(); }
    else if (act === 'hot') hotAssign(b.dataset.id);
    else if (act === 'take') takeQuest(b.dataset.q);
    else if (act === 'drop') dropQuest(b.dataset.q);
  });
  panel.addEventListener('dblclick', (e) => {
    const s = e.target.closest('.pc-slot[data-i]'); if (s) { useAt(+s.dataset.i); return; }
    const g = e.target.closest('.pc-gslot[data-gear]'); if (g) unequip(g.dataset.gear);
  });
  // 拖曳（滑鼠按住移動，觸控也可以）：背包 → 裝備格、裝備格 → 背包、裝備格 → 另一個相容的格子
  let drag = null, justDragged = false;
  const dropAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && (t.closest('.pc-hot[data-hot]') || t.closest('.pc-gslot[data-gear]') || t.closest('[data-drop="bag"]')); };
  const dragId = (from) => (from.bag !== undefined ? st.bag[from.bag]?.id : from.gear ? gid(from.gear) : st.hot[from.hot]);
  const startDrag = (e) => {
    if (e.button !== 0) return;
    const s = e.target.closest('.pc-slot[data-i]'), g = e.target.closest('.pc-gslot[data-gear]'), hb = e.target.closest('.pc-hot[data-hot]');
    const from = s ? { bag: +s.dataset.i } : g && st.gear[g.dataset.gear] ? { gear: g.dataset.gear } : hb && st.hot[+hb.dataset.hot] ? { hot: +hb.dataset.hot } : null;
    if (from) drag = { from, el: s || g || hb, x0: e.clientX, y0: e.clientY, ghost: null };
  };
  panel.addEventListener('pointerdown', startDrag);
  $('pc-hotbar').addEventListener('pointerdown', (e) => { startDrag(e); e.stopPropagation(); });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
      const id = dragId(drag.from);
      if (!id) { drag = null; return; }
      drag.ghost = document.createElement('div'); drag.ghost.className = 'pc-ghost'; drag.ghost.innerHTML = iconSVG(ITEMS[id]); root.appendChild(drag.ghost);
      drag.el.classList.add('dragging');
      panel.querySelectorAll('.pc-gslot').forEach((el) => { if (accepts(el.dataset.gear, id)) el.classList.add('ok'); });
    }
    drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    const t = dropAt(e.clientX, e.clientY);
    root.querySelectorAll('.over').forEach((el) => el !== t && el.classList.remove('over')); if (t) t.classList.add('over');
  });
  addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.ghost) { if (d.from.hot !== undefined && e.target.closest?.('.pc-hot')) useHot(d.from.hot); return; }   // a click on a hotbar slot uses it
    d.ghost.remove(); justDragged = true; setTimeout(() => { justDragged = false; }, 0);
    root.querySelectorAll('.dragging,.ok,.over').forEach((el) => el.classList.remove('dragging', 'ok', 'over'));
    const t = dropAt(e.clientX, e.clientY), from = d.from;
    if (from.hot !== undefined && (!t || t.dataset.hot === undefined)) { st.hot[from.hot] = null; commit(); return; }   // dragged off the bar: cleared
    if (!t) return;
    if (t.dataset.hot !== undefined) {                          // onto the hotbar
      const k = +t.dataset.hot, id = dragId(from);
      if (!id) return;
      if (ITEMS[id].type !== 'food' && ITEMS[id].type !== 'stone' && !ITEMS[id].slot) { toast('快捷鍵只能放食物、魔石或裝備'); return; }
      if (from.hot !== undefined) [st.hot[k], st.hot[from.hot]] = [st.hot[from.hot], st.hot[k]];
      else { const was = st.hot.indexOf(id); if (was >= 0) st.hot[was] = null; st.hot[k] = id; }
      toast(`「${ITEMS[id].name}」放到快捷鍵 ${k + 1}`); commit(); return;
    }
    if (from.hot !== undefined) return;
    if (t.dataset.gear) {
      const to = t.dataset.gear;
      if (from.bag !== undefined) equipAt(from.bag, to);
      else if (from.gear && from.gear !== to) { const a = gid(from.gear), b2 = gid(to); if (accepts(to, a) && (!b2 || accepts(from.gear, b2))) { [st.gear[to], st.gear[from.gear]] = [st.gear[from.gear], st.gear[to]]; commit(); } else toast(cantEquip(ITEMS[a], to)); }
    } else if (from.gear) unequip(from.gear);
    render();
  });
  veil.addEventListener('pointerdown', (e) => { if (e.target === veil) close(); });

  // ---- 旅館「綿羊亭」與露珊娜 ------------------------------------------------------------------------------------------
  // 露珊娜：溫順、內向、膽小、怕生、敏感、容易害羞、略帶壞心眼。信任度越高，話越多，也越會撒嬌和偷偷捉弄人
  NAMES.rosanna = '旅館 露珊娜';
  const RS = (text) => ({ who: 'rosanna', text });
  const lv = () => TRUST_LV(st.rosanna.trust);
  const addTrust = (n) => { const b = lv(); st.rosanna.trust = Math.max(0, st.rosanna.trust + n); if (lv() > b) toast(`和露珊娜的關係變成「${TRUST_NAME[lv()]}」了`); save(st); };
  const nm = () => st.guild.name || '客人';
  const timeOfDay = () => { const h = st.clock.min / 60; return h < 5 ? 'late' : h < 10 ? 'morning' : h < 17 ? 'day' : h < 22 ? 'evening' : 'late'; };
  const GREET = [
    { morning: ['啊、早、早安……歡迎光臨……綿羊亭……（聲音越來越小）'], day: ['歡、歡迎光臨……那、那個……請問……要住宿嗎……？', '（櫃台後面的毛茸茸耳朵抖了一下，過了好一會兒她才探出頭）……歡、歡迎光臨。'], evening: ['歡迎光臨……啊，外、外面天黑了……您路上……還好嗎……？'], late: ['（她被門鈴聲嚇得縮了一下）……這、這麼晚了……歡迎光臨……'] },
    { morning: [`啊……是${nm()}。早、早安……今天也……要加油喔。`], day: [`歡迎回來……啊、不是，是歡迎光臨……（臉紅）`, `……${nm()}。今天……也辛苦了。`], evening: ['傍晚的時候……旅館會變得很熱鬧……我、我比較喜歡現在這種安靜的時候……'], late: ['這麼晚還在外面……我、我有點擔心……'] },
    { morning: [`${nm()}，早安！……我剛剛有聞到麵包香，等一下要不要一起吃？`], day: ['你來啦！……啊，我、我是說……歡迎光臨。（偷偷笑）', '今天的床單是我曬的，有陽光的味道喔。'], evening: [`嘿嘿，${nm()}回來了。……我有幫你留門喔。`], late: ['你又這麼晚才回來……我一直在等……才、才沒有在等呢！'] },
    { morning: [`哼哼，我就知道${nm()}一早就會來。……早安♪`], day: ['嘿嘿……剛剛你進門的時候，我把門口的鈴鐺偷偷藏起來了，你都沒發現吧？', `${nm()}！……今天的我，有沒有一點點……不一樣？……猜不到就算了。`], evening: [`歡迎回家……啊，說錯了。……不過，說錯也沒關係吧？`], late: [`這麼晚……是不是因為想見我才來的？……開、開玩笑的！`] },
  ];
  const CHAT = [
    ['……我、我叫露珊娜。……就、就這樣。（低頭）', '（她把臉埋進毛衣的袖子裡）……對不起，我不太會……跟人說話……', '旅館的床……是、是我每天整理的……如果睡得不舒服……可、可以跟我說……', '（她偷偷看了你一眼，對上視線後馬上把頭轉開）……沒、沒事……'],
    ['我其實……很怕陌生人。不過……你好像……不太一樣。', '公會的艾琳小姐很厲害……可以跟每個人都說話。我……我也想變成那樣。', '晚上風鈴響的時候，我會偷偷到門口聽。……不、不要告訴別人喔。', '脖子上的鈴鐺？……是奶奶給我的。她說這樣我躲起來的時候，大家也找得到我……'],
    ['你知道嗎？三號房的客人每天早上都會偷拿兩個麵包……我有看到喔。（小聲）', '我最近……試著跟送牛奶的大叔說了早安。他嚇了一跳……我也嚇了一跳。', '你每次來，我都會先在櫃台後面偷看你一下，再出來。……因為要準備心情嘛。', '毛巾要摺成三折才好看……這是我唯一很有自信的事。……真的喔！'],
    ['欸嘿……剛剛你轉身的時候，我在你背上貼了一張紙條。……騙你的啦。（偷笑）', `如果${nm()}今天沒來的話……我、我才不會寂寞呢。……只會有一點點。`, '我把你常住的那間房的枕頭，偷偷換成最軟的了。……其他客人不准知道喔。', '我想變得勇敢一點……所以，下次風鈴祭……你、你可以陪我去廣場嗎？……我只是說說而已！'],
  ];
  const BYE = ['……謝、謝謝光臨……（小小聲）', '路上……小心……', `要早點回來喔，${nm()}。……我是說，旅館的門禁……旅館沒有門禁啦。`, '去吧去吧～……不過，要記得回來喔。（拉住你的袖子，又馬上放開）'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const innJob = (k) => innActives().find((q) => q.def.tpl === 'inn-' + k);
  const rosannaMenu = (greet = null) => {
    if (st.rosanna.talkDay !== st.clock.day) { st.rosanna.talkDay = st.clock.day; addTrust(2); }
    const L = lv(), ready = innActives().filter(isReady), ch = [];
    ch.push(['我想住宿', stayTalk]);
    if (count('restTicket') && !st.lodging) ch.push([`使用休息券（剩 ${count('restTicket')} 張）`, ticketTalk]);
    if (ready.length) ch.push([`工作做完了（${ready.length} 件）`, innReportTalk]);
    ch.push(['有需要幫忙的事嗎？', jobsTalk]);
    ch.push(['聊聊天', chatTalk]);
    if (st.lodging) ch.push(['我的房間', () => [RS(`${ROOM_TIERS.find((t) => t.id === st.lodging.tier).name}，${st.lodging.type === 'month' ? '月租' : '住宿'}到第 ${st.lodging.untilDay} 天的中午 12 點。……樓梯上去，走廊上的 ${ROOM_NO[st.lodging.tier]} 號房就是了。`), { ...RS(L >= 2 ? '要睡覺的話……就走那邊的樓梯喔。晚安的話……要、要記得跟我說。' : '休、休息的話……請走那邊的樓梯……'), then: () => rosannaMenu('還、還有什麼事嗎……？') }]]);
    ch.push(['先這樣，再見', () => [RS(BYE[L])]]);
    return [{ ...RS(greet || pick(GREET[L][timeOfDay()])), choices: ch }];
  };
  const chatTalk = () => {
    const L = lv(), seen = st.rosanna.seen || (st.rosanna.seen = []);
    const pool = CHAT[L].map((t, i) => [t, `${L}-${i}`]).filter(([, k]) => !seen.includes(k));
    const [line, key] = pool.length ? pick(pool) : [pick(CHAT[L]), null];
    if (key) seen.push(key);
    if (st.rosanna.chatDay !== st.clock.day) { st.rosanna.chatDay = st.clock.day; addTrust(1); }
    return [RS(line), { ...RS(L === 0 ? '……（說完這句，她就又縮回櫃台後面了）' : L === 3 ? '……嘿嘿，還想聽的話，明天再來找我聊天吧♪' : '……就、就是這樣。'), then: () => rosannaMenu('還、還有什麼事嗎……？') }];
  };
  // 住宿：選房型 → 選租法 → 報價（含浮動的原因）→ 付款
  const stayTalk = () => {
    const L = lv(), fest = festivalOf(st.clock.day);
    const intro = L === 0 ? '那、那個……房間有三種……請、請選一種……' : L === 3 ? `要住下來嗎？……嘿嘿，${nm()}要住哪一間呢？` : '房間有三種……你想要哪一種呢？';
    return [...(fest ? [RS(L === 0 ? `這、這幾天是${fest[0].replace(/（.*）/, '')}……客人很多……價、價格會比較高……對不起……` : `今天是${fest[0].replace(/（.*）/, '')}，旅客很多，價格會貴一點喔……`)] : []),
      { ...RS(intro), choices: [...ROOM_TIERS.map((t) => [`${t.name}　—　${t.desc}`, () => typeTalk(t)]), ['還、還是算了', () => rosannaMenu('……好、好的。')]] }];
  };
  const typeTalk = (tier) => [{ ...RS(`${tier.name}……要怎麼住呢？`), choices: [...STAY_TYPES.map((ty) => { const p = innPrice(tier.id, ty.id, st.clock.day, st.clock.min); return [`${ty.name}　${moneyText(p.price)}`, () => quoteTalk(tier, ty)]; }), ['再想想', () => stayTalk()]] }];
  const quoteTalk = (tier, ty) => {
    const L = lv(), p = innPrice(tier.id, ty.id, st.clock.day, st.clock.min);
    const why = p.adj.filter(([, v]) => Math.abs(v) >= 0.005).map(([n, v]) => `${n} ${v > 0 ? '+' : ''}${Math.round(v * 100)}%`).join('、') || '沒有加價或優惠';
    const lines = [SYS(`【${tier.name}・${ty.name}】原價 ${moneyText(p.base)}　→　今天 ${moneyText(p.price)}\n（${why}）`)];
    if (p.adj.some(([n]) => n === '深夜臨時入住')) lines.push(RS(L === 0 ? '這、這麼晚……要重新準備房間……所以會貴一點……對、對不起……' : L >= 3 ? '這麼晚才來，要加收「讓我等你的費用」喔。……騙你的，是深夜加價啦。' : '深夜臨時入住……要重新準備房間，所以會貴一些。'));
    return [...lines, { ...RS('這樣……可以嗎？'), choices: [[`好，就這樣（付 ${moneyText(p.price)}）`, () => payStay(tier, ty, p.price)], ['再想想', () => typeTalk(tier)]] }];
  };
  const payStay = (tier, ty, price) => {
    const L = lv();
    if (st.money < price) return [RS(L === 0 ? '啊……錢、錢好像……不太夠……對、對不起，我、我不是在怪你……' : L >= 3 ? `錢不夠喔？……要不要在這裡打工抵房錢？……開玩笑的，不過真的有工作可以幫忙喔。` : '錢……好像不太夠呢。……要、要不要先幫我做點工作？'), { ...RS('……還有其他事嗎？'), then: () => rosannaMenu('……') }];
    st.money -= price; addTrust(ty.id === 'rest' ? 2 : 4);
    if (ty.id === 'rest') { save(st); hud(); return [RS(L === 0 ? '好、好的……請、請慢慢休息……' : '好的～鑰匙給你。……睡醒了要跟我說一聲喔。'), { ...SYS(`付了 ${moneyText(price)}。在${tier.name}休息 3 小時……`), then: () => { doSleep(180, '休息了 3 小時，精神都回來了！'); return null; } }]; }
    const untilDay = ty.id === 'month' ? st.clock.day + 30 : st.clock.min < 4 * 60 ? st.clock.day : st.clock.day + 1;
    st.lodging = { tier: tier.id, type: ty.id, untilDay, untilMin: 12 * 60 }; save(st); hud();
    return [SYS(`付了 ${moneyText(price)}。${tier.name}，${ty.id === 'month' ? '月租' : '住宿'}到第 ${untilDay} 天中午 12:00。`),
      RS(ty.id === 'month' ? (L === 0 ? '月、月租……！那、那以後……每天都會見到面了……（耳朵垂下來，又慢慢豎起來）' : `一整個月！……那、那就是說，${nm()}暫時是這裡的住戶了呢。……嘿嘿。`) : (L === 0 ? '鑰、鑰匙……給您……房間在樓上……' : '鑰匙給你。房間在樓上，從那邊的樓梯上去。')),
      { ...RS('要現在……上樓休息嗎？'), choices: [['好，睡到明天早上', () => { world.go('room-' + st.lodging.tier); doSleep(minsToMorning(), null); return null; }], ['等一下再說', () => [RS(L >= 2 ? '那……想睡的時候，走那邊的樓梯就好。' : '好、好的……')]]] }];
  };
  const ticketTalk = () => { remove('restTicket'); addTrust(1); save(st); return [RS(lv() === 0 ? '啊……這、這是我寫的休息券……請、請用……' : '是我寫的休息券！……你有好好留著呢。（開心）'), { ...SYS('用了一張綿羊亭休息券，在標準房休息 3 小時……'), then: () => { doSleep(180, '休息了 3 小時，精神都回來了！'); return null; } }]; };
  // 睡覺：畫面暗下來、時間快轉、HP 回滿
  const minsToMorning = () => (st.clock.min < 7 * 60 ? 7 * 60 - st.clock.min : 1440 - st.clock.min + 7 * 60);
  const advanceClock = (mins) => { st.clock.min += mins; while (st.clock.min >= 1440) { st.clock.min -= 1440; st.clock.day++; newDay(true); } renderClock(); world.setTime?.(st.clock.min / 60); };
  const doSleep = (mins, msg) => {
    endTalk(); if (mode) close();
    const veilS = document.createElement('div'); veilS.className = 'pc-sleep'; veilS.innerHTML = '<div>Zzz……</div>'; root.appendChild(veilS);
    requestAnimationFrame(() => veilS.classList.add('on'));
    setTimeout(() => {
      advanceClock(mins); st.hp = maxHP(); status.slow = status.poison = 0; save(st); hud();
      veilS.querySelector('div').textContent = `第 ${st.clock.day} 天 ${hhmm(st.clock.min)}`;
      setTimeout(() => { veilS.classList.remove('on'); setTimeout(() => veilS.remove(), 900); toast(msg || `睡得好飽！HP 全滿了。現在是第 ${st.clock.day} 天 ${hhmm(st.clock.min)}`);
        if (!msg && lv() >= 1 && world.inside === 'inn') setTimeout(() => sayTo([RS(pick([`早、早安，${nm()}……睡得好嗎？`, '早安！……你的頭髮翹起來了喔。（偷笑）', '早安……我、我有幫你準備熱牛奶……要喝嗎？'].slice(0, lv() + 1)))]), 900); }, 1400);
    }, 900);
  };
  const sleepMenu = () => [{ ...SYS(`（${ROOM_TIERS.find((t) => t.id === st.lodging.tier).name}，住到第 ${st.lodging.untilDay} 天 12:00）軟綿綿的床……要做什麼呢？`), choices: [['睡到早上 7:00', () => { doSleep(minsToMorning(), null); return null; }], ['小睡 2 小時', () => { doSleep(120, '小睡了 2 小時，HP 全滿了！'); return null; }], ['算了', () => null]] }];
  // 二樓：有住宿，或手上有要上樓的委託（整理客房、清洗床單），才能上去；房門只開得了自己租的那間（委託需要的房間例外）
  const ROOM_NO = { small: '201', std: '202', suite: '203' };
  const upstairsJob = () => innJob('beds') || (innJob('sheets') && !innJob('sheets').found.includes('strip') ? innJob('sheets') : null);
  const canEnterRoom = (tier) => (st.lodging && st.lodging.tier === tier) || (innJob('beds') && !innJob('beds').found.includes('b-' + tier)) || (innJob('sheets') && innJob('sheets').def.goal.room === tier && !innJob('sheets').found.includes('strip'));
  // 旅館的委託
  const jobsTalk = () => {
    const L = lv(), offers = innJobsFor(st.clock.day), open = offers.filter((d) => !st.quests[d.id]);
    if (!open.length) return [RS(L === 0 ? '今、今天的工作……已經……都拜託過了……謝、謝謝……' : '今天的工作都已經拜託你了！……明天再來看看吧。'), { ...RS('……還有其他事嗎？'), then: () => rosannaMenu('……') }];
    if (innActives().length >= 2) return [RS('那、那個……你手上已經有兩件了……先、先做完那些就好……'), { ...RS('……'), then: () => rosannaMenu('……還有什麼事嗎？') }];
    const ask = L === 0 ? '那、那個……如果你有空的話……可、可以……幫我一個忙嗎……？' : L === 3 ? '有喔！……而且只能拜託你。（眨眼）' : '嗯……有兩件事想拜託你……';
    return [{ ...RS(ask), choices: [...open.map((d) => [`${d.title}（報酬 ${moneyText(d.reward.money)}${(d.reward.items || []).map((id) => '＋' + ITEMS[id].name).join('')}）`, () => takeInnJob(d)]), ['下次吧', () => [RS(L === 0 ? '好、好的……沒關係……（垂下耳朵）' : '嗯……那下次喔。')]]] }];
  };
  const takeInnJob = (d) => {
    st.quests[d.id] = { def: d, s: 'active', n: 0, found: [], checkin: true }; syncWorld(0.2); save(st); hud();
    const tip = { 'inn-beds': '客房在二樓……走樓梯上去，201、202、203 三間都要整理。備用鑰匙給你……', 'inn-sheets': `要換床單的是 ${ROOM_NO[d.goal.room]} 號房……拆下來以後，洗衣桶和曬衣架在旅館外面西邊的院子。`, 'inn-towels': '毛巾籃在左前方……要照著步驟摺喔，順序錯了會歪掉的。',
      'inn-register': '住宿名冊放在中間那張小書桌上……計算機我也擺好了。', 'inn-lost': '遺失物大概掉在大廳的四個地方……找到的話，放進櫃台旁的失物招領箱。', 'inn-breakfast': '早上 5 點到 10 點之間才能做喔……爐灶在左後方。吐司跟蛋要一直顧著，焦了就要重來……' }[d.tpl];
    return [RS(lv() === 0 ? '謝、謝謝你……！（深深鞠躬，鈴鐺叮了一聲）' : '謝謝你！……我就知道可以拜託你。'), RS(tip)];
  };
  const innReportTalk = () => {
    const pages = [];
    for (const q of innActives().filter(isReady)) {
      const d = q.def; st.money += d.reward.money; for (const id of d.reward.items || []) add(id);
      st.quests[d.id] = { def: d, s: 'done' }; addTrust(8);
      const thanks = { 'inn-beds': '床鋪好整齊……比我整理的還好……有、有點不甘心。', 'inn-sheets': '床單有陽光的味道了……今晚的客人一定會睡得很好。', 'inn-towels': '三折……你真的照著我的方法摺了……！（眼睛亮起來）',
        'inn-register': '名冊……全部都對……！我、我每次都要算好久……', 'inn-lost': '那支雨傘的主人是常客……他一定會很開心的。……那本書的主人嘛，裡面好像夾著情書喔。（小聲）', 'inn-breakfast': '早餐準備好了……客人們都說蛋煎得剛剛好。……其實是我的功勞一半喔。' }[d.tpl];
      pages.push(RS(thanks), SYS(`「${d.title}」完成！獲得 ${moneyText(d.reward.money)}${(d.reward.items || []).map((id) => '、' + ITEMS[id].name).join('')}　（露珊娜的信任 +8）`));
    }
    save(st); hud(); syncWorld();
    return [...pages, { ...RS(lv() >= 2 ? '謝謝你……有你在，真的幫了好大的忙。' : '謝、謝謝……'), then: () => rosannaMenu('還、還有什麼事嗎……？') }];
  };
  const innStep = (q) => { save(st); hud(); syncWorld(0); if (isReady(q)) toast(`「${q.def.title}」做完了！回櫃台告訴露珊娜吧`); };
  const breakfastTime = () => st.clock.min >= 5 * 60 && st.clock.min < 10 * 60;
  const innAvailable = (it) => {
    const k = it.kind;
    if (k === 'roombed') { const b = innJob('beds'), s = innJob('sheets'); return (!!b && !b.found.includes('b-' + it.tier)) || (!!s && s.def.goal.room === it.tier && !s.found.includes('strip')) || (!!st.lodging && st.lodging.tier === it.tier); }
    if (k === 'door2') return true;
    if (k === 'washtub') { const s = innJob('sheets'); return !!s && s.found.includes('strip') && !s.found.includes('wash'); }
    if (k === 'rack') { const s = innJob('sheets'); return !!s && s.found.includes('wash') && !s.found.includes('hang'); }
    if (k === 'towels') { const q = innJob('towels'); return !!q && !isReady(q); }
    if (k === 'innbook') return !!bookQ();
    if (k === 'lostitem') { const q = innJob('lost'); return !!q && !q.found.includes('L' + it.i); }
    if (k === 'lostbox') { const q = innJob('lost'); return !!q && ['L0', 'L1', 'L2', 'L3'].every((x) => q.found.includes(x)) && !q.found.includes('box'); }
    if (k === 'stove') { const q = innJob('breakfast'); return !!q && !isReady(q); }
    if (k === 'stairs') return true;
    return undefined;
  };
  const innLabel = (it) => {
    if (it.kind === 'roombed') { const b = innJob('beds'), s = innJob('sheets'); return b && !b.found.includes('b-' + it.tier) ? '整理床鋪' : s && s.def.goal.room === it.tier && !s.found.includes('strip') ? '拆下床單' : '上床休息'; }
    if (it.kind === 'door2') return `${it.label}${st.lodging && st.lodging.tier === it.tier ? '　← 你的房間' : canEnterRoom(it.tier) ? '' : '　🔒'}`;
    if (it.kind === 'stove' && !breakfastTime()) return '準備早餐（5:00～10:00）';
    return null;
  };
  const LOST_NAMES = ['一把紅色的雨傘', '一隻紫色的手套', '一本綠色封面的書', '一個金色的墜子'];
  const innInteract = (it) => {
    const k = it.kind;
    if (k === 'roombed') {
      const b = innJob('beds'), s = innJob('sheets');
      if (b && !b.found.includes('b-' + it.tier)) { b.found.push('b-' + it.tier); floatAt(it, '鋪得整整齊齊！', 'item'); innStep(b); }
      else if (s && s.def.goal.room === it.tier && !s.found.includes('strip')) { s.found.push('strip'); floatAt(it, '拆下床單，抱在懷裡', 'item'); innStep(s); toast('床單拆好了！拿到旅館外面西邊的洗衣桶去洗吧'); }
      else sayTo(sleepMenu());
      return true;
    }
    if (k === 'door2') {
      if (!canEnterRoom(it.tier)) { floatAt(it, '門鎖著', 'item'); toast(`${ROOM_NO[it.tier]} 號房的門鎖著。${st.lodging ? `你的房間是 ${ROOM_NO[st.lodging.tier]} 號房` : '要先在櫃台辦理住宿'}`); return true; }
      world.go('room-' + it.tier); toast(st.lodging && st.lodging.tier === it.tier ? `進入了你的房間（${ROOM_NO[it.tier]} 號房）` : `用露珊娜給的備用鑰匙打開了 ${ROOM_NO[it.tier]} 號房`); return true;
    }
    if (k === 'stairs') {
      if (!st.lodging && !upstairsJob()) { sayTo([SYS('（樓梯口掛著「住宿的客人請往上」的小牌子。要先到櫃台跟露珊娜辦理住宿。）')]); return true; }
      world.go('inn2'); toast('上了二樓的客房走廊'); return true;
    }
    if (k === 'washtub') { const s = innJob('sheets'); s.found.push('wash'); floatAt(it, '搓搓洗洗……洗乾淨了！', 'item'); if (fx) fx.spawn([it.x, 1.6, it.z - 1.6], { count: 16, scale: 0.8 }); innStep(s); return true; }
    if (k === 'rack') { const s = innJob('sheets'); s.found.push('hang'); floatAt(it, '晾好了～', 'item'); innStep(s); return true; }
    if (k === 'towels') { openTowels(innJob('towels')); return true; }
    if (k === 'innbook') { openLedger(bookQ()); return true; }
    if (k === 'lostitem') { const q = innJob('lost'); q.found.push('L' + it.i); floatAt(it, `撿到了${LOST_NAMES[it.i]}`, 'item'); innStep(q); return true; }
    if (k === 'lostbox') { const q = innJob('lost'); q.found.push('box'); floatAt(it, '放進失物招領箱了', 'item'); innStep(q); return true; }
    if (k === 'stove') {
      if (!breakfastTime()) { toast(`早餐要在早上 5:00～10:00 之間準備喔（現在 ${hhmm(st.clock.min)}）`); return true; }
      const q = innJob('breakfast'); if (q && !isReady(q)) openCook(q); return true;
    }
    return false;
  };
  // 摺毛巾：照著步驟按 ↔ 左右對折、↕ 上下對折、🌀 捲起來，摺錯就要重摺那一條
  const FOLD = { lr: ['↔', '左右對折'], ud: ['↕', '上下對折'], roll: ['🌀', '捲起來'] };
  let towel = null;
  function openTowels(q) {
    if (!q) return; endTalk(); mode = 'towel'; veil.classList.add('open'); dispatchEvent(new Event('blur'));
    towel = { q, step: 0, seq: null, w: 220, h: 150, rolled: false };
    newTowel(); drawTowel();
  }
  function newTowel() {
    const r = Math.random, s1 = r() < 0.5 ? 'lr' : 'ud', s2 = r() < 0.5 ? (s1 === 'lr' ? 'ud' : 'lr') : s1, s3 = r() < 0.55 ? 'roll' : (s2 === 'lr' ? 'ud' : 'lr');
    Object.assign(towel, { step: 0, seq: [s1, s2, s3], w: 220, h: 150, rolled: false, color: ['#f2b6c0', '#bfe0d0', '#f6f0e0', '#c8d4f0', '#f2dca0'][Math.floor(r() * 5)] });
  }
  function drawTowel(shake = false) {
    const q = towel.q, done = q.n || 0, need = q.def.goal.towels;
    panel.innerHTML = `<div class="pc-head"><h2>摺毛巾</h2><div class="pc-say">照著露珊娜寫的步驟摺。可以按按鈕，或用鍵盤 <span class="pc-kbd">←</span><span class="pc-kbd">→</span> 左右對折、<span class="pc-kbd">↑</span><span class="pc-kbd">↓</span> 上下對折、<span class="pc-kbd">R</span> 捲起來。</div><button class="pc-close" data-act="close">離開 <span class="pc-kbd">Esc</span></button></div>
      <div class="pc-towel"><div class="memo"><b>露珊娜的小紙條</b>${towel.seq.map((s, i) => `<div class="st ${i < towel.step ? 'ok' : i === towel.step ? 'now' : ''}">${i + 1}. ${FOLD[s][0]} ${FOLD[s][1]}${i < towel.step ? '　✔' : ''}</div>`).join('')}<div class="cnt">第 ${Math.min(done + 1, need)} / ${need} 條</div></div>
        <div class="stage"><div class="towel ${towel.rolled ? 'rolled' : ''} ${shake ? 'shake' : ''}" style="width:${towel.w}px;height:${towel.h}px;--c:${towel.color}"></div></div>
        <div class="acts">${Object.entries(FOLD).map(([k, [ic, nmx]]) => `<button class="pc-btn" data-fold="${k}">${ic} ${nmx}</button>`).join('')}</div></div>`;
  }
  function doFold(k) {
    if (!towel) return; const q = towel.q;
    if (k !== towel.seq[towel.step]) { toast(lv() >= 3 ? '啊，摺歪了～（露珊娜在旁邊偷笑）重來這一條吧' : '啊……摺歪了，重來這一條吧'); Object.assign(towel, { step: 0, w: 220, h: 150, rolled: false }); drawTowel(true); return; }
    if (k === 'lr') towel.w = Math.round(towel.w / 2); else if (k === 'ud') towel.h = Math.round(towel.h / 2); else { towel.rolled = true; towel.w = Math.max(towel.w, towel.h) * 0.7; towel.h = towel.w; }
    towel.step++;
    if (towel.step >= towel.seq.length) {
      q.n = (q.n || 0) + 1; save(st); hud(); drawTowel();
      if (isReady(q)) { toast('毛巾全部摺好了！回櫃台告訴露珊娜吧'); setTimeout(() => { if (mode === 'towel') close(); }, 1100); return; }
      setTimeout(() => { if (mode === 'towel') { newTowel(); drawTowel(); } }, 650); return;
    }
    drawTowel();
  }
  panel.addEventListener('click', (e) => { if (mode !== 'towel') return; const b = e.target.closest('[data-fold]'); if (b) doFold(b.dataset.fold); });

  // 準備早餐：麵包籃→烤架烤吐司、雞蛋籃→煎台煎荷包蛋。火候條到綠色就點它放上盤子，超過就焦掉、只能丟掉。
  const COOK_RATE = { toast: 11, egg: 8 };   // 每秒熟度：吐司約 5.5～8 秒剛好，蛋約 7.5～11 秒剛好；超過 100 就焦了
  let cook = null;
  const mixHex = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const toastCol = (d) => (d < 70 ? mixHex('#f3e3b8', '#d08a3e', d / 70) : d <= 100 ? mixHex('#d08a3e', '#8a4a1e', (d - 70) / 30) : mixHex('#8a4a1e', '#2a1a12', (d - 100) / 20));
  const eggCol = (d) => (d < 45 ? mixHex('#cfd6d2', '#fbfaf4', d / 45) : d <= 100 ? mixHex('#fbfaf4', '#f0d8a8', (d - 45) / 55) : mixHex('#f0d8a8', '#4a301a', (d - 100) / 20));
  const doneLbl = (d) => (d < 60 ? '還沒熟' : d <= 90 ? '剛剛好！' : d <= 100 ? '快焦了！' : '焦掉了');
  function openCook(q) {
    if (!q) return; endTalk(); mode = 'cook'; veil.classList.add('open'); dispatchEvent(new Event('blur'));
    const n = q.n || 0;
    cook = { q, slots: { g0: null, g1: null, p0: null, p1: null }, plates: Array.from({ length: q.def.goal.plates }, (_, i) => ({ done: i < n, toast: i < n ? 'good' : null, egg: i < n ? 'good' : null })), burnt: 0 };
    const slot = (k) => `<div class="slot ${k[0] === 'g' ? 'grill' : 'pan'}" data-cook="${k}"><div class="food"><i class="yolk"></i></div><div class="bar"><b></b></div><div class="lbl">空著</div></div>`;
    panel.innerHTML = `<div class="pc-head"><h2>協助準備早餐</h2><div class="pc-say">點 <b>麵包籃</b> 把吐司放上烤架、點 <b>雞蛋籃</b> 把蛋打到煎台上。火候條走到<b style="color:#3f8a4a">綠色</b>就點它放到盤子上；變<b style="color:#c0392b">紅色</b>就焦了，只能點它丟掉。做好 ${q.def.goal.plates} 份「吐司＋荷包蛋」。</div><button class="pc-close" data-act="close">離開 <span class="pc-kbd">Esc</span></button></div>
      <div class="pc-cook">
        <div class="bins"><button class="bin" data-cook="bread"><span class="ic">🍞</span>麵包籃</button><button class="bin" data-cook="egg"><span class="ic">🥚</span>雞蛋籃</button><div class="trash">🗑 焦掉丟掉：<b class="burnt">0</b></div></div>
        <div class="stove"><div class="zone"><div class="zt">烤架</div><div class="row">${slot('g0')}${slot('g1')}</div></div><div class="zone"><div class="zt">煎台</div><div class="row">${slot('p0')}${slot('p1')}</div></div></div>
        <div class="plates"></div>
        <div class="msg">爐火已經點好了……先放吐司還是先打蛋呢？</div>
      </div>`;
    drawCook();
  }
  function cookMsg(t) { const m = panel.querySelector('.pc-cook .msg'); if (m) m.textContent = t; }
  function drawCook() {
    if (!cook) return;
    for (const [k, it] of Object.entries(cook.slots)) {
      const el = panel.querySelector(`.slot[data-cook="${k}"]`); if (!el) continue;
      const f = el.querySelector('.food'), b = el.querySelector('.bar b'), l = el.querySelector('.lbl');
      el.classList.toggle('has', !!it); el.classList.toggle('burnt', !!it && it.d > 100); el.classList.toggle('smoke', !!it && it.d > 90);
      el.classList.toggle('ready', !!it && it.d >= 60 && it.d <= 100);
      if (!it) { f.style.background = ''; f.className = 'food'; b.style.left = '0%'; l.textContent = '空著'; continue; }
      f.className = 'food ' + it.kind; f.style.background = it.kind === 'toast' ? toastCol(it.d) : eggCol(it.d);
      b.style.left = Math.min(100, it.d) + '%'; l.textContent = doneLbl(it.d);
    }
    const ph = cook.plates.map((p, i) => `<div class="plate ${p.done ? 'done' : ''}"><div class="dish">${p.toast ? `<span class="t ${p.toast}"></span>` : ''}${p.egg ? `<span class="e ${p.egg}"><i></i></span>` : ''}</div><div class="pl">第 ${i + 1} 份${p.done ? '　✔' : ''}</div></div>`).join('');
    const pe = panel.querySelector('.pc-cook .plates'); if (pe && pe.innerHTML !== ph) pe.innerHTML = ph;
    const be = panel.querySelector('.pc-cook .burnt'); if (be) be.textContent = cook.burnt;
  }
  function cookStep() {
    if (!cook) return;
    const now = performance.now(), dt = Math.min(0.5, ((now - (cook.last || now)) / 1000)); cook.last = now;   // 用真實時間，畫面慢的時候火候也照樣走
    for (const it of Object.values(cook.slots)) if (it) { const was = it.d; it.d += COOK_RATE[it.kind] * dt; if (was <= 100 && it.d > 100) cookMsg(it.kind === 'toast' ? '啊！吐司烤焦了……' : '啊！蛋煎焦了……'); else if (was < 60 && it.d >= 60) cookMsg(it.kind === 'toast' ? '吐司烤得金黃金黃的，可以拿起來了！' : '荷包蛋熟了，可以盛起來了！'); }
    drawCook();
  }
  function cookClick(k) {
    const c = cook; if (!c) return;
    if (k === 'bread' || k === 'egg') {
      const kind = k === 'bread' ? 'toast' : 'egg', free = (kind === 'toast' ? ['g0', 'g1'] : ['p0', 'p1']).find((s) => !c.slots[s]);
      if (!free) return cookMsg(kind === 'toast' ? '烤架已經放滿了！' : '煎台已經滿了！');
      if (!c.plates.some((p) => !p.done && !p[kind])) return cookMsg(kind === 'toast' ? '吐司已經夠了，不用再烤了' : '蛋已經夠了，不用再煎了');
      c.slots[free] = { kind, d: 0 }; cookMsg(kind === 'toast' ? '把吐司放上烤架……' : '喀！把蛋打在煎台上，滋——'); return drawCook();
    }
    const it = c.slots[k]; if (!it) return;
    if (it.d > 100) { c.slots[k] = null; c.burnt++; cookMsg(it.kind === 'toast' ? '焦黑的吐司……只好丟掉了' : '煎焦的蛋……只好丟掉了'); return drawCook(); }
    if (it.d < 60) return cookMsg(it.kind === 'toast' ? '還沒烤好，再等一下下' : '蛋白還是透明的，再等一下下');
    const p = c.plates.find((pl) => !pl.done && !pl[it.kind]); if (!p) return cookMsg('盤子上都已經有了');
    p[it.kind] = it.d <= 90 ? 'good' : 'ok'; c.slots[k] = null;
    if (p.toast && p.egg) {
      p.done = true; c.q.n = (c.q.n || 0) + 1; save(st); hud(); syncWorld(0);
      if (isReady(c.q)) { cookMsg('三份早餐都做好了！'); toast(c.burnt ? `早餐做好了！（焦掉了 ${c.burnt} 個……）回櫃台告訴露珊娜吧` : '早餐做好了，一個都沒焦！回櫃台告訴露珊娜吧'); setTimeout(() => { if (mode === 'cook') close(); }, 1400); }
      else cookMsg(`第 ${c.q.n} 份早餐完成！端到餐桌上了`);
    } else cookMsg(it.kind === 'toast' ? '吐司放到盤子上了' : '荷包蛋盛到盤子上了');
    drawCook();
  }
  panel.addEventListener('click', (e) => { if (mode !== 'cook') return; const b = e.target.closest('[data-cook]'); if (b) cookClick(b.dataset.cook); });

  // ---- 互動（E） ---------------------------------------------------------------------------------------------------
  const herbOK = world.herbs.map(() => true), herbBack = world.herbs.map(() => 0);   // 採過的月光草：在世界時間 herbBack 長回來
  const investQ = () => activeWhere((g) => g.clues)[0];
  const deskQ = () => guildActives().find((q) => q.def.goal.docs && q.checkin && !isReady(q));
  const bookQ = () => innActives().find((q) => q.def.goal.docs && !isReady(q));
  const available = (it) => {
    const ia = innAvailable(it); if (ia !== undefined) return ia;
    if (it.kind === 'dust') return activeWhere((g) => g.clean).some((q) => q.def.goal.piles.includes(it.i) && !q.found.includes(it.i));
    if (it.kind === 'herb') return herbOK[it.i];
    if (it.kind === 'clue') return it.always || (!!investQ() && !investQ().found.includes(it.id));
    if (it.kind === 'desk') return !!deskQ();
    return true;
  };
  const labelOf = (it) => innLabel(it) || (it.kind === 'shop' ? SHOPS[it.type].name : it.kind === 'door' && it.to === 'room' && !guildOpen() ? '冒險者公會（打烊中・9:00 開門）' : it.label);
  const interact = (it) => {
    if (innInteract(it)) return;
    if (it.kind === 'shop') open('shop', it.type);
    else if (it.kind === 'board') open('board');
    else if (it.kind === 'npc') sayTo(it.id === 'rosanna' ? rosannaMenu() : erinMenu());
    else if (it.kind === 'desk') openLedger(deskQ());
    else if (it.kind === 'door') {
      if (it.to === 'room' && !guildOpen()) { toast(`冒險者公會已經打烊了（營業時間 ${hhmm(GUILD_OPEN)}～${hhmm(GUILD_CLOSE)}），現在是 ${hhmm(st.clock.min)}`); return; }
      world.go(it.to); toast(it.to === 'room' ? '進入了 冒險者公會' : it.to === 'inn' ? '進入了 旅館「綿羊亭」' : it.to === 'inn-up' ? '下樓回到了旅館大廳' : it.to.startsWith('inn2-') ? '回到了二樓走廊' : '回到了 風鈴鎮');
    }
    else if (it.kind === 'dust') { bump('clean', it.i); syncWorld(0); floatAt(it, '打掃乾淨！', 'item'); }
    else if (it.kind === 'herb') {
      if (!add('moonHerb')) return toast('背包滿了！');
      herbOK[it.i] = false; herbBack[it.i] = worldMin() + RESPAWN_GM.herb; world.show(world.herbs[it.i], false); floatAt(it, '+ 月光草', 'item');
      save(st); hud();
    } else if (it.kind === 'clue') {
      const pages = [SYS(CLUES[it.id])];
      const iq = investQ();
      if (iq && !it.always) { const had = iq.found.includes(it.id); bump('clue', it.id); if (!had) pages.push(SYS(`（調查進度 ${progress(iq)[0]}/3）`)); }
      sayTo(pages);
    }
  };
  // 遊戲開始時：進行中的大掃除要把還沒掃的灰塵立起來，報到過的帳簿整理要把桌上的帳簿擺出來
  syncWorld(1);
  // 上次在倒下途中關掉了網頁：懲罰當時已經扣過，這裡只把復活做完、顯示結算
  if (st.revive) setTimeout(() => finishRevive(), 600);

  // ---- 帳簿整理：帳簿（手寫答案）＋魔導計算機 ------------------------------------------------------------------------------
  const CELLS = 5, CW = 54, CH = 72;                       // 每一行 5 格，一格寫一個數字
  const docNpc = (q) => (q.def.inn ? '露珊娜' : '艾琳');     // 文書任務的交件對象
  let ledger = null;                                       // { q, lines: [{ cells: [[stroke...]...], digits: [] }], calc }
  function openLedger(q) {
    if (!q) return;
    endTalk(); mode = 'ledger'; veil.classList.add('open'); dispatchEvent(new Event('blur'));
    q.solved = q.solved || [];
    const sheet = q.def.goal.sheet, who = docNpc(q);   // 公會的文書交給艾琳，旅館的交給露珊娜
    ledger = { q, tool: 'pen', mode: st.settings.docMode === 'keys' ? 'keys' : 'hand', lines: sheet.map(() => ({ cells: Array.from({ length: CELLS }, () => []), digits: Array(CELLS).fill(null), typed: '' })), calc: { disp: '0', acc: null, op: null, fresh: true } };
    panel.innerHTML = `<div class="pc-head"><h2>${q.def.title}</h2><div class="pc-say">用魔導計算機算好，再把答案填進每一行。<b>手作模式</b>用滑鼠手寫（一格一個數字，寫錯拿橡皮擦）；<b>鍵盤輸入</b>點答案欄直接打數字，<span class="pc-kbd">Tab</span> 換下一格。兩種模式報酬一樣。</div><button class="pc-close" data-act="close">離開 <span class="pc-kbd">Esc</span></button></div>
      <div class="pc-ledger mode-${ledger.mode}"><div class="paper"><div class="ptitle">${q.def.goal.sheetTitle || '風鈴鎮冒險者公會　帳簿'}　第 ${q.def.day} 天</div>
        <div class="rate">換算：1 金幣 ＝ 100 銀幣　·　1 銀幣 ＝ 100 銅幣　·　1 金幣 ＝ 10000 銅幣</div>
        <div class="tools"><span class="modes"><button data-docmode="hand" title="用滑鼠拿鉛筆手寫">✏️ 手作模式</button><button data-docmode="keys" title="點答案欄用鍵盤輸入">⌨️ 鍵盤輸入</button></span>
          <span class="hand-only"><button data-tool="pen" class="on" title="寫字">${PENCIL_SVG}<span>鉛筆</span></button><button data-tool="eraser" title="擦掉寫錯的地方">${ERASER_SVG}<span>橡皮擦</span></button></span><span class="tip hand-only">小技巧：拿著鉛筆時，按住滑鼠<b>右鍵</b>也能擦</span></div>
        ${sheet.map((ln, i) => `<div class="line" data-l="${i}"><div class="qq">${i + 1}. ${ln.text} ＝</div>
          <div class="w"><canvas class="hand" data-l="${i}"></canvas><input class="kin" data-l="${i}" inputmode="decimal" autocomplete="off" maxlength="10" placeholder="點這裡輸入答案" aria-label="第 ${i + 1} 題答案"><span class="unit">${ln.unit}</span><span class="mark"></span></div>
          <div class="rd"><span class="read" data-l="${i}"></span><button class="pc-btn alt" data-erase="${i}" title="把這一行全部擦掉">整行擦掉</button></div></div>`).join('')}
        <div class="sub"><button class="pc-btn" data-submit="1">交給${who}檢查</button></div></div>
        <div class="calc"><div class="cname">魔導計算機</div><div class="disp" id="pc-calc">0</div><div class="keys">${['C', '←', '÷', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '=', '0', '00'].map((k) => `<button data-k="${k}" class="${'÷×−+='.includes(k) ? 'op' : k === 'C' || k === '←' ? 'fn' : ''} ${k === '=' ? 'eq' : ''} ${k === '0' ? 'zero' : ''}">${k}</button>`).join('')}</div><div class="chint">也可以用鍵盤：數字、+ - * /、Enter、Backspace</div></div></div>`;
    panel.querySelectorAll('canvas.hand').forEach((cv) => setupHand(cv, +cv.dataset.l));
    panel.querySelectorAll('input.kin').forEach((inp) => setupKeyInput(inp, +inp.dataset.l));
    sheet.forEach((ln, i) => { if (q.solved.includes(i)) markLine(i, true, ln.ans); });
    setDocMode(ledger.mode, false);
  }
  // 鍵盤輸入模式：一行一個輸入框，只收數字和一個小數點；Tab 跳下一個還沒核對過的答案欄
  function setupKeyInput(inp, li) {
    const L = ledger.lines[li];
    inp.addEventListener('input', () => {
      let v = inp.value.replace(/[^\d.]/g, ''); const dot = v.indexOf('.'); if (dot >= 0) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, '');
      if (v !== inp.value) inp.value = v;
      L.typed = v; panel.querySelector(`.line[data-l="${li}"]`)?.classList.remove('bad'); const mk = panel.querySelector(`.line[data-l="${li}"] .mark`); if (mk) mk.textContent = '';
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { inp.blur(); return; }
      if (e.key !== 'Tab') return;
      e.preventDefault();
      const all = [...panel.querySelectorAll('input.kin')].filter((x) => !x.readOnly); if (!all.length) return;
      const k = all.indexOf(inp), next = all[(k + (e.shiftKey ? all.length - 1 : 1)) % all.length]; next.focus(); next.select();
    });
  }
  // 切換手作／鍵盤：答案盡量保留（手寫辨識出的數字帶進輸入框；打好的數字在手寫格裡用工整的字顯示）
  function setDocMode(m, remember = true) {
    if (!ledger) return;
    ledger.mode = m;
    if (remember) { st.settings.docMode = m; save(st); }
    const root = panel.querySelector('.pc-ledger'); if (!root) return;
    root.classList.toggle('mode-hand', m === 'hand'); root.classList.toggle('mode-keys', m === 'keys');
    panel.querySelectorAll('[data-docmode]').forEach((b) => b.classList.toggle('on', b.dataset.docmode === m));
    ledger.lines.forEach((L, i) => {
      if (ledger.q.solved.includes(i)) return;
      const hasInk = L.cells.some((c) => c.length);
      if (m === 'keys' && hasInk) { const v = handValue(L); if (v !== null && !Number.isNaN(v)) L.typed = String(v); }
      const inp = panel.querySelector(`input.kin[data-l="${i}"]`); if (inp) inp.value = L.typed || '';
      if (m === 'hand' && L.redraw) L.redraw();
    });
    if (m === 'keys' && remember) { const first = [...panel.querySelectorAll('input.kin')].find((x) => !x.readOnly); if (first) first.focus(); }
  }
  function setupHand(cv, li) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = CELLS * CW * dpr; cv.height = CH * dpr; cv.style.width = CELLS * CW + 'px'; cv.style.height = CH + 'px';
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const L = ledger.lines[li];
    const redraw = () => {
      g.clearRect(0, 0, CELLS * CW, CH);
      g.strokeStyle = 'rgba(122,90,64,.35)'; g.setLineDash([4, 4]); g.lineWidth = 1;
      for (let c = 0; c < CELLS; c++) g.strokeRect(c * CW + 3.5, 4.5, CW - 7, CH - 9);
      g.setLineDash([]); g.strokeStyle = '#2a1a30'; g.lineWidth = 3.4; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const cell of L.cells) for (const s of cell) { g.beginPath(); s.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); }
      // 鍵盤模式打好的答案（還沒手寫過）：在格子裡用工整的字顯示
      if (L.typed && !L.cells.some((c) => c.length)) { g.fillStyle = '#3a2a4a'; g.font = 'bold 38px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...L.typed].slice(0, CELLS).forEach((ch, k) => g.fillText(ch, k * CW + CW / 2, CH / 2 + 2)); }
    };
    L.redraw = redraw; redraw();
    let cur = null, erasing = false, timer = null;
    L.dirty = new Set();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (CELLS * CW / r.width), y: (e.clientY - r.top) * (CH / r.height) }; };
    const recognizeSoon = () => { clearTimeout(timer); timer = setTimeout(() => { for (const k of L.dirty) L.digits[k] = recognizeDigit(L.cells[k]); L.dirty.clear(); showReading(li); }, 300); };
    // the eraser: rubs out only the ink under it (a stroke is cut where it passes), and drops crumbs
    const ER = 8;
    const eraseAt = (p, e) => {
      let hit = false;
      L.cells.forEach((cell, c) => {
        const out = [];
        for (const s of cell) {
          let seg = [];
          for (const pt of s) { if (Math.hypot(pt.x - p.x, pt.y - p.y) < ER) { hit = true; if (seg.length > 1) out.push(seg); seg = []; } else seg.push(pt); }
          if (seg.length > 1) out.push(seg);
        }
        if (out.length !== cell.length || out.some((s, k) => s !== cell[k])) { L.cells[c] = out; L.dirty.add(c); }
      });
      if (hit) { redraw(); crumbs(e.clientX, e.clientY, 3); recognizeSoon(); } else if (Math.random() < 0.25) crumbs(e.clientX, e.clientY, 1);
    };
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      if (ledger.q.solved.includes(li) || (e.button !== 0 && e.button !== 2)) return;
      e.preventDefault(); e.stopPropagation(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* no capture: drawing still works inside the box */ }
      if (e.button === 2 || ledger.tool === 'eraser') { erasing = true; cv.classList.add('rubbing'); eraseAt(pos(e), e); return; }
      if (L.typed && !L.cells.some((c) => c.length)) { L.typed = ''; redraw(); }   // 開始手寫：換掉鍵盤打的答案
      cur = [pos(e)];
    });
    cv.addEventListener('pointermove', (e) => {
      if (erasing) { eraseAt(pos(e), e); return; }
      if (!cur) return; const p = pos(e), q = cur[cur.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) < 1.2) return; cur.push(p); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke();
    });
    const end = () => {
      if (erasing) { erasing = false; cv.classList.remove('rubbing'); return; }
      if (!cur) return; const s = cur; cur = null;
      const cx = s.reduce((a, p) => a + p.x, 0) / s.length, c = Math.max(0, Math.min(CELLS - 1, Math.floor(cx / CW)));
      L.cells[c].push(s); L.dirty.add(c); recognizeSoon();
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  // eraser crumbs: little rubber bits that spring off the paper and fall
  const crumbs = (x, y, n) => {
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i'); d.className = 'pc-crumb';
      const sz = 2.5 + Math.random() * 3.5, dx = (Math.random() - 0.5) * 50, dy = 18 + Math.random() * 40;
      d.style.cssText = `left:${x + (Math.random() - 0.5) * 10}px;top:${y + (Math.random() - 0.5) * 6}px;width:${sz * (1 + Math.random())}px;height:${sz}px;background:${['#f2a6b0', '#e9b9a8', '#d8c8c0', '#bfa8a8'][Math.floor(Math.random() * 4)]};--dx:${dx}px;--dy:${dy}px;--r:${(Math.random() - 0.5) * 540}deg`;
      root.appendChild(d); setTimeout(() => d.remove(), 900);
    }
  };
  // 一行的答案：鍵盤模式（或還沒手寫、只有打好的字）用輸入的數字，否則用手寫辨識的數字
  const lineValue = (L) => {
    if (ledger.mode === 'keys' || (L.typed && !L.cells.some((c) => c.length))) { const s = (L.typed || '').trim(); if (!s) return null; const v = Number(s); return Number.isFinite(v) ? v : NaN; }
    return handValue(L);
  };
  const handValue = (L) => { const d = L.digits.map((x) => (x === null ? '' : String(x))); const s = d.join(''); if (!s) return null; const first = d.findIndex((x) => x), last = d.length - 1 - [...d].reverse().findIndex((x) => x); if (d.slice(first, last + 1).some((x) => !x)) return NaN; return +s; };
  function showReading(li) {
    const L = ledger.lines[li], el = panel.querySelector(`.read[data-l="${li}"]`); if (!el) return;
    const v = lineValue(L);
    el.innerHTML = L.digits.some((x) => x !== null) ? `辨識為：<b>${L.digits.map((x) => (x === null ? '＿' : x)).join(' ')}</b>${Number.isNaN(v) ? '　<span style="color:#c8453a">（中間不要空格喔）</span>' : ''}` : '';
  }
  function markLine(li, ok, ans) {
    const row = panel.querySelector(`.line[data-l="${li}"]`); if (!row) return;
    row.classList.toggle('ok', ok); row.classList.toggle('bad', !ok);
    row.querySelector('.mark').textContent = ok ? '✔' : '✘';
    if (ok && ans !== undefined) {                                    // 核對過的行：答案謄寫成工整的字
      const L = ledger.lines[li], cv = row.querySelector('canvas'), g = cv.getContext('2d'); L.cells = Array.from({ length: CELLS }, () => []); L.redraw();
      g.fillStyle = '#2a1a30'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      String(ans).split('').forEach((ch, k) => g.fillText(ch, k * CW + CW / 2, CH / 2 + 2));
      row.querySelector('[data-erase]').style.visibility = 'hidden'; row.querySelector('.read').textContent = '';
      const inp = row.querySelector('input.kin'); if (inp) { inp.value = String(ans); inp.readOnly = true; inp.tabIndex = -1; if (document.activeElement === inp) inp.blur(); }
    }
    if (!ok) { row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); }
  }
  function submitLedger() {
    const { q } = ledger, sheet = q.def.goal.sheet; let wrong = 0, empty = 0;
    sheet.forEach((ln, i) => {
      if (q.solved.includes(i)) return;
      const v = lineValue(ledger.lines[i]);
      if (v === null) { empty++; return; }
      if (v === ln.ans) { q.solved.push(i); markLine(i, true, ln.ans); } else { wrong++; markLine(i, false); }
    });
    q.n = q.solved.length; save(st); hud();
    if (isReady(q)) { toast(q.def.inn ? '住宿名冊全部核對完成！回綿羊亭櫃台告訴露珊娜吧' : '帳簿全部核對完成！回櫃台向艾琳回報吧'); syncWorld(); setTimeout(() => { if (mode === 'ledger') close(); }, 1400); }
    else toast(wrong ? `有 ${wrong} 筆對不上，再算一次看看？` : empty ? `還有 ${empty} 筆沒寫答案喔` : '');
  }
  // 魔導計算機
  const calcShow = () => { const el = $('pc-calc'); if (el) el.textContent = ledger.calc.disp; };
  const calcOp = (a, b, op) => op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? (b === 0 ? NaN : a / b) : b;
  const fmtNum = (x) => (!Number.isFinite(x) ? '錯誤' : String(Math.round(x * 1e6) / 1e6).slice(0, 12));
  function calcPress(k) {
    const c = ledger.calc;
    if (/^\d+$/.test(k)) { c.disp = c.fresh || c.disp === '0' || c.disp === '錯誤' ? (k === '00' ? '0' : k) : (c.disp + k).slice(0, 12); c.fresh = false; }
    else if (k === 'C') { Object.assign(c, { disp: '0', acc: null, op: null, fresh: true }); }
    else if (k === '←') { c.disp = c.fresh ? c.disp : c.disp.length > 1 ? c.disp.slice(0, -1) : '0'; }
    else if ('÷×−+'.includes(k)) { const v = +c.disp; c.acc = c.op && !c.fresh ? calcOp(c.acc, v, c.op) : c.acc === null || !c.op ? v : c.acc; if (c.op && !c.fresh) c.disp = fmtNum(c.acc); c.op = k; c.fresh = true; }
    else if (k === '=') { if (c.op !== null && c.acc !== null) { const r = calcOp(c.acc, +c.disp, c.op); c.disp = fmtNum(r); c.acc = null; c.op = null; c.fresh = true; } }
    calcShow();
    const b = panel.querySelector(`.calc button[data-k="${k}"]`); if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
  }
  panel.addEventListener('click', (e) => {
    if (mode !== 'ledger') return;
    const k = e.target.closest('.calc button[data-k]'); if (k) { calcPress(k.dataset.k); return; }
    const tl = e.target.closest('[data-tool]'); if (tl) { ledger.tool = tl.dataset.tool; panel.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b === tl)); panel.querySelectorAll('canvas.hand').forEach((c) => c.classList.toggle('eraser', ledger.tool === 'eraser')); return; }
    const dm = e.target.closest('[data-docmode]'); if (dm) { setDocMode(dm.dataset.docmode); return; }
    const er = e.target.closest('[data-erase]'); if (er) { const L = ledger.lines[+er.dataset.erase]; L.cells = Array.from({ length: CELLS }, () => []); L.digits = Array(CELLS).fill(null); L.typed = ''; const ki = panel.querySelector(`input.kin[data-l="${er.dataset.erase}"]`); if (ki) ki.value = ''; L.redraw(); showReading(+er.dataset.erase); panel.querySelector(`.line[data-l="${er.dataset.erase}"]`).classList.remove('bad'); panel.querySelector(`.line[data-l="${er.dataset.erase}"] .mark`).textContent = ''; return; }
    if (e.target.closest('[data-submit]')) submitLedger();
  });
  const calcKeyOf = (e) => { if (/^(Digit|Numpad)(\d)$/.test(e.code)) return e.code.slice(-1); return { NumpadAdd: '+', NumpadSubtract: '−', NumpadMultiply: '×', NumpadDivide: '÷', Enter: '=', NumpadEnter: '=', Backspace: '←', Delete: 'C', Equal: e.shiftKey ? '+' : '=', Minus: '−', Slash: '÷' }[e.code] || (e.key === '*' ? '×' : e.key === '+' ? '+' : null); };

  // ---- 任務清單（Q） ---------------------------------------------------------------------------------------------------
  const HINTS = { slime: '史萊姆在小鎮周圍的草地上；東邊草原多是藍綠色，西邊森林有稀有的白鐵色。', teal: '東邊月光草原附近的藍綠色史萊姆。', metal: '西邊森林、風之祠附近的白鐵色史萊姆（水銀彈有毒）。',
    spirit: '小型風精靈在廣場的噴泉附近飄來飄去。', herb: '到東邊的月光草原，找會發藍光的花，靠近按 E 採集。', feather: '擊退廣場上的小型風精靈，有機會掉落風靈羽。',
    gel: '擊倒史萊姆有機會掉落史萊姆凝膠。', acid: '擊倒藍綠色史萊姆有機會掉落酸性膠液。', clean: '冒險者公會大廳地板上的灰塵堆，靠近按 E 打掃。',
    invest: '廣場的魔法陣、攤位的遮棚、路燈，靠近按 E 調查。', beetles: '村子西邊的甲蟲平原，霸甲蟲王的周圍。',
    boss_bear: '沿著西邊的土路走，過了「迷夢森林」的路牌，森林深處的空地上。牠在睡覺——一被吵醒就會爆走！',
    boss_king: '再往西走到「甲蟲平原」，焦黑的田地中央。注意地上的紅圈，那是炮彈的落點！',
    boss_spider: '最西邊的「紫晶礦坑」。被電網打中會被束縛、麻痺；使用風之魔石（風之加護）或裝備風之結晶，攻擊就能打出弱點傷害。',
    mat_pelt: '擊倒迷夢熊必定掉落迷夢熊毛皮。', mat_silk: '擊倒紫霆蛛后必定掉落帶電蛛絲。', mat_armor: '擊倒霸甲蟲王必定掉落霸甲蟲硬甲。', mat_shell: '擊倒甲蟲平原的糞甲蟲寶有機會掉落。',
    'inn-beds': '走綿羊亭的樓梯上二樓，201、202、203 三間客房的床都要整理（靠近按 E）。', 'inn-sheets': '上二樓到指定的客房拆床單 → 旅館外面西邊院子的洗衣桶洗 → 旁邊的曬衣架晾。', 'inn-towels': '綿羊亭左前方的毛巾籃，按 E 開始摺。',
    'inn-register': '綿羊亭中間的小書桌上有住宿名冊，按 E 開始登記。', 'inn-lost': '撿起大廳各處的遺失物，再放進櫃台旁的失物招領箱。', 'inn-breakfast': '早上 5:00～10:00 到綿羊亭左後方的爐灶按 E：烤吐司、煎荷包蛋，做好三份早餐。' };
  const hintOf = (q) => q.def.tpl === 'docs' ? (q.checkin ? '到公會大廳左邊的桌子（帳簿和計算機），靠近按 E 開始核對。' : '先到公會櫃台找艾琳報到。') : HINTS[q.def.tpl];
  function logView() {
    const act = actives(), done = Object.entries(st.done);
    const reward = (d) => `${moneyHTML(d.reward.money)}${(d.reward.items || []).map((id) => `＋${ITEMS[id].name}`).join('')}`;
    return `<div class="pc-log"><div class="pc-head"><h2>任務清單</h2><div class="pc-say">第 ${st.clock.day} 天 ${hhmm(st.clock.min)}　·　進行中 ${act.length}/${MAX_ACTIVE}　·　${st.guild.reg ? `冒險者 ${st.guild.name}（等級 ${rankOf(st.guild.pts)}）` : '尚未登記冒險者'}</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">Q</span></button></div>
      ${act.length ? act.map((q) => { const d = q.def, [a, b] = progress(q), r = a >= b; return `<div class="q"><span class="pc-tag" style="background:${QTYPE[d.type]}">${d.type}</span><span class="pc-tag" style="background:#8a7a6a">第 ${d.day} 天的委託</span>
        <h3>${d.title}${r ? '　✔' : ''}</h3><div class="pc-desc">委託人：${d.client}</div><p>${d.desc}</p><div class="prog"><i style="width:${Math.round(a / b * 100)}%"></i></div>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13px;font-weight:700"><span>進度 ${a} / ${b}</span><span>報酬：${reward(d)}</span></div>
        <div class="hint">${r ? (d.inn ? '✔ 條件達成！回綿羊亭櫃台找露珊娜回報（24 小時營業）' : '✔ 條件達成！回冒險者公會找艾琳回報（營業 9:00～22:00）') : '提示：' + hintOf(q)}</div></div>`; }).join('')
        : `<div class="pc-empty">目前沒有接取的任務。到冒險者公會的任務公佈欄看看吧！（營業 9:00～22:00）</div>`}
      ${done.length ? `<p class="pc-sub" style="margin-top:14px">完成紀錄</p><div class="pc-desc">${done.map(([tpl, n]) => `${QUEST_TPL[tpl] ? QUEST_TPL[tpl](qrng(1)).title : tpl}（${n} 次）`).join('、')}</div>` : ''}</div>`;
  }

  // ---- 鍵盤 -------------------------------------------------------------------------------------------------------
  const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  let shiftDown = false;
  // Shift: read from every key event's modifier state too (an input method can swallow the Shift key's own event)
  addEventListener('keyup', (e) => { shiftDown = e.code === 'ShiftLeft' || e.code === 'ShiftRight' ? false : e.shiftKey; }, true);
  addEventListener('blur', () => { shiftDown = false; });
  addEventListener('pointermove', (e) => { if (!e.shiftKey) shiftDown = false; });   // Shift let go while the window had no key events
  addEventListener('keydown', (e) => {
    shiftDown = e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift' ? true : e.shiftKey;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (aiming && !mode && e.code === 'Escape') { e.preventDefault(); cancelAim(); return; }   // 取消魔石瞄準（不消耗）
    if (mode === 'talk') {
      if (e.target && e.target.tagName === 'INPUT') return;
      if (e.code === 'Escape') { e.preventDefault(); endTalk(); return; }
      if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code) && !e.repeat) { e.preventDefault(); advance(); return; }   // choices: click one or press its number
      const d = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (d) { e.preventDefault(); if (!typing) choose(+d[2] - 1); return; }
      if (MOVE.has(e.code) || ['KeyB', 'KeyC', 'KeyQ'].includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    if (e.target && e.target.tagName === 'INPUT') return;
    if (mode === 'towel') {                                       // 摺毛巾：方向鍵摺、R 捲
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      const f = { ArrowLeft: 'lr', ArrowRight: 'lr', ArrowUp: 'ud', ArrowDown: 'ud', KeyR: 'roll', Digit1: 'lr', Digit2: 'ud', Digit3: 'roll' }[e.code];
      e.stopImmediatePropagation(); e.preventDefault(); if (f && !e.repeat) doFold(f); return;
    }
    if (mode === 'cook') {                                        // 做早餐：只用滑鼠，鍵盤不讓她走動
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      e.stopImmediatePropagation(); e.preventDefault(); return;
    }
    if (mode === 'ledger') {                                      // 帳簿：鍵盤給計算機用
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      const k = calcKeyOf(e); if (k) { e.preventDefault(); calcPress(k); return; }
      if (MOVE.has(e.code) || ['KeyB', 'KeyC', 'KeyQ', 'KeyE'].includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    const d = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (d && !e.repeat && (!mode || mode === 'bag' || mode === 'gear')) { e.preventDefault(); useHot(+d[2] - 1); return; }
    if (e.code === 'KeyB' && !e.repeat) { e.preventDefault(); if (mode === 'bag') close(); else open('bag'); return; }
    if (e.code === 'KeyC' && !e.repeat) { e.preventDefault(); if (mode === 'gear') close(); else open('gear'); return; }
    if (e.code === 'KeyQ' && !e.repeat) { e.preventDefault(); if (mode === 'log') close(); else open('log'); return; }
    if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); if (mode === 'shop' || mode === 'board') close(); else if (!mode && near) interact(near); return; }
    if (e.code === 'Escape' && mode) { e.preventDefault(); close(); return; }
    if (mode && MOVE.has(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  $('pc-hotbar').addEventListener('contextmenu', (e) => { const hb = e.target.closest('.pc-hot[data-hot]'); if (!hb) return; e.preventDefault(); if (st.hot[+hb.dataset.hot]) { st.hot[+hb.dataset.hot] = null; commit(); } });

  // ---- 戰鬥 -----------------------------------------------------------------------------------------------------------
  // 主角：滑鼠左鍵往游標方向攻擊。弓：箭朝點擊方向飛；法杖：在點擊處展開魔法陣；劍、匕首：只砍左右兩側，要靠近並與魔物平行才打得到
  // 魔物：受到威脅（靠近、被打）會蓄力（頭上出現「！」）後射出彈幕；被打中才扣血，走開或衝刺就能閃躲
  const scene = H.scene, v = new THREE.Vector3(), canvas = H.renderer.domElement;
  const toScreen = (x, y, z) => { v.set(x, y, z).project(H.camera); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, v.z]; };
  const floatText = (x, y, z, text, cls = '') => { const [sx, sy] = toScreen(x, y, z); const d = document.createElement('div'); d.className = 'pc-float ' + cls; d.textContent = text; d.style.left = sx + 'px'; d.style.top = sy + 'px'; root.appendChild(d); setTimeout(() => d.remove(), 950); };
  const floatAt = (it, text, cls) => floatText(it.x, it.y || 2, it.z, text, cls);
  const paperMat = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const arcShape = new THREE.Shape(); arcShape.absarc(0, 0, 1.6, -1.1, 1.1, false); arcShape.absarc(0.35, 0, 1.15, 1.0, -1.0, true);
  const slash = new THREE.Group(), slashFill = new THREE.Mesh(new THREE.ShapeGeometry(arcShape, 24), paperMat('#fff6e0')), slashEdge = new THREE.Mesh(new THREE.ShapeGeometry(arcShape, 24), paperMat('#3a2412'));
  slashEdge.scale.setScalar(1.06); slashEdge.position.z = -0.02; slash.add(slashEdge, slashFill); slash.visible = false; scene.add(slash);
  const ringShape = new THREE.Shape(); ringShape.absarc(0, 0, 1, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 0.8, 0, Math.PI * 2, true); ringShape.holes.push(hole);
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(ringShape, 48), paperMat('#c9b8f0')); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  const arrowT = new THREE.Group(); { const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.12), paperMat('#8a5a34')); const head = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0.7, -0.18), new THREE.Vector2(1.05, 0), new THREE.Vector2(0.7, 0.18)])), paperMat('#e8edf0')); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), paperMat('#e0603f')); fl.position.x = -0.6; arrowT.add(shaft, head, fl); }
  const shotGeo = new THREE.CircleGeometry(0.34, 20), shotEdge = new THREE.CircleGeometry(0.42, 20);
  const makeShot = (color) => { const g = new THREE.Group(); const e = new THREE.Mesh(shotEdge, paperMat('#3a2412')); const f = new THREE.Mesh(shotGeo, paperMat(color)); const hl = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), paperMat('#ffffff')); e.position.z = -0.01; hl.position.set(-0.1, 0.1, 0.01); g.add(e, f, hl); return g; };
  const fxList = [], shots = [];
  const status = { slow: 0, poison: 0, poisonTick: 0, stink: 0, bind: 0, stun: 0 };
  let cool = 0, flipUntil = 0, flipSide = 1;
  const lvMul = (lv) => 1 + 0.15 * (lv - 1);
  const foes = foeList.map((f) => {
    const key = f.kind === 'spirit' ? 'spirit' : (FOES[f.variant] ? f.variant : 'blue'), D = FOES[key];
    const lv = D.lv[0] + Math.floor(Math.random() * (D.lv[1] - D.lv[0] + 1)), max = Math.round(D.hp * lvMul(lv));
    return { ...f, key, D, lv, max, hp: max, dead: false, home: f.h.group.position.clone(), respawn: 0, aggro: 0, cd: 1 + Math.random() * 2, wind: 0, hurtAt: -9 };
  });
  const facing = () => (H.hero && H.hero.pivot.scale.x < 0 ? -1 : 1);
  const camRight = () => new THREE.Vector3(1, 0, 0).applyQuaternion(H.camera.quaternion).setY(0).normalize();
  const hurt = (d, why, killer) => {
    if (dying || clock < safeUntil) return;                        // 倒下中、復活保護中不再受傷
    st.hp -= d; const hp = H.hero.group.position; floatText(hp.x, 4.2, hp.z, `-${d}`, 'hurt'); if (why) toast(why);
    if (st.hp <= 0) { st.hp = 0; die(killer || '魔物', why); return; }
    save(st); hud();
  };
  // ---- 死亡與復活 ----------------------------------------------------------------------------------------------------
  // 懲罰在倒下的同一瞬間結算並存檔（st.revive 記錄這次死亡）：只算一次，重新整理或重複觸發都不會再扣
  const questNeeds = (id) => actives().some((q) => q.def.goal.item === id);
  const die = (killer, why) => {
    if (dying || st.revive) return;
    dying = true;
    const lostMoney = Math.min(DEATH.moneyCap, Math.floor(st.money * DEATH.moneyPct)); st.money -= lostMoney;
    const pool = st.bag.filter((e) => { const it = ITEMS[e.id]; return it && it.type === 'material' && it.price <= DEATH.matMaxPrice && !questNeeds(e.id); });
    const lostMats = [];
    for (let i = 0; i < DEATH.matStacks && pool.length; i++) {
      const e = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], n = Math.max(1, Math.floor(e.n * DEATH.matPct));
      remove(e.id, n); lostMats.push([e.id, n]);
    }
    const town = TOWNS[st.lastTown] ? st.lastTown : DEFAULT_TOWN;
    st.revive = { killer, why: why || '', lostMoney, lostMats, town };
    status.slow = status.poison = status.stink = status.bind = status.stun = 0;
    endTalk(); if (mode) close();
    save(st); hud();
    // 紙片角色像失去支撐一樣往後摺倒 → 畫面變黑 → 回到城鎮
    const piv = H.hero.pivot;
    fxList.push({ t: 0, dur: 0.9, update: (k) => { const e = Math.min(1, k); piv.rotation.x = -1.45 * e * e; } });
    const veilD = document.createElement('div'); veilD.className = 'pc-sleep'; veilD.innerHTML = '<div>……</div>'; root.appendChild(veilD);
    setTimeout(() => veilD.classList.add('on'), 700);
    setTimeout(() => {
      piv.rotation.x = 0; world.go(TOWNS[town].revive);
      finishRevive();
      setTimeout(() => { veilD.classList.remove('on'); setTimeout(() => veilD.remove(), 900); }, 600);
    }, 1900);
  };
  // 復活：恢復 HP、短暫保護、顯示結算框（頁面在倒下途中被重新整理時，載入後也從這裡接著完成，不會再扣一次）
  const finishRevive = () => {
    const r = st.revive; if (!r) return;
    st.hp = Math.max(1, Math.round(maxHP() * DEATH.reviveHpPct)); st.revive = null; dying = false; safeUntil = clock + DEATH.safeSeconds;
    save(st); hud();
    deathInfo = r; open('death');
  };
  function deathView() {
    const r = deathInfo || {}, who = r.killer === '中毒' ? '冒險者，你因為中毒倒下了。' : `冒險者，你被${r.killer}擊倒了。`;
    const mats = (r.lostMats || []).map(([id, n]) => `${ITEMS[id] ? ITEMS[id].name : id} ×${n}`).join('、');
    return `<div class="pc-death"><div class="pc-head"><h2>倒下了……</h2><div class="pc-say">${who}</div></div>
      <div class="rows"><div><b>死亡原因</b><span>${r.why ? r.why.replace(/[！!]$/, '') : r.killer === '中毒' ? '中毒' : '受到致命一擊'}</span></div>
        <div><b>擊倒你的對象</b><span>${r.killer || '—'}</span></div>
        <div><b>損失金錢</b><span>${r.lostMoney ? moneyText(r.lostMoney) : '無損失'}</span></div>
        <div><b>遺失素材</b><span>${mats || '無損失'}</span></div>
        <div><b>復活地點</b><span>${TOWNS[r.town] ? TOWNS[r.town].label : r.town}</span></div></div>
      <div class="note">裝備、任務道具、完成紀錄都不會遺失。復活後 ${DEATH.safeSeconds} 秒內不會受到傷害。</div>
      <div style="text-align:center;margin-top:12px"><button class="pc-btn" data-act="close">繼續冒險</button></div></div>`;
  }
  const hit = (f, dmg, dir) => {
    if (f.boss) return hitBoss(f, dmg, dir);
    const p = f.h.group.position, D = f.D;
    f.hp -= dmg; f.hurtAt = clock; f.aggro = clock + 10; floatText(p.x, D.y, p.z, dmg);
    if (f.kind === 'slime' || f.kind === 'beetle') { p.x += dir.x * 0.8; p.z += dir.z * 0.8; }
    if (fx) fx.spawn([p.x, D.y * 0.6, p.z], { count: f.kind === 'spirit' ? 20 : 14, scale: 1 });
    if (f.hp <= 0) {
      f.dead = true; f.wind = 0; f.h.pivot.rotation.z = 0; f.respawnGM = worldMin() + (RESPAWN_GM[f.kind] || 5); st.kills++;
      world.show(f.h, false, 0.05);
      const m = D.money[0] + Math.floor(Math.random() * (D.money[1] - D.money[0])); st.money += m; floatText(p.x, D.y + 0.8, p.z, `+${moneyText(m)}`, 'gold');
      const got = D.drops.filter(([id, pr]) => Math.random() < pr).map(([id]) => id).filter((id) => add(id));
      toast(`擊退了${D.name} Lv${f.lv}！+${moneyText(m)}${got.length ? '，獲得「' + got.map((id) => ITEMS[id].name).join('」「') + '」' : ''}`);
      bump('kill', f.kind, f.key);
    }
    commit();
  };
  // 滑鼠位置 → 地面上的瞄準點
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2);
  const aimAt = (cx, cy) => { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, H.camera); const p = new THREE.Vector3(); return ray.ray.intersectPlane(aimPlane, p) ? p : null; };
  const screenAngle = (from, dir) => { const [x0, y0] = toScreen(from.x, 2, from.z), [x1, y1] = toScreen(from.x + dir.x * 3, 2, from.z + dir.z * 3); return Math.atan2(-(y1 - y0), x1 - x0); };
  const attack = (cx, cy) => {
    if (!H.hero || mode || cool > 0 || dying) return;
    const w = gid('weapon') && ITEMS[gid('weapon')], s = stats();
    cool = (w && w.speed) || (w && w.ranged ? 0.55 : 0.45);
    const R = camRight(), hp = H.hero.group.position;
    const T = (cx !== undefined && aimAt(cx, cy)) || hp.clone().addScaledVector(R, facing() * 3);
    const dx = T.x - hp.x, dz = T.z - hp.z, dl = Math.hypot(dx, dz) || 1, dir = new THREE.Vector3(dx / dl, 0, dz / dl);
    const side = Math.sign(dir.x * R.x + dir.z * R.z) || facing();
    flipSide = side; flipUntil = clock + 0.4;                   // she turns toward the click for the swing
    const base = s.atk + (w && w.magic ? s.mag : 0);
    const roll = () => Math.max(1, Math.round(base * (0.8 + Math.random() * 0.4)));
    const reach = (w && w.range) || 2.6;
    const alive = targets();
    if (swing) fxList.push({ t: 0, dur: 0.3, update: (k) => { swing.rotation.z = -Math.sin(Math.min(1, k) * Math.PI) * 0.35; } });
    if (w && w.ranged) {                                          // 弓：箭往點擊方向飛，命中路徑上第一隻
      const a = arrowT.clone(); a.position.set(hp.x + dir.x * 0.6, 2.0, hp.z + dir.z * 0.6); a.quaternion.copy(H.camera.quaternion); a.rotateZ(screenAngle(hp, dir)); scene.add(a);
      shots.push({ mine: true, mesh: a, dir, speed: 24, left: reach, dmg: roll(), r: 1.0 });
      return;
    }
    if (w && w.magic) {                                           // 法杖：在點擊處（射程內）展開魔法陣，範圍傷害
      const L = Math.min(dl, reach), cx2 = hp.x + dir.x * L, cz2 = hp.z + dir.z * L;
      ring.visible = true; ring.position.set(cx2, 0.15, cz2);
      fxList.push({ t: 0, dur: 0.45, update: (k) => { ring.scale.setScalar(0.3 + Math.min(1, k) * 2.2); ring.material.opacity = 1 - Math.max(0, k - 0.6) / 0.4; }, end: () => { ring.visible = false; ring.material.opacity = 1; } });
      for (const f of alive) { const p = f.h.group.position; if (Math.hypot(p.x - cx2, p.z - cz2) < 2.6) hit(f, roll(), dir); }
      return;
    }
    // 近戰：往點擊的那一側（左或右）揮砍，只打得到身邊、與她大致平行的魔物
    const md = R.clone().multiplyScalar(side);
    slash.visible = true; slash.position.set(hp.x + md.x * 1.3, 2.0, hp.z + md.z * 1.3); slash.quaternion.copy(H.camera.quaternion);
    slashFill.material.color.set(w ? (w.icon[1] || '#fff6e0') : '#fff6e0');
    fxList.push({ t: 0, dur: 0.22, update: (k) => { slash.scale.set(side * (0.6 + k * 0.6), 1, 1); slash.children.forEach((m) => { m.rotation.z = side * (0.9 - k * 1.8); }); slashFill.material.opacity = slashEdge.material.opacity = 1 - Math.max(0, k - 0.7) / 0.3; }, end: () => { slash.visible = false; } });
    for (const f of alive) { const p = f.h.group.position, ex = p.x - hp.x, ez = p.z - hp.z, along = ex * md.x + ez * md.z, perp = Math.abs(-ex * md.z + ez * md.x); if (along > -0.4 && along < reach && perp < 1.4) hit(f, roll(), md); }
  };
  canvas.addEventListener('pointerdown', (e) => { if (e.button === 0) { if (aiming) castAim(e.clientX, e.clientY); else attack(e.clientX, e.clientY); } else if (e.button === 2 && aiming) cancelAim(); });
  canvas.addEventListener('contextmenu', (e) => { if (aiming) e.preventDefault(); });
  // 魔物出手：從自己的位置朝主角「當下」的位置射出彈幕（她移動就能閃開）
  const fire = (f) => {
    const p = f.h.group.position, hp = H.hero.group.position, D = f.D, y = f.kind === 'spirit' ? 2.4 : 0.9;
    const dx = hp.x - p.x, dz = hp.z - p.z, dl = Math.hypot(dx, dz) || 1;
    const m = makeShot(D.color); m.position.set(p.x, y, p.z); scene.add(m);
    shots.push({ mine: false, f, mesh: m, dir: new THREE.Vector3(dx / dl, 0, dz / dl), speed: D.speed, left: D.range + 3, r: 0.85, y });
  };
  const struck = (f) => {
    const D = f.D, def = stats().def;
    let dmg = Math.max(1, Math.round(D.atk * lvMul(f.lv) - def * 0.5));
    if (D.effect === 'acid') dmg += 1;
    if (D.effect === 'slow') status.slow = clock + 2.2;
    if (D.effect === 'poison') { status.poison = clock + 4.5; status.poisonTick = clock + 1; }
    if (D.effect === 'stink') status.stink = clock + 25;
    hurt(dmg, `${D.name}的${D.shot}！${EFFECT_TEXT[D.effect] || ''}`, D.name);
  };

  // ---- 頭目（BOSS）：迷夢熊、霸甲蟲王、紫霆蛛后 ------------------------------------------------------------------------
  // 每一招都有預兆：頭目抖動蓄力、地上出現紅色的危險圈，躲開就不會受傷
  const bosses = bossList.map((b) => { const D = BOSS_DEF[b.kind]; const mx = Math.round(D.hp * BOSS_HP_MUL); return { ...b, boss: true, key: b.kind, D, lv: '', max: mx, hp: mx, dead: false, state: b.kind === 'bear' ? 'calm' : 'idle', engaged: false, cd: 2, act: null, homeV: new THREE.Vector3(b.home[0], 0, b.home[1]), nearT: 0, respawnGM: 0 }; });
  const targets = () => [...foes, ...bosses].filter((f) => !f.dead && f.h.group.visible);
  const teleGeo = new THREE.CircleGeometry(1, 40), teleRing = new THREE.RingGeometry(0.93, 1, 48);
  const tele = (x, z, r, dur, color = '#e0303a') => {      // a danger circle on the ground for `dur` seconds
    const g = new THREE.Group(), fill = new THREE.Mesh(teleGeo, paperMat(color)), rim = new THREE.Mesh(teleRing, paperMat('#8a1018'));
    g.add(fill, rim); g.rotation.x = -Math.PI / 2; g.position.set(x, 0.08, z); g.scale.setScalar(r); scene.add(g);
    fxList.push({ t: 0, dur, update: (k) => { fill.material.opacity = 0.18 + 0.22 * Math.abs(Math.sin(k * dur * 9)); fill.scale.setScalar(Math.min(1, k * 1.15)); }, end: () => scene.remove(g) });
    return g;
  };
  const defOf = () => stats().def;
  const bossHurt = (b, raw, why, extra) => { hurt(Math.max(1, Math.round(raw - defOf() * 0.5)), why, b.D.name); if (!dying) extra?.(); };
  const camR = () => camRight();
  const faceTo = (b, x) => { const R = camR(), s = Math.sign((x - b.h.group.position.x) * R.x) || 1; if (b.kind === 'king') b.h.group.scale.x = -s; };   // the beetle king's art faces left
  const moveToward = (b, tx, tz, speed, dt, leash) => {
    const p = b.h.group.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.05) return;
    const s = Math.min(d, speed * dt); let nx = p.x + dx / d * s, nz = p.z + dz / d * s;
    const hx = nx - b.homeV.x, hz = nz - b.homeV.z, hd = Math.hypot(hx, hz); if (leash && hd > leash) { nx = b.homeV.x + hx / hd * leash; nz = b.homeV.z + hz / hd * leash; }
    p.x = nx; p.z = nz; faceTo(b, tx);
  };
  const setBearForm = (b, rage) => {
    b.state = rage ? 'rage' : 'calm'; b.parts.calm.visible = !rage; b.parts.rage.visible = rage;
    if (rage) { const c = b.parts.rage; fxList.push({ t: 0, dur: 0.5, update: (k) => { c.rotation.x = -1.4 * (1 - Math.min(1, k)) ** 2; } }); }   // it rears up like a card unfolding
  };
  const wakeBear = (b) => { if (b.state === 'rage') return; setBearForm(b, true); b.engaged = true; b.cd = 1.2; toast('迷夢熊被吵醒了……爆走了！！'); if (fx) fx.spawn([b.h.group.position.x, 3, b.h.group.position.z], { count: 30, scale: 1.4 }); };
  const hitBoss = (b, dmg, dir) => {
    const p = b.h.group.position;
    if (b.kind === 'spider' && ((buffs.haste > clock && buffs.wind) || GEAR_KEYS.some((k) => gid(k) === 'windCrystal'))) { dmg = Math.round(dmg * 1.5); floatText(p.x, b.D.y + 1.4, p.z, '弱點！風屬性', 'gold'); }
    if (b.D.states) dmg = Math.round(dmg * (b.D.states[b.state]?.takenMul ?? 1));   // 迷夢熊：熟睡時偷襲傷害較高
    b.hp -= dmg; b.engaged = true; floatText(p.x, b.D.y, p.z, dmg);
    if (b.kind === 'bear' && b.state === 'calm') wakeBear(b);
    if (fx) fx.spawn([p.x, b.D.y * 0.5, p.z], { count: 18, scale: 1.2 });
    if (b.hp <= 0) bossDown(b); else hud();
  };
  const bossDown = (b) => {
    const p = b.h.group.position, D = b.D;
    b.dead = true; b.act = null; b.engaged = false; b.h.pivot.rotation.z = 0; b.respawnGM = worldMin() + D.respawnGM; st.kills++;
    world.show(b.h, false, 0.1);
    const m = D.money[0] + Math.floor(Math.random() * (D.money[1] - D.money[0])); st.money += m;
    const got = D.drops.filter(([, pr]) => Math.random() < pr).map(([id]) => id).filter((id) => add(id));
    floatText(p.x, D.y + 1, p.z, `+${moneyText(m)}`, 'gold');
    if (fx) fx.spawn([p.x, 3, p.z], { count: 60, scale: 1.8 });
    toast(`★ 擊倒了頭目「${D.name}」！ +${moneyText(m)}${got.length ? '　獲得「' + got.map((id) => ITEMS[id].name).join('」「') + '」' : ''}`);
    bump('kill', b.kind, b.kind); commit();
  };
  const respawnBoss = (b) => { b.dead = false; b.hp = b.max; b.engaged = false; b.act = null; b.cd = 2; b.h.group.position.copy(b.homeV); if (b.kind === 'bear') setBearForm(b, false); world.show(b.h, true, 0); };
  // the attacks
  const throwAt = (b, from, dir, { color, speed, dmg, why, y = 2.5, r = 0.95, size = 1.3, extra }) => {
    const m = makeShot(color); m.scale.setScalar(size); m.position.set(from.x, y, from.z); scene.add(m);
    shots.push({ mine: false, mesh: m, dir, speed, left: 18, r, y, onHit: () => bossHurt(b, dmg, why, extra) });
  };
  const ACTS = {
    claw: (b) => { const p = b.h.group.position, hp = H.hero.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z) || 1, cx = p.x + (hp.x - p.x) / d * 2.2, cz = p.z + (hp.z - p.z) / d * 2.2; tele(cx, cz, 2.8, 0.9);
      return { dur: 0.9, go: () => { const q = H.hero.group.position; if (Math.hypot(q.x - cx, q.z - cz) < 2.8) bossHurt(b, b.D.states.rage.claw, '迷夢熊的利爪！'); if (fx) fx.spawn([cx, 1.5, cz], { count: 14, scale: 1 }); } }; },
    dirt: (b) => ({ dur: 0.8, go: () => { const p = b.h.group.position, hp = H.hero.group.position, a0 = Math.atan2(hp.z - p.z, hp.x - p.x);
      for (const da of [-0.28, 0, 0.28]) throwAt(b, p, new THREE.Vector3(Math.cos(a0 + da), 0, Math.sin(a0 + da)), { color: '#7a5a3a', speed: 13, dmg: b.D.states.rage.dirt, why: '迷夢熊丟來了土彈！' }); } }),
    barrage: (b) => ({ dur: 1.2, go: () => { const p = b.h.group.position, hp = H.hero.group.position, n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, rr = i === 0 ? 0 : 1.5 + Math.random() * 2.5, tx = hp.x + Math.cos(a) * rr, tz = hp.z + Math.sin(a) * rr, delay = i * 0.18;
        setTimeout(() => { if (b.dead) return; tele(tx, tz, 2.2, 1.1, '#e07a30'); const s = makeShot('#8a5a2a'); s.scale.setScalar(1.7); scene.add(s); const sx = p.x, sz = p.z;
          fxList.push({ t: 0, dur: 1.1, update: (k) => { k = Math.min(1, k); s.position.set(sx + (tx - sx) * k, 4 + Math.sin(k * Math.PI) * 6 - k * 3.9, sz + (tz - sz) * k); s.quaternion.copy(H.camera.quaternion); },
            end: () => { scene.remove(s); if (fx) fx.spawn([tx, 0.8, tz], { count: 22, scale: 1.3 }); const q = H.hero.group.position; if (Math.hypot(q.x - tx, q.z - tz) < 2.2) bossHurt(b, 13, '火土糞彈爆炸！好臭……', () => { status.stink = clock + 25; }); } }); }, delay * 1000); } } }),
    spit: (b) => ({ dur: 0.6, go: () => { const p = b.h.group.position, hp = H.hero.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z) || 1;
      throwAt(b, p, new THREE.Vector3((hp.x - p.x) / d, 0, (hp.z - p.z) / d), { color: '#e8e0ff', speed: 12, dmg: 6, why: '被電網纏住了！', size: 1.7, extra: () => { status.bind = clock + 2.5; if (Math.random() < 0.35) { status.stun = clock + 1.0; toast('麻痺了……動不了！'); } } }); } }),
    field: (b) => { const hp = H.hero.group.position, fx0 = hp.x, fz0 = hp.z; tele(fx0, fz0, 3.6, 1.2, '#9a6ad8');
      return { dur: 1.2, go: () => { const ring2 = tele(fx0, fz0, 3.6, 4, '#c8a0ff'); void ring2; let next = 0; const t0 = clock;
        fxList.push({ t: 0, dur: 4, update: () => { const q = H.hero.group.position; if (clock > next && Math.hypot(q.x - fx0, q.z - fz0) < 3.6) { next = clock + 0.6; status.bind = Math.max(status.bind, clock + 0.8); bossHurt(b, 4, clock - t0 < 0.3 ? '雷網領域！' : null); } } }); } }; },
    dash: (b) => { const p = b.h.group.position, hp = H.hero.group.position, tx = hp.x, tz = hp.z; tele(tx, tz, 2.2, 0.8, '#b080ff');
      return { dur: 0.8, go: () => { const sx = p.x, sz = p.z; fxList.push({ t: 0, dur: 0.3, update: (k) => { k = Math.min(1, k); p.x = sx + (tx - sx) * k; p.z = sz + (tz - sz) * k; }, end: () => { const q = H.hero.group.position; if (Math.hypot(q.x - tx, q.z - tz) < 2.2) bossHurt(b, 15, '雷霆突襲！'); if (fx) fx.spawn([tx, 1, tz], { count: 20, scale: 1.2 }); } }); } }; },
  };
  const chooseAct = (b, d) => {
    let type = null;
    if (b.kind === 'bear') type = d < 4.6 ? 'claw' : d < 15 ? 'dirt' : null;
    else if (b.kind === 'king') type = d < 19 ? 'barrage' : null;
    else if (b.kind === 'spider') { const r = Math.random(); type = d < 9 && r < 0.25 ? 'dash' : d < 14 && r < 0.55 ? 'field' : d < 13 ? 'spit' : null; }
    if (!type) return;
    const a = ACTS[type](b); b.act = { ...a, t: 0, type }; b.cd = { claw: 1.4, dirt: 2.3, barrage: 3.0, spit: 1.8, field: 3.2, dash: 2.4 }[type] + Math.random() * 0.8;
  };
  // the boss HP bar at the top of the screen while one is close
  const bossBar = document.createElement('div'); bossBar.className = 'pc-bossbar'; root.appendChild(bossBar);
  const bossTick = (dt, hp, running) => {
    let shown = null, sd = Infinity;
    for (const b of bosses) {
      if (b.dead) { if (worldMin() >= b.respawnGM) respawnBoss(b); continue; }
      if (!b.h.group.visible) continue;
      const p = b.h.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z);
      if (d < 24 && d < sd) { sd = d; shown = b; }
      if (world.inside) { b.engaged = false; b.act = null; continue; }
      if (b.kind === 'bear' && b.state === 'calm') {            // asleep: lingering close, or running past, wakes it
        if (d < 4.2) b.nearT += dt; else b.nearT = Math.max(0, b.nearT - dt);
        if (b.nearT > 2.6 || (running && d < 7)) wakeBear(b);
        continue;
      }
      if (!b.engaged && d < (b.kind === 'king' ? 16 : 13)) { b.engaged = true; b.cd = 1.5; toast(`${b.D.name}發現你了！小心地上的紅圈！`); }
      if (b.engaged && d > 34) { b.engaged = false; b.act = null; }
      if (!b.engaged) {                                          // left alone: goes home and heals; the bear falls asleep again
        b.hp = Math.min(b.max, b.hp + dt * 10); moveToward(b, b.homeV.x, b.homeV.z, 2.5, dt);
        if (b.kind === 'bear' && b.hp >= b.max && Math.hypot(p.x - b.homeV.x, p.z - b.homeV.z) < 0.5) setBearForm(b, false);
        continue;
      }
      if (b.act) {
        b.act.t += dt; b.h.pivot.rotation.z = Math.sin(clock * 34) * 0.06;
        if (b.act.t >= b.act.dur) { b.h.pivot.rotation.z = 0; const a = b.act; b.act = null; a.go(); }
        continue;
      }
      faceTo(b, hp.x);
      if (b.kind === 'bear' && d > 3.4) moveToward(b, hp.x, hp.z, b.D.states.rage.speed, dt, 20);
      if (b.kind === 'spider' && d > 7) moveToward(b, hp.x, hp.z, 1.8, dt, 13);
      b.cd -= dt; if (b.cd <= 0 && !mode) chooseAct(b, d);
    }
    if (shown && (shown.engaged || shown.state === 'calm') && !world.inside) {
      const b = shown, sleeping = b.state === 'calm';
      const html = `<div class="bn"><span class="rk">${b.D.rank}</span>${b.D.name}${sleeping ? '<small>（熟睡中…… 不要吵醒牠）</small>' : b.act ? '<small class="warn">蓄力中！</small>' : ''}</div><div class="hb"><i style="width:${Math.max(0, b.hp / b.max * 100)}%"></i></div><div class="hn">${Math.max(0, Math.ceil(b.hp))} / ${b.max}　·　${b.D.area}</div>`;
      if (bossBar.innerHTML !== html) bossBar.innerHTML = html; bossBar.classList.add('on');
    } else bossBar.classList.remove('on');
  };

  // ---- 腳步聲：柔和的「紙拖鞋」聲（程式即時合成，不用任何外部音效檔）------------------------------------------------
  // 每一步：圓潤的低頻輕拍＋經低通的軟布擦地聲；音高、音量每步隨機，走路與奔跑音色不同；一步很短，停下就沒有聲音
  const STEP_SFX = { baseGain: 0.11, runGain: 1.2, pitchJitter: 0.08, volJitter: 0.15, minGap: 0.09, walkHz: 190, runHz: 230, walkLp: 1000, runLp: 1400 };
  const footsteps = (() => {
    let ctx = null, noiseBuf = null, last = -1;
    const ensure = () => {
      if (ctx) return ctx;
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      noiseBuf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.85 + (Math.random() * 2 - 1) * 0.15; d[i] = b * 3; }   // 偏低頻的柔和雜訊
      return ctx;
    };
    const play = ({ foot = 0, run = false, vol = st.settings.stepVol, force = false } = {}) => {
      if (!(vol > 0)) return; const c = ensure(); if (!c) return; if (c.state === 'suspended') c.resume();
      const t = c.currentTime + 0.005; if (!force && t - last < STEP_SFX.minGap) return; last = t;   // 不重疊、不累積
      const amp = STEP_SFX.baseGain * vol * (run ? STEP_SFX.runGain : 1) * (1 + (Math.random() * 2 - 1) * STEP_SFX.volJitter);
      const pj = 1 + (Math.random() * 2 - 1) * STEP_SFX.pitchJitter;
      const out = c.createGain();
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = foot ? 0.08 : -0.08; out.connect(p); p.connect(c.destination); } else out.connect(c.destination);
      const o = c.createOscillator(), og = c.createGain(), f0 = (run ? STEP_SFX.runHz : STEP_SFX.walkHz) * pj * (foot ? 1.05 : 1);
      o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.09);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(amp, t + 0.006); og.gain.exponentialRampToValueAtTime(0.0001, t + (run ? 0.08 : 0.11));
      o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.14);
      const n = c.createBufferSource(), lp = c.createBiquadFilter(), ng = c.createGain();
      n.buffer = noiseBuf; n.playbackRate.value = 0.8 + Math.random() * 0.4;
      lp.type = 'lowpass'; lp.frequency.value = (run ? STEP_SFX.runLp : STEP_SFX.walkLp) * pj; lp.Q.value = 0.5;
      ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(amp * 0.45, t + 0.01); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      n.connect(lp); lp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.05); n.stop(t + 0.1);
    };
    return { play };
  })();
  H.onFootstep = (e) => footsteps.play({ foot: e.foot, run: !!H.heroRunning });
  // 設定面板（右上角 ⚙）
  function settingsView() {
    const v = Math.round(st.settings.stepVol * 100);
    return `<div class="pc-settings"><div class="pc-head"><h2>設定</h2><div class="pc-say">設定會存在這個瀏覽器裡。</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">Esc</span></button></div>
      <div class="row"><span>腳步聲音量</span><input type="range" min="0" max="100" step="5" value="${v}" data-set="stepVol"><span class="val" id="pc-stepval">${v ? v + '%' : '關閉'}</span>
        <span class="note">拖到最左邊就是關閉腳步聲。</span></div>
      <div class="row"><span>試聽</span><span style="display:flex;gap:8px"><button class="pc-btn" data-set="tryWalk">走路</button><button class="pc-btn" data-set="tryRun">奔跑</button></span><span></span></div>
      <div class="row"><span>文書工作</span><span style="display:flex;gap:8px"><button class="pc-btn ${st.settings.docMode !== 'keys' ? '' : 'alt'}" data-set="docHand">✏️ 手作模式</button><button class="pc-btn ${st.settings.docMode === 'keys' ? '' : 'alt'}" data-set="docKeys">⌨️ 鍵盤輸入</button></span><span></span>
        <span class="note">文書工作畫面裡也可以隨時切換。</span></div></div>`;
  }
  $('pc-gearbtn').addEventListener('click', () => { if (mode === 'settings') close(); else if (!mode) open('settings'); });
  panel.addEventListener('input', (e) => { if (mode !== 'settings') return; const r = e.target.closest('[data-set="stepVol"]'); if (!r) return; st.settings.stepVol = +r.value / 100; const el = $('pc-stepval'); if (el) el.textContent = +r.value ? r.value + '%' : '關閉'; save(st); });
  panel.addEventListener('click', (e) => {
    if (mode !== 'settings') return; const b = e.target.closest('[data-set]'); if (!b) return; const k = b.dataset.set;
    if (k === 'tryWalk' || k === 'tryRun') { const run = k === 'tryRun'; for (let i = 0; i < 4; i++) setTimeout(() => footsteps.play({ foot: i & 1, run, force: true }), i * (run ? 260 : 420)); }
    else if (k === 'docHand' || k === 'docKeys') { st.settings.docMode = k === 'docKeys' ? 'keys' : 'hand'; save(st); render(); }
  });
  // ---- 體力（Shift 奔跑） ---------------------------------------------------------------------------------------------
  let stamina = 100, tired = false, lastRun = -9;
  const stamEl = $('pc-stam');

  // ---- 魔物名牌 -------------------------------------------------------------------------------------------------------
  const plates = foes.map(() => { const d = document.createElement('div'); d.className = 'pc-plate'; d.style.opacity = 0; $('pc-plates').appendChild(d); return { el: d, html: '' }; });

  // ---- 每幀 -----------------------------------------------------------------------------------------------------------
  let last = performance.now(), statusT = 0, clockT = 0, saveT = 6;
  function renderClock() {
    const m = st.clock.min, day = m >= 6 * 60 && m < 18.5 * 60, el = $('pc-clock');
    const html = `<span style="font-size:16px">${day ? '☀' : '☾'}</span>第 ${st.clock.day} 天 ${hhmm(m)}`;
    if (el && el.innerHTML !== html) el.innerHTML = html;
  }
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; clock += dt; cool = Math.max(0, cool - dt);
    H.blockMove = !!mode || dying || status.stun > clock;         // any panel or talk open, down, or paralysed: she stands still
    for (let i = fxList.length - 1; i >= 0; i--) { const f = fxList[i]; f.t += dt; f.update(f.t / f.dur); if (f.t >= f.dur) { f.update(1); f.end?.(); fxList.splice(i, 1); } }
    const nowGM = worldMin();
    for (const f of foes) if (f.dead && nowGM >= f.respawnGM) { f.dead = false; f.hp = f.max; f.aggro = 0; f.h.group.position.copy(f.home); world.show(f.h, true, 0); }
    for (const [i, t] of herbBack.entries()) if (t && nowGM >= t) { herbBack[i] = 0; herbOK[i] = true; world.show(world.herbs[i], true); }
    // 遊戲時間（全域時鐘）：天亮天黑、換日（每日刷新）、營業時間
    const wasOpen = guildOpen();
    if (mode === 'cook') cookStep();                              // 做早餐：火候用真實時間走，世界時間照常推進（開發指令 06）
    st.clock.min += dt * GAME_MIN_PER_SEC;
    if (st.clock.min >= 1440) { st.clock.min -= 1440; st.clock.day++; newDay(); }
    if (world.inside === 'guild' && guildOpen()) {                // 打烊前 30、10 分鐘提醒
      const left = GUILD_CLOSE - st.clock.min;
      for (const wm of CLOSING_WARN) { const k = `${st.clock.day}-guild-${wm}`; if (left <= wm && !warned.has(k)) { warned.add(k); toast(`艾琳：「再 ${wm} 分鐘公會就要打烊囉（${hhmm(GUILD_CLOSE)}）～」`); } }
    }
    if (wasOpen && !guildOpen() && world.inside === 'guild') {
      if (mode === 'ledger' || mode === 'board') close();
      sayTo([E(`啊，已經 ${hhmm(GUILD_CLOSE)} 了！公會要打烊囉～明天早上 ${hhmm(GUILD_OPEN)} 再來吧！`)], true);
      setTimeout(() => { endTalk(); if (world.inside) { world.go('town'); toast('公會打烊了，回到了風鈴鎮'); } }, 2600);
    }
    if ((clockT -= dt) <= 0) { clockT = 0.5; renderClock(); world.setTime?.(st.clock.min / 60); }
    if ((saveT -= dt) <= 0) { saveT = 6; deliverMailbox(); save(st); }
    if (aiming && (mode || dying)) cancelAim(true);                // 開了介面或倒下：取消瞄準（不消耗）
    const hp = H.hero && H.hero.group.position; if (!hp) return;
    if (!dying && hp.x > TOWN_EDGE_X) st.lastTown = DEFAULT_TOWN;   // 記錄最後到訪的城鎮（目前只有風鈴鎮；它的範圍在 x > -50）
    if (mode === 'ledger' && (!near || (near.kind !== 'desk' && near.kind !== 'innbook'))) close();
    if (mode === 'towel' && (!near || near.kind !== 'towels')) close();
    // the lodging runs out at its check-out time
    if (st.lodging && (st.clock.day > st.lodging.untilDay || (st.clock.day === st.lodging.untilDay && st.clock.min >= st.lodging.untilMin))) { st.lodging = null; toast('綿羊亭的房間到退房時間了'); save(st); }
    // 攻擊時轉向游標那一側
    if (swing) swing.scale.x = flipUntil > clock ? flipSide * Math.sign(H.hero.pivot.scale.x || 1) : 1;
    // 奔跑與體力
    const running = shiftDown && H.heroMoving && !tired && !mode && stamina > 0;
    H.heroRunning = running;                                       // 腳步聲依走路／奔跑換音色
    if (running) { stamina = Math.max(0, stamina - 30 * dt); lastRun = clock; if (stamina <= 0) { tired = true; toast('跑不動了…喘口氣'); } }
    else if (clock - lastRun > 0.6) stamina = Math.min(100, stamina + 22 * dt);
    if (tired && stamina >= 35) tired = false;
    H.speedMul = (running ? 1.75 : 1) * (buffs.haste > clock ? buffs.hasteMul : 1) * (status.slow > clock ? 0.55 : 1) * (status.bind > clock ? 0.4 : 1) * (status.stink > clock ? 0.8 : 1);
    if (stamina < 100 || running) {
      const [sx, sy] = toScreen(hp.x, hp.y + 5.4, hp.z);
      stamEl.style.left = sx + 'px'; stamEl.style.top = sy + 'px'; stamEl.firstChild.style.width = stamina + '%'; stamEl.classList.toggle('tired', tired); stamEl.style.opacity = 1;
    } else stamEl.style.opacity = 0;
    // 中毒：每秒 1 點
    if (status.poison > clock && clock > status.poisonTick) { status.poisonTick = clock + 1; hurt(1, null, '中毒'); }
    if ((statusT -= dt) <= 0) { statusT = 0.4; renderStatus(); }
    // 魔物的反應與出手
    for (const [i, f] of foes.entries()) {
      const pl = plates[i];
      if (f.dead || !f.h.group.visible) { pl.el.style.opacity = 0; if (f.wind) { f.wind = 0; f.h.pivot.rotation.z = 0; } continue; }
      const p = f.h.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z);
      if ((f.kind === 'slime' || f.kind === 'beetle') && d < 3.2) f.aggro = Math.max(f.aggro, clock + 6);   // 史萊姆、糞甲蟲寶受到威脅會主動攻擊
      if (f.aggro > clock && d > 16) f.aggro = 0;                                   // 跑遠就放棄
      f.cd -= dt;
      if (f.wind > 0) {                                                             // 蓄力：抖動，然後出手
        f.wind -= dt; f.h.pivot.rotation.z = Math.sin(clock * 38) * 0.09;
        if (f.wind <= 0) { f.h.pivot.rotation.z = 0; fire(f); }
      } else if (f.aggro > clock && f.cd <= 0 && d < f.D.range && !mode && !world.inside) { f.wind = f.kind === 'spirit' ? 0.8 : 0.65; f.cd = 2.3 + Math.random() * 1.2; }
      // 名牌：交戰中、受傷或靠近時顯示
      const show = (f.aggro > clock || f.hp < f.max || d < 7) && d < 22;
      if (show) {
        const [sx, sy, sz] = toScreen(p.x, f.D.y + (f.kind === 'spirit' ? 1.6 : 1.0), p.z);
        if (sz < 1) { pl.el.style.left = sx + 'px'; pl.el.style.top = sy + 'px'; }
        const html = `${f.wind > 0 ? '<div class="warn">!</div>' : ''}<div>${f.D.name} Lv${f.lv}</div><div class="bar"><i style="width:${Math.max(0, f.hp / f.max * 100)}%"></i></div>`;
        if (html !== pl.html) { pl.el.innerHTML = html; pl.html = html; }
        pl.el.style.opacity = sz < 1 ? 1 : 0;
      } else pl.el.style.opacity = 0;
    }
    bossTick(dt, hp, running);
    // 彈幕與箭
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], m = s.mesh, step = s.speed * dt;
      m.position.x += s.dir.x * step; m.position.z += s.dir.z * step; s.left -= step;
      if (!s.mine) { m.quaternion.copy(H.camera.quaternion); m.position.y = s.y + Math.sin(s.left * 2) * 0.1; }
      let done = s.left <= 0;
      if (s.mine) { for (const f of targets()) { const p = f.h.group.position; if (Math.hypot(p.x - m.position.x, p.z - m.position.z) < s.r) { hit(f, s.dmg, s.dir); done = true; break; } } }
      else if (Math.hypot(hp.x - m.position.x, hp.z - m.position.z) < s.r) { done = true; if (fx) fx.spawn([hp.x, 2, hp.z], { count: 8, scale: 0.8 }); if (s.onHit) s.onHit(); else struck(s.f); }
      if (done) { scene.remove(m); shots.splice(i, 1); }
    }
    // 互動提示
    let best = null, bd = Infinity;
    for (const it of inter) { const d = Math.hypot(hp.x - it.x, hp.z - it.z); if (d < it.r && d < bd && available(it)) { bd = d; best = it; } }
    near = best;
    if ((mode === 'shop' || mode === 'board') && (!near || (mode === 'shop' && near.type !== shopKey) || (mode === 'board' && near.kind !== 'board'))) close();
    if (mode === 'talk' && talk && !talk.sticky && near && !['npc', 'clue', 'stairs', 'roombed', 'door2'].includes(near.kind)) endTalk();   // the talk that thing itself opened stays
    if (near && !mode) {
      const [sx, sy] = toScreen(near.x, near.y || 4.2, near.z);
      prompt.style.left = sx + 'px'; prompt.style.top = sy + 'px';
      prompt.innerHTML = `<span class="pc-kbd">E</span>${labelOf(near)}`; prompt.style.opacity = 1;
    } else prompt.style.opacity = 0;
  };
  function renderStatus() {
    const html = (status.slow > clock ? '<div class="pc-chip pc-status slow">黏住了・變慢</div>' : '') + (status.poison > clock ? '<div class="pc-chip pc-status poison">中毒</div>' : '') + (status.stink > clock ? '<div class="pc-chip pc-status stink">惡臭</div>' : '') + (status.bind > clock ? '<div class="pc-chip pc-status slow">電網束縛</div>' : '') + (status.stun > clock ? '<div class="pc-chip pc-status poison">麻痺！</div>' : '')
      + (buffs.haste > clock ? `<div class="pc-chip pc-status buff">風之加護 ${Math.ceil(buffs.haste - clock)}s</div>` : '') + (buffs.guard > clock ? `<div class="pc-chip pc-status buff">岩石護壁 ${Math.ceil(buffs.guard - clock)}s</div>` : '') + (aiming ? `<div class="pc-chip pc-status buff">瞄準中：${ITEMS[aiming.id].use.label}（右鍵取消）</div>` : '');
    const el = $('pc-stat'); if (el.innerHTML !== html) el.innerHTML = html;
  }
  hud(); requestAnimationFrame(tick);
  window.__shop = { state: st, open, close, buy, sell, equipAt, unequip, useAt, useHot, attack, foes, shots, stats, takeQuest, interact: (k) => interact(k), say: sayTo, erin: () => sayTo(erinMenu()), advance, choose,
    get stamina() { return stamina; }, status, aimAt, toScreen, bosses, inter, world, get mode() { return mode; }, get cook() { return cook; }, _hurt: (d, why, k) => hurt(d, why, k), _add: (id, n, extra) => { const r = add(id, n, extra); commit(); return r; }, useStone, cancelAim, castAim, get aiming() { return aiming; }, hotAssign, get buffs() { return { ...buffs, now: clock }; }, get dying() { return dying; }, get safeUntil() { return safeUntil; },
    reset: () => { localStorage.removeItem(SAVE); localStorage.removeItem(SAVE_V1); location.reload(); } };
  return window.__shop;
}
