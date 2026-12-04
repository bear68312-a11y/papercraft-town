import { EXPLORATIONS, SHOP_JOBS, AFFINITY_SCENES } from './lib/resident-adventures.js';
import { getLanguage, setLanguage, languageSelect, watchLanguage, t, setMarkup } from './lib/i18n.js';
import { createShopJobs, shopJobText } from './lib/shop-jobs.js';
// 紙雕小鎮「風鈴鎮」：商店、背包、裝備、戰鬥、冒險者公會（文字 RPG 對話、任務公佈欄、五種任務）
// 滑鼠左鍵：攻擊　B：背包　C：裝備欄　E：互動（攤販、門、櫃台、公佈欄、採集、調查）　Esc：關閉
// 貨幣：100 銅幣 = 1 銀幣，100 銀幣 = 1 金幣（程式裡一律以「銅幣」為單位記帳）
// 存檔放在瀏覽器 localStorage（讀不到就從頭開始）。

// ---- 物品資料（price 單位：銅幣） ---------------------------------------------------------------------------------------
// slot：可裝備的位置（weapon 武器 / offhand 副手 / head 頭部 / body 上衣 / legs 下身 / feet 鞋子 / cloak 外套 / acc 飾品）
// atk 攻擊、def 防禦、mag 魔力、hp 最大 HP；魔石是消耗品：elem 屬性、uses 新品使用次數、use 效果（不能裝備）
import { UPDATE8_ICONS, SPELL_ICONS, ELEMENT_ICONS } from './ui-art.js';
import { RESEARCH, MATERIALS, EXTRA_SPELLS, RECIPES9, pairKey, findRecipe, cardElement, researchHint, reachableSpells } from './magic-research.js';
import { createDirector } from './lib/cutscene.js';
import { RESIDENTS, GIFT, SIDE_QUESTS, cleanResidents, preference, relationStage } from './lib/residents.js';
import { TOPICS as CHAT_TOPICS, LEADS as CHAT_LEADS } from './lib/resident-chat.js';
import { createStory, freshStory, cleanStory } from './lib/story.js';
import { CHAPTER1, START_SPELLS, spellType, TYPE_LABEL, ms02Rest } from './lib/story-ch1.js';

const DIMENSION_PRICE = 200000 * 10000;                          // 20 萬金幣（使用者 2026-12-05 決定）；賽洛斐爾「艾爾維亞城的進貨」後才上架
const MINT_PRODUCTS = {
  mintLeaves: { price: 600, effects: {} },
  mintSachet: { price: 600, effects: { calm: 'pending', insectRepellent: 'pending' } },
  manaStabilizer: { price: 600, effects: { manaStability: 'pending', concentration: 'pending' } },
  mintTea: { price: 600, effects: { stamina: 12, calm: 'pending' } },
};
const MINT_HARVEST = { nightStart: 21.5 * 60, nightEnd: 4.5 * 60, nightQuality: '優良' };
export const ITEMS = {
  dimensionBox: { name: '次元道具箱', type: 'bound', price: DIMENSION_PRICE, icon: ['dimensionBox'], desc: '利用空間魔法建立的個人儲物空間。以綁定的魔法媒介注入魔力，便可存取物品。購買後永久解除背包格數上限。' },
  mintLeaves: { name: '乾燥月露薄荷葉', type: 'material', ...MINT_PRODUCTS.mintLeaves, icon: ['mintLeaves'], desc: '供保存或作為煉金材料的乾燥葉。' },
  mintSachet: { name: '月露薄荷香囊', type: 'other', ...MINT_PRODUCTS.mintSachet, icon: ['mintSachet'], desc: '用於安神與驅蟲的香囊。' },
  manaStabilizer: { name: '魔力穩定劑', type: 'material', ...MINT_PRODUCTS.manaStabilizer, icon: ['manaStabilizer'], desc: '可作調製材料，能緩和魔力波動、提升集中力。' },
  mintTea: { name: '月露薄荷茶', type: 'food', ...MINT_PRODUCTS.mintTea, icon: ['mintTea'], desc: '舒緩心情、減輕疲勞的茶飲。', heal: 0 },
  woodSword:  { name: '木劍',     type: 'weapon', slot: 'weapon',  price: 4000,  icon: ['sword', '#c9a06a', '#8a5a34'], desc: '練習用的木製劍，新手冒險者的好夥伴。', atk: 3, range: 2.8 },
  ironSword:  { name: '鐵劍',     type: 'weapon', slot: 'weapon',  price: 16000, icon: ['sword', '#cfd6dc', '#6e4428'], desc: '鍛造扎實的鐵劍，公會推薦款。', atk: 9, range: 3.0 },
  dagger:     { name: '獵人匕首', type: 'weapon', slot: 'weapon',  price: 9000,  icon: ['dagger', '#d8dde2', '#5a3a2a'], desc: '輕巧好揮，出手特別快。', atk: 6, range: 2.5, speed: 0.6 },
  bow:        { name: '短弓',     type: 'weapon', slot: 'weapon',  price: 13000, icon: ['bow', '#a8703f', '#f3e6c8'], desc: '射出羽箭，能從遠處命中目標。', atk: 7, range: 9, ranged: true },
  staff:      { name: '星月法杖', type: 'weapon', slot: 'weapon',  price: 28000, icon: ['staff', '#7a4a78', '#7fd2d6'], desc: '揮出魔法光環，魔力越高傷害越高。', atk: 4, mag: 10, range: 4.2, magic: true },
  shield:     { name: '圓盾',     type: 'weapon', slot: 'offhand', price: 11000, icon: ['shield', '#3f7f80', '#e0b24a'], desc: '刻有小鎮紋章的木盾，裝在副手。', def: 6 },
  // 防具、服裝：皮革與金屬在武器店，布製的衣服、鞋子、飾品在裁縫店（SHOPS）
  leatherCap:  { name: '皮革便帽', type: 'armor', slot: 'head',  price: 6000,  icon: ['helm', '#a8703f', '#6e4428'], desc: '輕便的皮帽，擋擋樹枝和小石子。', def: 2 },
  ironHelm:    { name: '鐵盔',     type: 'armor', slot: 'head',  price: 18000, icon: ['helm', '#cfd6dc', '#6a6a74'], desc: '鍛造的鐵盔，頭部的好保障。', def: 4, hp: 10 },
  clothTunic:  { name: '冒險者布衣', type: 'armor', slot: 'body', price: 8000, icon: ['shirt', '#d8c8a0', '#7a5236'], desc: '耐磨的棉麻上衣，口袋很多。', def: 2, hp: 10 },
  leatherVest: { name: '皮革胸甲', type: 'armor', slot: 'body',  price: 20000, icon: ['shirt', '#8a5a34', '#4a2e1e'], desc: '硬化皮革縫成的胸甲。', def: 5 },
  travelSkirt: { name: '旅行裙',   type: 'armor', slot: 'legs',  price: 5000,  icon: ['skirt', '#7a4a78', '#e0b24a'], desc: '方便活動的及膝裙。', def: 1, hp: 5 },
  leatherPants:{ name: '皮革長褲', type: 'armor', slot: 'legs',  price: 10000, icon: ['skirt', '#6e4428', '#a8703f'], desc: '結實的皮褲，草叢裡也不怕。', def: 3 },
  softBoots:   { name: '軟皮短靴', type: 'armor', slot: 'feet',  price: 6000,  icon: ['boots', '#a8703f', '#4a2e1e'], desc: '走一整天腳也不痠。', def: 1, hp: 5 },
  ironBoots:   { name: '鐵靴',     type: 'armor', slot: 'feet',  price: 15000, icon: ['boots', '#cfd6dc', '#5a5a64'], desc: '踢得到史萊姆也踩得住岩地。', def: 3 },
  travelCloak: { name: '旅人披風', type: 'armor', slot: 'cloak', price: 12000, icon: ['cloak', '#3f7f80', '#e0b24a'], desc: '擋風遮雨的披風，夜裡也很暖。', def: 2, hp: 10 },
  storyCloak: { name: '防身披風', type: 'armor', slot: 'cloak', price: 0, icon: ['cloak', '#987b62', '#e0b24a'], desc: '妮珂送給新手冒險者的披風。', def: 1, hp: 5 },
  linenShoes:  { name: '亞麻布鞋', type: 'armor', slot: 'feet',  price: 4500,  icon: ['boots', '#d8c8a0', '#7a5236'], desc: '裁縫店手縫的布鞋，又輕又透氣。', def: 1, hp: 8 },
  ribbonBand:  { name: '緞帶髮飾', type: 'accessory', slot: 'acc', price: 5000, icon: ['pendant', '#c87890', '#f3e6c8'], desc: '裁縫店的緞帶結，戴上心情會變好。', def: 1, mag: 1 },
  copperRing:  { name: '銅戒指',   type: 'accessory', slot: 'acc', price: 8000,  icon: ['ring', '#d08a3e', '#c8453a'], desc: '鑲了紅色小石子的戒指。', atk: 1, def: 1 },
  moonPendant: { name: '月光項鍊', type: 'accessory', slot: 'acc', price: 22000, icon: ['pendant', '#a996d0', '#f3e6c8'], desc: '月露薄荷花瓣壓成的墜子。', mag: 3, hp: 10 },
  shellShield: { name: '隔熱甲殼盾', type: 'weapon', slot: 'offhand', price: 8600, icon: ['shield', '#92643e', '#e8a35c'], desc: '外層甲殼能隔開熱氣，減輕火屬性傷害。', def: 8 },
  bearVest: { name: '迷夢熊皮甲', type: 'armor', slot: 'body', price: 90000, icon: ['shirt', '#946244', '#4d3428'], desc: '用迷夢熊皮壓製的厚實胸甲。', def: 9, hp: 25 },
  clawDagger: { name: '夢熊裂爪刃', type: 'weapon', slot: 'weapon', price: 25200, icon: ['dagger', '#eee0b9', '#7c5644'], desc: '以迷夢熊爪磨成的短刃。', atk: 16, range: 2.7, speed: .65 },
  kingPlate: { name: '霸甲隔焰鎧', type: 'armor', slot: 'body', price: 240000, icon: ['shirt', '#5c514e', '#e6a155'], desc: '嵌了霸甲蟲硬甲的重鎧，可減輕火屬性傷害。', def: 16, hp: 45 },
  cannonBow: { name: '甲王管弓', type: 'weapon', slot: 'weapon', price: 123600, icon: ['bow', '#7e6755', '#f5c26d'], desc: '以炮管殘件改造的遠射重弓。', atk: 21, range: 11, ranged: true },
  bearBoots: { name: '夢熊軟墊靴', type: 'armor', slot: 'feet', price: 190000, icon: ['boots', '#8c614b', '#e2a6a8'], desc: '迷夢熊的肉球做成了厚實的鞋墊。', def: 6, hp: 28 },
  thunderCoat: { name: '紫霆織衣', type: 'armor', slot: 'body', price: 185000, icon: ['shirt', '#7955a8', '#f3c5ff'], desc: '帶電蛛絲織成的導魔布衣。', def: 8, mag: 9, hp: 24 },
  emberStone: { name: '熔土魔石', type: 'stone', elem: '火・土', uses: 5, price: 46000, icon: ['gem', '#d88143'], desc: '將濃縮臭彈核研磨後封入晶面。', use: { kind: 'aim', label: '熔土爆裂', dmg: 62, radius: 3.6, range: 12, color: '#d88143', elements: ['火', '土'] } },
  thunderStone: { name: '雷之魔石', type: 'stone', elem: '雷', uses: 5, price: 173200, icon: ['gem', '#a06ee0'], desc: '雷絲晶核在平滑的晶面下迸出電光。', use: { kind: 'aim', label: '紫霆落雷', dmg: 66, radius: 3, range: 13, color: '#a06ee0' } },
  // 魔石（魔法消耗品）：放背包或快捷鍵使用，用完次數就消失。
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
  appleToast: { name: '烤蘋果吐司', type: 'food', price: 180, icon: ['bread', '#e4b774', '#ae5035'], desc: '烤得酥脆的麵包，帶著甜蘋果香。', heal: 20 },
  moonMilk:   { name: '月露薄荷暖奶', type: 'food', price: 750, icon: ['milk', '#8a92ce', '#6466a6'], desc: '牧場牛奶煮入月露薄荷，帶著淡淡草香。', heal: 44 },
  dewPudding: { name: '花露蘋果布丁', type: 'food', price: 4400, icon: ['cake', '#e7a8c2', '#c04e70'], desc: '蘋果與牛奶蒸成的布丁，拌入一滴花香凝露。', heal: 60 },
  // 素材（魔石店收購）
  moonHerb:    { name: '月露薄荷',   type: 'material', price: 150,  icon: ['mint'],    desc: '帶有清涼香氣的魔法薄荷，葉片在月光下泛出淡淡的銀綠光澤。' },
  windFeather: { name: '風靈羽',   type: 'material', price: 400,  icon: ['feather'], desc: '風精靈凝聚出的輕盈羽片，具良好導風性。' },
  flowerDew:   { name: '花香凝露', type: 'material', price: 900,  icon: ['dew'],     desc: '吸收花香氣息的微小精華，可調製香氛或治癒藥劑。' },
  windCrystal: { name: '風之結晶', type: 'material', slot: 'acc', price: 5000, icon: ['swirl'], desc: '蘊含穩定的風元素（稀有）。也能當飾品裝備。', atk: 2, mag: 5 },
  slimeGel:    { name: '史萊姆凝膠', type: 'material', price: 120,  icon: ['gel', '#6fb0f0'], desc: '藍色史萊姆的凝膠，具高黏性，可用於製作凝膠、緩衝材或魔法材料。' },
  acidGel:     { name: '酸性膠液',   type: 'material', price: 350,  icon: ['gel', '#7fe07a'], desc: '藍綠色史萊姆的膠液，含腐蝕性，需以特殊容器保存，可用於製藥或特定合成。' },
  metalGel:    { name: '金屬凝膠',   type: 'material', price: 1800, icon: ['gel', '#c8ccd4'], desc: '白鐵色史萊姆的凝膠（稀有），含少量金屬成分，可用於高級鍛造或魔導裝置。' },
  restTicket:  { name: '綿羊亭休息券', type: 'ticket', price: 0, icon: ['ticket'], desc: '露珊娜手寫的休息券。可以在旅館免費休息 3 小時（小單人房或標準房）。' },
  // 主線專用（type quest：不能販賣、不能丟棄）
  innVoucher:  { name: '旅館休息券', type: 'quest', price: 0, icon: ['ticket'], desc: '露珊娜送給瑪芮的休息券，瑪芮又轉送給了你。交給綿羊亭的露珊娜，可以免費休息三個小時。' },
  practicePinwheel: { name: '練習用紙風車', type: 'quest', price: 0, icon: ['feather'], desc: '艾琳摺給新人練習微風採集用的小紙風車。沒有其他用途。' },
  // 糞甲蟲寶的素材
  babyShell:   { name: '糞甲蟲甲殼',   type: 'material', price: 3000,   icon: ['shell', '#c8453a'], desc: '鮮紅色、耐熱的小甲殼，可用於防具製作。' },
  stinkBall:   { name: '臭彈核心',     type: 'material', price: 5000,   icon: ['blob', '#e0a03a'], desc: '可提煉成驅獸劑或高效肥料。……味道很重。' },
  richSoil:    { name: '肥沃糞土',     type: 'material', price: 1500,   icon: ['blob', '#6a4a28'], desc: '高級農業肥料。濕土壓緊後能短暫固定形狀。' },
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
  spiderEgg:   { name: '紫霆蛛卵',     type: 'material', price: 1000000, icon: ['egg', '#a888d8'], desc: '（稀有）高價收購品，預留給未來孵化。' },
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
  blue:   { name: '藍色史萊姆', element: '水', lv: [1, 3], hp: 14, atk: 4, shot: '黏液水彈', color: '#6fb0f0', effect: 'slow',   speed: 8,  range: 7, money: [300, 700],  drops: [['slimeGel', 0.6]], y: 1.6 },
  teal:   { name: '藍綠色史萊姆', element: '木', lv: [2, 4], hp: 22, atk: 5, shot: '酸液彈',   color: '#7fe07a', effect: 'acid',   speed: 9,  range: 7.5, money: [600, 1200], drops: [['acidGel', 0.45], ['slimeGel', 0.3]], y: 1.6 },
  metal:  { name: '白鐵色史萊姆', element: '金', lv: [3, 5], hp: 34, atk: 6, shot: '水銀彈',   color: '#c8ccd4', effect: 'poison', speed: 10, range: 8, money: [1500, 3000], drops: [['metalGel', 0.3], ['slimeGel', 0.35]], y: 1.8 },
  spirit: { name: '小型風精靈', element: '風', lv: [1, 5], hp: 30, atk: 4, shot: '風之漩渦', color: '#d6e2ff', effect: 'none',   speed: 11, range: 9, money: [1000, 2500], drops: [['windFeather', 0.7], ['flowerDew', 0.3], ['windCrystal', 0.1]], y: 3.2 },
  baby:   { name: '糞甲蟲寶', element: '土', lv: [2, 4], hp: 20, atk: 5, shot: '臭彈',     color: '#8a6a3a', effect: 'stink',  speed: 8,  range: 7, money: [800, 1600], drops: [['babyShell', 0.5], ['stinkBall', 0.35], ['richSoil', 0.4]], y: 1.5 },
};
// 頭目（BOSS）：數值、攻擊與素材（依設定圖）。hp 為滿血（再乘 BOSS_HP_MUL），money 單位銅幣，respawnGM 為遊戲分鐘
// 血量依現有傷害估算（中期劍類每下約 14～18）：迷夢熊約 50 下、紫霆蛛后約 80 下、霸甲蟲王約 100 下（暫定，見 UPDATE_DECISIONS.md）
const BOSS_HP_MUL = 1;
const BOSS_MOVE = { engage: 15, leash: 20, disengage: 29, returnSpeed: 2.5, healRate: 10, probe: .65, arrive: .5, strikeTolerance: .55,
  stop: 2.5, angles: [0, .55, -.55, 1.05, -1.05, 1.55, -1.55], alertDelay: 1.5 };
const BOSS_DEF = {
  bear:   { name: '迷夢熊', element: '土', rank: 'A', area: '迷夢森林', hp: 900, money: [120000, 180000], drops: [['bearPelt', 1], ['bearClaw', 0.7], ['bearPaw', 0.2]], y: 7.4, respawnGM: 120,
    // 普通（熟睡）與爆走兩種狀態分開管理：熟睡時偷襲傷害較高、不會攻擊；爆走後才會移動與出手
    states: { calm: { takenMul: 1.25 }, rage: { takenMul: 1 } },
    ai: { ...BOSS_MOVE, speed: 3.8, wake: { near: 4.2, seconds: 2.6, run: 7, delay: 1.2 }, ranged: { range: 15, cooldown: 3.4, interval: 5, attacks: ['dirt'], dirt: { windup: .8, damage: 9, speed: 13, spread: .28 } },
      melee: [{ name: '利爪揮擊', range: 4.4, reach: 2.2, radius: 2.7, windup: .85, damage: 18, cooldown: 1.4 },
        { name: '爆走衝撞', range: 6.5, reach: 5.4, radius: 2.1, windup: 1.1, damage: 22, cooldown: 2.1, speed: 12, duration: .46 }] },
    lore: '喜愛睡眠、性情溫和的森林熊型魔物。睡眠受到干擾或領域遭到入侵，便會進入極具破壞性的爆走狀態。' },
  king:   { name: '霸甲蟲王', element: '火', rank: 'S', area: '甲蟲平原', hp: 1800, money: [300000, 450000], drops: [['kingArmor', 1], ['cannonPart', 0.6], ['stinkCore', 0.8]], y: 5.4, respawnGM: 144,
    ai: { ...BOSS_MOVE, engage: 16, speed: 4.2, ranged: { range: 19, cooldown: 4, interval: 6, attacks: ['barrage'],
        barrage: { windup: 1.2, count: [3,5], spread: [1.5,4], spacing: .18, travel: 1.1, radius: 2.2, damage: 13, stink: 25 } },
      melee: [{ name: '巨角頂擊', range: 3.8, reach: 2, radius: 2.2, windup: .7, damage: 19, cooldown: 1.5 },
        { name: '霸甲衝撞', range: 7, reach: 6, radius: 2.2, windup: 1.05, damage: 24, cooldown: 2.2, speed: 14, duration: .44 }] },
    lore: '糞甲蟲寶群體的首領。背負大型加農炮台，能連續發射火土糞球進行大範圍壓制，命中後會附加「惡臭」。' },
  spider: { name: '紫霆蛛后', element: '雷', weakTo: '風', rank: 'B', area: '紫晶礦坑', hp: 1400, money: [225000, 375000], drops: [['spiderSilk', 1], ['thunderCore', 0.6], ['spiderEgg', 0.15]], y: 5.0, respawnGM: 132,
    ai: { ...BOSS_MOVE, speed: 4.6, ranged: { range: 14, cooldown: 3.2, interval: 5, attacks: ['spit', 'field'],
        spit: { windup: .6, speed: 12, damage: 6, bind: 2.5, stun: 1, stunChance: .35 },
        field: { windup: 1.2, radius: 3.6, duration: 4, interval: .6, bind: .8, damage: 4 } },
      melee: [{ name: '蛛足掃擊', range: 3.7, reach: 2, radius: 2.1, windup: .65, damage: 14, cooldown: 1.3 },
        { name: '雷霆撲擊', range: 6.4, reach: 5.7, radius: 2.3, windup: .85, damage: 15, cooldown: 2, speed: 14, duration: .42 }] },
    lore: '統領迷宮深處的巨大蜘蛛型魔物。能放出帶電的蛛網，造成束縛與麻痺。對風屬性攻擊較為敏感。' },
};
const EFFECT_TEXT = { slow: '被黏液黏住了，腳步變慢！', acid: '酸液腐蝕！', poison: '中毒了！', stink: '好臭……！沾上「惡臭」了', none: '' };
// ---- 四間店鋪（更新項目 08）：廣場三個攤販移進城鎮房屋，各有室內、櫃台、店員、營業時間（HOURS 的鍵 = hours）
export const SHOPS = {
  weapon: { name: '武器店', hours: 'weapon', stock: ['woodSword', 'ironSword', 'dagger', 'bow', 'staff', 'shield', 'leatherCap', 'ironHelm', 'leatherVest', 'leatherPants', 'ironBoots'], buys: ['weapon', 'armor'] },
  food:   { name: '食品店', hours: 'food',   stock: ['bread', 'apple', 'skewer', 'cake', 'soup', 'milk'], buys: ['food'] },
  stone:  { name: '魔石店', hours: 'magic',  stock: ['fireStone', 'waterStone', 'windStone', 'earthStone', 'lightStone', 'starStone', 'copperRing', 'moonPendant', 'dimensionBox'], buys: ['stone', 'material', 'accessory'] },
  tailor: { name: '裁縫店', hours: 'tailor', stock: ['clothTunic', 'travelSkirt', 'linenShoes', 'softBoots', 'travelCloak', 'ribbonBand'], buys: ['armor', 'material'] },
};
// 四位店員（NPC個性設定.txt）：正式名字由開發者 2026-12-02 決定（德坎、瑪芮、賽洛斐爾、妮珂）；name 為 null 時顯示職稱 title；
// 好感度存在 st.npc[店鍵].affinity（AFFINITY：每天第一次聊天、第一次購買各加一點，分段決定聊天內容）
const AFFINITY = { chat: 2, buy: 1, tiers: [0, 5, 15] };
const SHOP_NPC = {
  weapon: { title: '武器店老闆', name: '德坎',
    craft: { good: '哈！這下敲得扎實，拿起來試試！', bad: '爐火還旺著，有材料再來練一回！' },
    hello: '來啦！要找趁手的傢伙，還是要我看看你那把？',
    greet: { morning: ['喔，一大早就來啦！爐子剛升好火，正是挑刀的好時候。'], day: ['來啦！別客氣，摸摸看、揮揮看，好武器是要用手感挑的。', '歡迎！今天打的這批劍，刃口可漂亮了。'], evening: ['打完一場回來了？武器有沒有缺口，拿來我瞧瞧。'], late: ['這麼晚還來？哈哈，跟我一樣是個閒不下來的傢伙。'] },
    chat: [['我這間店的每一把都是親手敲出來的，品質我掛保證！', '鐵要燒到發紅才好打，人也一樣，磨過才會變強。哈哈哈！', '防具也別小看，頭盔和靴子保住的可是你的小命。'],
      ['你最近出城的次數變多了吧？手臂看起來結實了點。', '告訴你個秘訣：揮劍之前先站穩，力氣是從腳底來的。', '迷夢熊睡著的時候最好打，先手偷襲最划算。'],
      ['哈，你一來我就知道今天生意不會差。……不買也沒關係，坐一下吧。', '以後我想用魔物素材打一把真正的好劍，到時候第一把給你試。', '倒下了可別硬撐，活著回來才能再來買武器啊！']],
    warn: (m) => `再 ${m} 分鐘就打烊啦，要買什麼趁現在！`, close: '時間到，今天的爐火要熄了！明天再來吧，路上小心。', thanks: '好眼光！拿去，別讓它生鏽了。', bye: '慢走！武器鈍了就拿回來。' },
  food: { title: '食品店老闆娘', name: '瑪芮',
    craft: { good: '香味都飄出來了！記得趁熱吃喔。', bad: '先歇一會兒，肚子餓了可別硬撐。' },
    hello: '今天的麵包剛出爐，香吧？慢慢挑喔～',
    greet: { morning: ['早安早安！麵包剛出爐，早餐吃了沒呀？'], day: ['歡迎光臨～今天的蘋果特別甜喔，要不要嚐一個？', '哎呀，是你呀！快進來快進來，外面風大吧？'], evening: ['忙了一天肚子餓了吧？晚餐要好好吃喔。'], late: ['這麼晚了呀……總之先吃點東西吧。'] },
    chat: [['我們家的麵包每天天還沒亮就開始烤，所以五點就開門囉！', '肉串要趁熱吃，冷了油會凝住就不好吃了。', '冒險者最常忘記的就是吃飯，我看過好多餓到頭昏的孩子……'],
      ['上次的麵包吃完了嗎？吃完要再來喔，我幫你留最好的那個。', '旅館的露珊娜那孩子好害羞，不過她熱的牛奶很好喝呢。', '公會的艾琳也是，總是忙到忘記吃午餐，我常偷塞點心給她。'],
      ['看到你平安回來我就放心了。……哎呀，我又在操心了，別在意。', '下次來幫我試吃新的蛋糕好不好？想讓你第一個吃！', '在外面受了委屈，回來這裡吃點東西就好囉。']],
    warn: (m) => `再 ${m} 分鐘就要關店囉～還沒買晚餐的要快喔！`, close: '要打烊囉！明天早上再來，晚餐別亂吃喔～', thanks: '謝謝惠顧！要記得吃喔，不要放到壞掉～', bye: '路上小心！餓了就回來喔～' },
  stone: { title: '魔石店店主', name: '賽洛斐爾',
    craft: { good: '……這個切面可以。下次再把邊角磨細一點。', bad: '……輪廓外那道磨痕，我一眼就看見了。' },
    hello: '……請慢慢看。但請不要用手指碰研磨面。',
    greet: { morning: ['……早。魔石在早晨的光線下，折射最為清楚。'], day: ['歡迎。今天的魔石，每一顆的切面誤差都在髮絲以下。', '……你來了。請慢慢看。'], evening: ['黃昏。魔石的光開始變得柔和……是我最喜歡的時段。'], late: ['夜深了。我通常在這個時間整理研究筆記。……有什麼需要？'] },
    chat: [['魔石的力量取決於屬性與研磨。切面差一度，效果就差一成。', '每一種魔石都有它的脾氣。了解它，它才會回應你。', '……請不要對著展示櫃哈氣。會起霧。'],
      ['你使用魔石的方式……比上次熟練了。很好。', '精靈的時間很長，所以我不急。但研磨這件事，我一刻也不想妥協。', '星辰魔石的原石很難得，我一年只磨得出幾顆。'],
      ['……你來的時候，我會先把研磨台收乾淨。不是特別為你。只是習慣。', '如果你願意，下次可以看我研磨。……當然，請保持安靜。', '和你說話不會讓我分心。……這很少見。']],
    warn: (m) => `……再 ${m} 分鐘閉店。請在那之前決定。`, close: '時間到了。今天的營業到此結束……晚安，請小心夜路。', thanks: '……很好的選擇。請珍惜地使用它。', bye: '……慢走。' },
  tailor: { title: '裁縫店店員', name: '妮珂',
    craft: { good: '這條線剪得真順，穿起來一定好看！', bad: '哎呀，這一剪歪得我的心都痛了……' },
    hello: '歡迎光臨～♪ 新到的布料超可愛的，快來看！',
    greet: { morning: ['早安～！今天的陽光好適合看布料的顏色喔！'], day: ['來啦來啦！新到的布料超可愛的，快來看！', '歡迎光臨～♪ 讓我看看你今天穿什麼……嗯嗯！'], evening: ['傍晚好～夕陽把布都染成金色了，好漂亮對吧！'], late: ['哈啊……（揉眼睛）這麼晚了還有客人呀，歡迎歡迎～'] },
    chat: [['布料要順著紋路剪，不然洗一次就會變形喔！', '搭配的秘訣是……上淺下深！這樣看起來比較高唷♪', '我的耳朵？不可以摸喔！……好啦，只能看。'],
      ['你上次穿的那件，我在街上看到了喔！很適合你～', '以後我想用風靈羽縫一件披風，輕飄飄的，一定很漂亮！', '看到有人把布剪歪……我的心也會跟著歪一下……（嘆氣）'],
      ['欸嘿嘿，我偷偷幫你量過尺寸了喔！什麼時候？秘～密♪', '如果是你的話，我願意把最喜歡的那匹布拿出來用。', '下次一起去看布料好不好？我想幫你挑一整套！']],
    warn: (m) => `再 ${m} 分鐘就要打烊囉～衣服挑好了嗎？`, close: '打烊時間到～！今天也謝謝光臨，明天見喔♪', thanks: '謝謝光臨～穿上之後要給我看喔！', bye: '掰掰～下次換一套來給我看喔♪' },
};
const npcName = (key) => SHOP_NPC[key].name || SHOP_NPC[key].title;
const TYPE_NAME = { weapon: '武器', armor: '防具／服裝', accessory: '飾品', stone: '魔石', food: '食品', material: '素材', quest: '任務道具', ticket: '票券' };
// 九個裝備位置：[存檔用的鍵, 顯示名稱, 可以放的 slot 種類]
const GEAR = [['head', '頭部', 'head'], ['body', '上衣', 'body'], ['legs', '下身', 'legs'], ['feet', '鞋子', 'feet'], ['cloak', '外套', 'cloak'],
  ['weapon', '武器', 'weapon'], ['offhand', '副手', 'offhand'], ['acc1', '飾品 1', 'acc'], ['acc2', '飾品 2', 'acc']];
const GEAR_KEYS = GEAR.map(([k]) => k), STAT_KEYS = ['atk', 'def', 'mag', 'hp'];
const SLOT_NAME = { weapon: '武器', offhand: '副手', head: '頭部', body: '上衣', legs: '下身', feet: '鞋子', cloak: '外套', acc: '飾品' };
// 品質（製作系統產出；商店商品一律「標準」）：數值倍率（暫定）
const CRAFT = {
  grades: [
    { q: '優良', min: .93, stat: 1.15, uses: 1.4 },
    { q: '標準', min: .75, stat: 1, uses: 1 },
    { q: '普通', min: .58, stat: .9, uses: .8 },
    { q: '瑕疵', min: .4, stat: .75, uses: .6 },
    { q: '製作失敗', min: 0, stat: 0, uses: 0 },
  ],
  failureLoss: .5,
  width: 360, height: 236, step: 4,
  tailor: { coverRadius: 15, far: 29, minCoverage: .55, weights: [.65, .25, .10],
    patterns: {
      body: [[146,36],[111,51],[72,87],[104,115],[126,96],[118,198],[242,198],[234,96],[256,115],[288,87],[249,51],[214,36],[200,57],[180,65],[160,57],[146,36]],
      legs: [[134,46],[163,51],[197,51],[226,46],[270,180],[230,195],[180,202],[130,195],[90,180],[134,46]],
      cloak: [[144,38],[113,57],[65,179],[104,195],[152,202],[208,202],[256,195],[295,179],[247,57],[216,38],[201,58],[180,66],[159,58],[144,38]],
      feet: [[160,49],[246,49],[246,146],[247,191],[110,191],[86,181],[80,166],[91,149],[123,141],[148,125],[160,105],[160,49]],
    } },
  grind: { radius: 18, spacing: 10, passes: 2, edge: 5, minCoverage: .45, weights: [.75, .25],
    outline: [[114,44],[248,44],[284,109],[229,191],[131,191],[76,109],[114,44]] },
};
const QUALITY = Object.fromEntries(CRAFT.grades.map(({ q, stat }) => [q, stat]));
const craftUses = (base, q) => Math.max(1, Math.round(base * (CRAFT.grades.find((g) => g.q === q)?.uses ?? 1)));
const craftStats = (item) => Object.fromEntries(['atk', 'def', 'mag', 'hp', 'heal', 'range', 'speed']
  .filter((k) => item[k] != null).map((k) => [k, item[k]]));
const RECIPE_SHOPS = { forge: 'weapon', cook: 'food', tailor: 'tailor', grind: 'stone' };
function recipe(id, product, method, materials, fee, unlock = null) {
  const item = ITEMS[product];
  return { id, product, category: item.type, materials, fee, baseStats: { ...craftStats(item), ...(item.use ? { use: { ...item.use } } : {}) },
    baseUses: item.uses ?? 0, method, shop: RECIPE_SHOPS[method], unlock, qualityRule: ['forge', 'cook'].includes(method) ? 'fixed' : method };
}
export const RECIPES = [
  recipe('ironSword', 'ironSword', 'forge', { metalGel: 2, acidGel: 1 }, 22500),
  recipe('shellShield', 'shellShield', 'forge', { babyShell: 3, metalGel: 1 }, 4500),
  recipe('bearVest', 'bearVest', 'forge', { bearPelt: 1, metalGel: 2 }, 18000, { rank: 'E' }),
  recipe('clawDagger', 'clawDagger', 'forge', { bearClaw: 1, acidGel: 2 }, 20000, { rank: 'E' }),
  recipe('kingPlate', 'kingPlate', 'forge', { kingArmor: 1, babyShell: 3, metalGel: 2 }, 42000, { rank: 'C' }),
  recipe('cannonBow', 'cannonBow', 'forge', { cannonPart: 1, metalGel: 3 }, 45000, { rank: 'C' }),
  recipe('mintLeaves', 'mintLeaves', 'cook', { moonHerb: 1 }, 0),
  recipe('mintSachet', 'mintSachet', 'cook', { mintLeaves: 1 }, 0),
  recipe('manaStabilizer', 'manaStabilizer', 'cook', { mintLeaves: 1 }, 0),
  recipe('mintTea', 'mintTea', 'cook', { mintLeaves: 1 }, 0),
  recipe('soup', 'soup', 'cook', { moonHerb: 1 }, 60),
  recipe('appleToast', 'appleToast', 'cook', { apple: 1, bread: 1 }, 30),
  recipe('moonMilk', 'moonMilk', 'cook', { moonHerb: 1, milk: 1 }, 80),
  recipe('dewPudding', 'dewPudding', 'cook', { flowerDew: 1, apple: 1, milk: 1 }, 140),
  recipe('travelSkirt', 'travelSkirt', 'tailor', { slimeGel: 3 }, 1000),
  recipe('travelCloak', 'travelCloak', 'tailor', { windFeather: 3, slimeGel: 2 }, 1800),
  recipe('bearBoots', 'bearBoots', 'tailor', { bearPaw: 1, slimeGel: 2 }, 22000, { rank: 'E' }),
  recipe('thunderCoat', 'thunderCoat', 'tailor', { spiderSilk: 1, windFeather: 2 }, 30000, { rank: 'D' }),
  recipe('waterStone', 'waterStone', 'grind', { flowerDew: 2, slimeGel: 2 }, 6000),
  recipe('windStone', 'windStone', 'grind', { windCrystal: 1, slimeGel: 2 }, 1200),
  recipe('earthStone', 'earthStone', 'grind', { stinkBall: 2, slimeGel: 2 }, 4000),
  recipe('emberStone', 'emberStone', 'grind', { stinkCore: 1, acidGel: 2 }, 32000, { rank: 'C' }),
  recipe('thunderStone', 'thunderStone', 'grind', { thunderCore: 1, spiderSilk: 1, slimeGel: 2 }, 32000, { rank: 'D' }),
];
// 背包分類
const BAG_TABS = [['all', '全部'], ['weapon', '武器'], ['armor', '防具／服裝'], ['acc', '飾品'], ['stone', '魔石'], ['material', '素材'], ['food', '食品'], ['quest', '任務道具'], ['other', '其他']];
const tabOf = (it) => (it.slot === 'weapon' || it.slot === 'offhand' ? 'weapon' : ['head', 'body', 'legs', 'feet', 'cloak'].includes(it.slot) ? 'armor' : it.type === 'accessory' ? 'acc'
  : it.type === 'stone' ? 'stone' : it.type === 'material' ? 'material' : it.type === 'food' ? 'food' : it.type === 'quest' ? 'quest' : 'other');
const SLOTS = 48, SELL_RATE = 0.5, BASE = { atk: 2, def: 1, mag: 0, hp: 100 };

// ---- 貨幣 -----------------------------------------------------------------------------------------------------------
const split = (c) => [Math.floor(c / 10000), Math.floor((c % 10000) / 100), c % 100];
export const moneyText = (c) => { const [g, s, b] = split(Math.max(0, Math.round(c))); const p = []; if (g) p.push(`${g} ${t('金幣')}`); if (s) p.push(`${s} ${t('銀幣')}`); if (b || !p.length) p.push(`${b} ${t('銅幣')}`); return p.join(' '); };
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
  herb:    (r) => { const n = intIn(r, 2, 5); return { type: '採集', title: '月露薄荷採集', client: '藥師 莉莉', desc: `到東邊的月光草原採集 ${n} 株月露薄荷。`, goal: { item: 'moonHerb', n }, reward: { money: n * 2500, items: r() < 0.5 ? ['soup'] : [] } }; },
  feather: (r) => { const n = intIn(r, 1, 3); return { type: '採集', title: '風靈羽收集', client: '魔石店 露米', desc: `想做新的風鈴，需要 ${n} 片風靈羽（擊退風精靈時有機會掉落）。`, goal: { item: 'windFeather', n }, reward: { money: n * 12000 } }; },
  gel:     (r) => { const n = intIn(r, 2, 4); return { type: '採集', title: '史萊姆凝膠收購', client: '雜貨商 湯姆', desc: `做緩衝材要用，收購 ${n} 團史萊姆凝膠。`, goal: { item: 'slimeGel', n }, reward: { money: n * 3000 } }; },
  acid:    (r) => { const n = intIn(r, 1, 2); return { type: '採集', title: '酸性膠液收購', client: '藥師 莉莉', desc: `製藥需要 ${n} 份酸性膠液（藍綠色史萊姆身上才有）。`, goal: { item: 'acidGel', n }, reward: { money: n * 8000 } }; },
  clean:   (r) => { const all = [0, 1, 2, 3], piles = all.filter(() => r() < 0.85); if (piles.length < 3) piles.splice(0, piles.length, 0, 1, 2); return { type: '勞動', title: '公會大掃除', client: '冒險者公會', desc: `公會大廳的地板上有 ${piles.length} 處灰塵堆，請打掃乾淨。`, goal: { clean: piles.length, piles }, reward: { money: 3000 * piles.length + 2000, items: ['bread', 'milk'] } }; },
  docs:    (r) => { const k = intIn(r, 3, 4), order = LEDGER_LINES.map((f, i) => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map(([, i]) => i); return { type: '文書處理', title: '帳簿整理', client: '冒險者公會', desc: `核對今天的帳目（共 ${k} 筆）。接下後先到櫃台找艾琳報到，再到大廳左邊的桌子用計算機算好、把答案寫在帳簿上。`, goal: { docs: k, sheet: order.map((i) => LEDGER_LINES[i](r)) }, reward: { money: 5000 * k } }; },
  beetles: (r) => { const n = intIn(r, 3, 5); return { type: '討伐', title: '糞甲蟲寶驅除', client: '西部農會', desc: `甲蟲平原的糞甲蟲寶在田邊亂丟臭彈，農夫們都不敢下田了。請擊倒 ${n} 隻。（小心惡臭！）`, goal: { kill: 'beetle', n }, reward: { money: n * 4000 } }; },
  // 頭目討伐（高危險・高報酬）與頭目素材收購：不是每天都有
  boss_bear:   () => ({ type: '討伐', boss: true, minRank: 'E', title: '【頭目】迷夢熊討伐', client: '伐木工頭 葛倫', desc: '伐木工不小心吵醒了迷夢熊，牠爆走後在森林裡橫衝直撞，伐木場被毀了一半！請到村子西邊的迷夢森林擊倒牠。（危險度 A）', goal: { kill: 'bear', n: 1 }, reward: { money: BEAR_REWARD } }),
  boss_king:   () => ({ type: '討伐', boss: true, minRank: 'C', title: '【頭目】霸甲蟲王討伐', client: '西部農會 會長 瑪格麗特', desc: '霸甲蟲王的群體逼近西邊的麥田，炮擊把整片田都燒焦了……再這樣下去今年就沒有收成了！（危險度 S）', goal: { kill: 'king', n: 1 }, reward: { money: 1500000, items: ['starStone'] } }),
  boss_spider: () => ({ type: '討伐', boss: true, minRank: 'D', title: '【頭目】紫晶礦坑解封', client: '礦工頭 布魯諾', desc: '紫晶礦坑深處出現了紫霆蛛后，整條坑道被電網封住，礦工們進不去。請擊倒牠讓礦坑重新開工。（危險度 B・弱點：風屬性）', goal: { kill: 'spider', n: 1 }, reward: { money: 1100000 } }),
  mat_pelt:    () => ({ type: '交付', title: '迷夢熊毛皮收購', client: '綿羊亭 露珊娜', desc: '想、想幫客人做一條特別暖的被子……需要 1 張迷夢熊毛皮……（小聲）', goal: { item: 'bearPelt', n: 1 }, reward: { money: 200000, items: ['restTicket'] } }),
  mat_silk:    () => ({ type: '交付', title: '帶電蛛絲收購', client: '魔導工坊 艾德溫', desc: '研究導電魔導線，需要 2 捆帶電蛛絲（紫霆蛛后的素材）。', goal: { item: 'spiderSilk', n: 2 }, reward: { money: 350000 } }),
  mat_armor:   () => ({ type: '交付', title: '霸甲蟲硬甲收購', client: '鐵匠 阿德', desc: '想打一面擋得住炮擊的盾，需要 1 片霸甲蟲硬甲。', goal: { item: 'kingArmor', n: 1 }, reward: { money: 400000 } }),
  mat_shell:   () => ({ type: '交付', title: '糞甲蟲甲殼收購', client: '防具店學徒 莉亞', desc: '練習做防具，需要 3 片糞甲蟲甲殼（甲蟲平原的糞甲蟲寶身上有）。', goal: { item: 'babyShell', n: 3 }, reward: { money: 25000 } }),
  invest:  () => ({ type: '調查', title: '廣場的異變', client: '風鈴鎮 鎮長', desc: '最近廣場常颳起怪風。請調查廣場上 3 處可疑的地方（魔法陣、噴水池的水晶、路燈），再回櫃台報告。', goal: { clues: ['circle', 'awning', 'lamp'] }, reward: { money: 150000, items: ['lightStone'] }, once: true }),
};
const BEAR_REWARD = 580 * 10000;
const RANKS = [['F', 0], ['E', 2], ['D', 5], ['C', 9], ['B', 14], ['A', 20]];
const rankOf = (pts) => RANKS.filter(([, p]) => pts >= p).pop()[0];
const rankIdx = (r) => RANKS.findIndex(([k]) => k === r);
const QUEST_RANK = { clean: 'F', docs: 'F', slime: 'F', herb: 'D', feather: 'D', gel: 'D', acid: 'D', spirit: 'D' };
const questRank = (q) => q.boss ? 'A' : QUEST_RANK[q.tpl] || q.minRank;
const meetsQuestRank = (q, rank) => !questRank(q) || rankIdx(rank) >= rankIdx(questRank(q));


// ==== 集中設定（數值平衡都改這裡；標「暫定」的見 UPDATE_DECISIONS.md） ==========================================
// 世界時間（全遊戲唯一的時鐘）：現實 2 小時＝遊戲 24 小時，倍率 12（現實 1 秒＝遊戲 12 秒，現實 5 秒＝遊戲 1 分鐘）
const TIME = { realSecondsPerDay: 7200, gameSecondsPerDay: 86400, multiplier: 12, maxFrameSeconds: 1 };
const GAME_MIN_PER_SEC = TIME.multiplier / 60;
// 營業時間（遊戲分鐘）；打烊前提醒（遊戲分鐘）
export const HOURS = { guild: [9 * 60, 22 * 60], food: [5 * 60, 19 * 60], weapon: [9 * 60, 22 * 60], magic: [11 * 60, 23 * 60], tailor: [10 * 60, 21 * 60], inn: [0, 24 * 60] };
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
const DORMANT_REQUESTS = new Set(['beetles', 'boss_king', 'boss_spider', 'mat_silk', 'mat_armor', 'mat_shell']);
const BOARD = { min: 5, max: 8, cooldown: 2, bossChance: 0.24, maxActive: 3,
  weights: { 討伐: 1, 採集: 1, 勞動: 1, 文書處理: 1, 調查: 1, 交付: 0.7 } };
function postingsFor(day, done = {}, rank = 'F', claimed = {}, active = []) {
  const r = qrng(day * 7919 + 17);
  const pool = Object.entries(QUEST_TPL).map(([tpl, make], i) => ({
    tpl, ...make(qrng(day * 104729 + i * 31 + 7)), day, id: `${tpl}-${day}-${i}`,
  })).filter((q) => !DORMANT_REQUESTS.has(q.tpl) && (!q.once || !done[q.tpl]) && !active.includes(q.tpl) &&
    (claimed[q.tpl] == null || day - claimed[q.tpl] > BOARD.cooldown) &&
    meetsQuestRank(q, rank) && (!q.boss || r() < BOARD.bossChance));
  const list = [], count = intIn(r, BOARD.min, BOARD.max);
  while (pool.length && list.length < count) {
    let t = r() * pool.reduce((sum, q) => sum + BOARD.weights[q.type], 0);
    let i = 0;
    while (i < pool.length - 1 && (t -= BOARD.weights[pool[i].type]) > 0) i++;
    list.push(pool.splice(i, 1)[0]);
  }
  return list;
}
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const CLUES = {
  circle: '地上的魔法陣光紋被吹得歪歪扭扭，像是有什麼小東西在上面轉圈圈玩耍過。',
  awning: '噴水池水晶的縫隙裡卡著幾片半透明、閃閃發亮的羽毛……這是風靈羽？',   // id 沿用舊名（攤位已移除），舊存檔進行中的調查仍可完成
  lamp: '路燈下掛著的玻璃風鈴叮噹作響，四周飄著淡淡的花香。風精靈好像很喜歡這裡。',
  shrine: '古老的石碑上刻著：「風鈴響處，風之子嬉遊。勿以刃驚之，以花香待之。」',
};

// ---- 紙片風格的小圖示（SVG，深棕切邊 + 亮面） ----------------------------------------------------------------------
const INK = '#3a2412';
const itemIcons = new WeakMap();
function iconSVG(item) {
  if (!itemIcons.has(item)) itemIcons.set(item, drawItemIcon(item));
  return itemIcons.get(item);
}
function drawItemIcon(item) {
  const [, foodColor, foodAccent] = item.icon;
  const [kind, a = '#ccc', b = '#888'] = item.icon;
  const s = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const hi = 'fill="rgba(255,246,226,.55)"';
  const body = {
    ...UPDATE8_ICONS,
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
    bread: `<path d="M6 30 Q6 14 24 14 Q42 14 42 30 Q42 36 36 36 L12 36 Q6 36 6 30 Z" fill="${foodColor ?? '#d9a35a'}" ${s}/><path d="M15 20 L19 26 M23 18 L27 25 M31 20 L34 26" stroke="${foodAccent ?? '#8a5a2a'}" stroke-width="2.5" stroke-linecap="round"/><path d="M10 26 Q12 18 22 17 L14 24 Z" ${hi}/>`,
    apple: `<circle cx="24" cy="28" r="14" fill="#c8453a" ${s}/><path d="M24 14 Q24 9 27 6" stroke="${INK}" stroke-width="2.5" fill="none"/><path d="M26 11 Q34 6 37 12 Q30 15 26 11 Z" fill="#7f9a5a" ${s}/><ellipse cx="18" cy="23" rx="4" ry="3" ${hi}/>`,
    skewer: `<path d="M6 42 L42 6" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/><rect x="11" y="27" width="10" height="10" rx="3" transform="rotate(-45 16 32)" fill="#9a4a2a" ${s}/><rect x="19" y="19" width="10" height="10" rx="3" transform="rotate(-45 24 24)" fill="#7f9a5a" ${s}/><rect x="27" y="11" width="10" height="10" rx="3" transform="rotate(-45 32 16)" fill="#9a4a2a" ${s}/>`,
    cake: `<path d="M6 30 L42 22 L42 38 L6 42 Z" fill="#f3e6c8" ${s}/><path d="M6 30 L42 22 L42 28 L6 35 Z" fill="${foodColor ?? '#e0b24a'}" ${s}/><path d="M6 30 L24 12 L42 22 Z" fill="#f6ecd4" ${s}/><circle cx="25" cy="16" r="3.5" fill="${foodAccent ?? '#c8453a'}" ${s}/>`,
    soup: `<path d="M6 22 L42 22 Q42 40 24 40 Q6 40 6 22 Z" fill="#7a4a78" ${s}/><ellipse cx="24" cy="22" rx="18" ry="4" fill="#9fb05a" ${s}/><path d="M18 14 Q16 10 19 7 M26 15 Q24 10 27 6" stroke="#f3e6c8" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M10 26 Q12 34 18 36 L12 30 Z" ${hi}/>`,
    milk: `<path d="M18 6 L30 6 L30 12 L34 18 L34 42 L14 42 L14 18 L18 12 Z" fill="#f6f1e6" ${s}/><rect x="14" y="24" width="20" height="10" fill="${foodColor ?? '#4f9ad0'}" ${s}/><rect x="17" y="3" width="14" height="5" rx="1.5" fill="${foodAccent ?? '#c8453a'}" ${s}/><path d="M16 19 L20 13 L20 22 Z" ${hi}/>`,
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
.pc-journal-hud {position:fixed;right:10px;bottom:132px;z-index:23;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:calc(100vw - 20px);pointer-events:none}
.pc-journal-toggle {pointer-events:auto}
.pc-journal {font-family:var(--game-font);color:#513822}
.pc-journal-spread {display:grid;grid-template-columns:minmax(0,1fr) 12px minmax(0,2.2fr);border:2px solid #ab875e;border-radius:12px;background:#f6e9c9;box-shadow:0 4px 0 #b59369,inset 0 0 26px #b7966b55;overflow:hidden}
.pc-journal-spine {background:linear-gradient(90deg,#ae8e65aa,#82603999 40%,#ae8e651a)}
.pc-journal-list,.pc-journal-page {min-width:0;overflow:auto;overflow-wrap:anywhere;max-height: min(53vh,470px);padding:12px;box-sizing:border-box}
.pc-journal-list {display:flex;flex-direction:column;gap:6px}
.pc-journal-list button {flex:none;display:flex;align-items:center;gap:8px;text-align:left;font-size:.9em}
.pc-jthumb {width:35px;height:35px;flex:none;display:grid;place-items:center;border-radius:8px;background:radial-gradient(circle at 45% 32%,#fff7df,#ded0af);outline:1px solid #ad89634a}
.pc-jthumb img,.pc-jthumb svg {width:31px;height:31px;object-fit:contain}
.pc-journal-page figure {background:radial-gradient(ellipse at center,#fff8e8,#e7d2aa);box-shadow:inset 0 0 0 1px #a8845866;border-radius:8px}
.pc-hearts {color:#a83f52;display:inline-flex;flex-wrap:wrap;letter-spacing:.08em}
.pc-hearts span {color:#a07070}
.pc-scene-fade{position:fixed;inset:0;background:#1d1718;opacity:0;pointer-events:none;z-index:200;transition:opacity .42s}
.pc-act-emote{position:fixed;z-index:40;pointer-events:none;transform:translate(-50%,-120%);padding:3px 9px;border:1px solid #694c3f;border-radius:45% 49% 43% 37%;background:#fff0d1;color:#693f48;box-shadow:2px 3px #724c4666;font-size:22px;font-weight:900;animation:pc-emote-in .23s ease-out}
.pc-act-emote[data-icon=heart],.pc-act-emote[data-icon=angry]{color:#aa3850}
.pc-act-emote[data-icon=sweat],.pc-act-emote[data-icon=tear]{color:#40768b}
@keyframes pc-emote-in{from{opacity:0;transform:translate(-50%,-80%) scale(.6)}to{opacity:1;transform:translate(-50%,-120%) scale(1)}}
.pc-heart-grid i {font-style:normal;background:linear-gradient(to right,#a83f52 var(--heart),#bca6a0 var(--heart));color:transparent;background-clip:text;font-size:19px}
.pc-gift-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px}
.pc-gift-list svg{width:22px;height:22px;vertical-align:middle}
.pc-staff-bubble {position:fixed;transform:translate(-50%,-112%);padding:7px 11px;background:#fff5dc;color:#503327;border:1px solid #876445;border-radius:9px;box-shadow:2px 3px 0 #47332455;pointer-events:none;font-size:14px}
.pc-staff-bubble::after {content:'';position:absolute;left:46%;bottom:-5px;width:8px;height:8px;background:#fff5dc;border-right:1px solid #876445;border-bottom:1px solid #876445;transform:rotate(45deg)}
.pc-cols.gear {grid-template-columns:minmax(0,1.12fr) minmax(0,.85fr) minmax(0,1fr);align-items:start}
.pc-cols.gear .pc-stats {margin:0;padding:10px}
.pc-cols.gear .pc-bagdrop {container-type:inline-size}
.pc-cols.gear .pc-grid {grid-template-columns:repeat(3,minmax(0,1fr));max-height:260px;max-height:100cqw;overflow:auto}
.pc-cols.gear .pc-doll {grid-template-columns:minmax(36px,1fr) minmax(52px,1.2fr) minmax(36px,1fr)}
.pc-level,.pc-abilities>div {display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 12px;background:#fbf0da;border:1px solid #ccb18d;border-radius:8px}
.pc-level {background:#e8d5b2}
.pc-abilities {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
.pc-abilities small {display:block;font-size:.78rem;color:#695341}
.pc-abilities strong small {display:inline}
@media(max-width:620px) {
  .pc-cols.gear {grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .pc-cols.gear .pc-doll {grid-template-columns:minmax(22px,1fr) minmax(24px,1fr) minmax(22px,1fr);grid-template-rows:repeat(5,40px);gap:8px 3px;padding:5px}
  .pc-cols.gear .pc-gslot {width:100%;height:36px;box-sizing:border-box;border-radius:6px}
  .pc-cols.gear .pc-gslot .lab {font-size:9px;padding:0 2px}
  .pc-cols.gear .pc-stats {padding:5px;font-size:12px}
  .pc-cols.gear .pc-stats .r {gap:4px}
  .pc-cols.gear .pc-stats b {font-size:12px}
  .pc-gearbag {grid-column:1/-1}
  .pc-abilities {grid-template-columns:1fr}
}
.pc-journal-list [aria-pressed="true"] {background:#d9b580}
.pc-journal-page figure {margin:0 auto;display:flex;justify-content:center;gap:8px}
.pc-journal-page figure :is(svg,img) {width:90px;max-width:100%;height:90px;object-fit:contain}
.pc-journal-page figure.monster img {width:calc((100% - 8px) / 2);min-width:0;max-width:260px;height:clamp(78px, 24vh, 192px);object-fit:contain}
.pc-journal-page figure.monster img:only-child {width:100%}
.pc-journal-page h3 {text-align:center}
.pc-journal-page dl {display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 12px}
.pc-journal-page dd {margin:0}
.pc-key-settings {display:flex;flex-wrap:wrap;gap:6px}
@media (max-width: 540px) {
  .pc-settings .row {grid-template-columns:1fr !important}
  .pc-journal-spread {grid-template-columns:minmax(0,1fr) 8px minmax(0,2.2fr)}
  .pc-journal-list,.pc-journal-page {padding:8px}
  .pc-journal-page dl {gap:4px 0;grid-template-columns:minmax(0,1fr)}
  .pc-journal-page dt {font-weight:700}
  .pc-journal-list button {white-space:normal;padding:5px}
}

.pc-ui { --paper:#f6ecd4; --paper2:#ecdcb8; --ink:#3a2412; --edge:#5a3a2a; --gold:#e0b24a; --lilac:#a996d0; --teal:#3f7f80; --red:#b4523c;
  font-family: var(--game-font); color: var(--ink); }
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
.pc-touch {position:fixed;inset:0;z-index:19;pointer-events:none}
.pc-touch button,.pc-stick {pointer-events:auto;touch-action:none;user-select:none;background:#fff4d9aa;border:1px solid #6d5449;color:#492f27;border-radius:14px}
.pc-stick {position:absolute;left:max(18px,env(safe-area-inset-left));bottom:22px;width:104px;height:104px;border-radius:50%;display:grid;place-items:center}
.pc-stick i {width:42px;height:42px;background:#704c526f;border-radius:50%;pointer-events:none}
.pc-touch-actions {position:absolute;right:max(16px,env(safe-area-inset-right));bottom:22px;display:grid;grid-template-columns:repeat(2,auto);gap:6px}
.pc-touch button {min-height:42px;padding:0 9px;font-weight:700}
.pc-touch-menu {position:absolute;right:60px;top:8px;display:flex;gap:4px}
.pc-touch-menu button {min-height:34px}
.pc-mobile .pc-hotbar {bottom:6px;max-width:52vw}
.pc-mobile .pc-hot {width:clamp(22px,5vw,38px);height:clamp(22px,5vw,38px)}
.pc-mobile .pc-keys {display:none}
.pc-touch-spells {display:flex;flex-wrap:wrap;gap:8px}
.pc-touch-spells svg {width:26px;height:26px;vertical-align:middle}
.pc-rotate {display:none}
@media(orientation:portrait) {.pc-rotate {display:grid;position:fixed;inset:0;place-items:center;background:#3f2c25;color:#fff5df;z-index:500;pointer-events:auto;font-size:20px}.pc-touch {display:none}}
@media(orientation:portrait) {.pc-ui:has(.pc-veil.open,.pc-talk.open) .pc-rotate {display:none}}
.pc-hud .pc-level-chip {font-size:13px;font-variant-numeric:tabular-nums}
.pc-exp {width:clamp(50px,7vw,94px);height:9px;border:1px solid #714c32;border-radius:6px;background:#ead9b9;overflow:hidden}
.pc-exp > i {display:block;height:100%;background:linear-gradient(#b3dfba,#51866d);transition:width .24s}
.pc-keys { position: fixed; top: 14px; right: 64px; z-index: 20; pointer-events: none; font-size: 13px; }
.pc-gearbtn { position: fixed; top: 14px; right: 14px; z-index: 21; width: 40px; height: 36px; justify-content: center; font-size: 20px; cursor: pointer; padding: 0; }
.pc-gearbtn:hover { background: #fff3c4; }
.pc-death .rows { display: grid; gap: 6px; margin-top: 6px; }
.pc-death .rows > div { display: grid; grid-template-columns: 130px 1fr; gap: 10px; padding: 8px 10px; background: #fbf4e2; border: 1.5px solid #c9ad7e; border-radius: 8px; }
.pc-death .rows b { color: #8a2a2a; }
.pc-death .note { margin-top: 10px; font-size: 13px; color: #6a4a32; }
.pc-settings .paper-language select { max-width: 100%; padding: 5px 8px; color: #453125; background: #fff9ec; border: 1px solid #c9ad7e; border-radius: 6px; font: inherit; }
.pc-settings .row { display: grid; grid-template-columns: 130px 1fr auto; gap: 12px; align-items: center; padding: 12px 4px; border-bottom: 1px dashed #c9b89a; font-weight: 700; }
.pc-settings input[type=range] { width: 100%; accent-color: #7a4a78; }
.pc-settings .val { font-variant-numeric: tabular-nums; min-width: 48px; text-align: right; }
.pc-settings .note { font-size: 12px; color: #8a6a4a; font-weight: 400; grid-column: 1 / -1; margin-top: -4px; }
@media (max-width: 900px) { .pc-keys { display: none; } .pc-hud { max-width: calc(100vw - 72px); } }
.pc-track { position: fixed; top: 64px; left: 14px; z-index: 19; pointer-events: none; display: flex; flex-direction: column; gap: 6px; max-width: 300px; }
.pc-track .t { background: rgba(246,236,212,.92); border: 2px solid var(--edge); border-radius: 9px; padding: 4px 10px; font-size: 13px; font-weight: 700; box-shadow: 0 2px 0 #b99a6a; }
.pc-track .t.ready { background: #fff3c4; }
.pc-track .t.story { background: #f3e6f0; border-color: #7a4a78; }
.pc-hint { position: fixed; right: 16px; bottom: 96px; z-index: 39; max-width: min(360px, calc(100vw - 32px)); background: var(--paper); border: 2px solid var(--edge); border-radius: 10px; padding: 9px 12px; font-size: 14px; line-height: 1.5; box-shadow: 0 3px 0 #b99a6a; cursor: pointer; }
.pc-hint::before { content: attr(data-caption) '　'; font-weight: 800; color: #7a4a78; }
.pc-chapter-finish { margin: 24px; padding: 48px 24px; text-align: center; color: #533a2c; background: var(--paper); border: 2px solid var(--edge); box-shadow: 0 6px 0 #b99a6a; animation: pc-chapter-fade 3.2s both; }
@keyframes pc-chapter-fade { 0%, 100% { opacity: 0; } 13%, 74% { opacity: 1; } }
.pc-reg { display: flex; flex-direction: column; gap: 10px; }
.pc-reg-name { display: flex; align-items: center; gap: 10px; font-weight: 800; }
.pc-reg-name input { flex: 1; max-width: 260px; font: inherit; font-size: 17px; padding: 8px 12px; border: 2px solid var(--edge); border-radius: 8px; background: #fffdf4; color: #2a1a10; caret-color: #b4523c; cursor: text; transition: background .12s, box-shadow .12s, border-color .12s; }
/* 滑鼠移到姓名欄、或正在輸入時，框線和底色都要明顯變化（淺色底上的文字游標很細，不容易看出是否在框內） */
.pc-reg-name input:hover { background: #fff3cf; border-color: #b4523c; box-shadow: 0 0 0 3px #f2cf8a; }
.pc-reg-name input:focus { outline: none; background: #ffffff; border-color: #b4523c; box-shadow: 0 0 0 3px #e7a25a; }
.pc-reg-name input::placeholder { color: #9a7a5a; }
.pc-reg-note { margin: 0; font-size: 13px; color: #6b5640; }
.pc-reg-warn { margin: 0; padding: 6px 10px; border-radius: 8px; background: #fff3c4; border: 2px dashed #b4823c; font-weight: 700; font-size: 14px; }
.pc-reg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.pc-reg-card { display: flex; flex-direction: column; gap: 4px; text-align: left; font: inherit; padding: 8px 10px; border: 2px solid var(--edge); border-radius: 10px; background: #fffaf0; cursor: pointer; box-shadow: 0 2px 0 #b99a6a; }
.pc-reg-card.on { background: color-mix(in srgb, var(--element) 18%, #fffaf0); outline: 3px solid var(--element); }
.pc-reg-card .el { display: flex; align-items: center; gap: 6px; color: var(--element); }
.pc-reg-card .el i { display: inline-flex; width: 22px; height: 22px; font-style: normal; }
.pc-reg-card .el i svg { width: 22px; height: 22px; }
.pc-reg-card .sp { display: flex; align-items: center; gap: 6px; }
.pc-reg-card .sp svg, .pc-reg-card .sp img { width: 28px; height: 28px; }
.pc-reg-card .sp small { margin-left: auto; padding: 1px 6px; border-radius: 6px; background: var(--element); color: #fff; font-weight: 800; }
.pc-reg-card .nums { font-size: 13px; font-weight: 700; }
.pc-reg-card .use { font-size: 12px; color: #5b4632; line-height: 1.45; }
.pc-reg-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-weight: 700; }
.pc-reg-sheet { background: #fffdf4; border: 2px solid var(--edge); border-radius: 10px; padding: 12px 16px; font-size: 15px; }
.pc-reg-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 8px; }
.pc-tag { display: inline-block; font-size: 11px; font-weight: 700; color: #fff8ea; padding: 0 6px; border-radius: 5px; border: 1.5px solid var(--ink); margin-right: 6px; white-space: nowrap; }
.pc-quest-marker { position: fixed; top: 0; left: 0; z-index: 20; color: #3d2d50; font-weight: 800; font-size: 13px; pointer-events: none; white-space: nowrap; }
.pc-quest-marker:not([hidden]) { padding: 3px 8px; border-radius: 10px; background: #fff7df; border: 1px solid #835caf; translate: -50% -100%; }
.pc-prompt { position: fixed; z-index: 21; transform: translate(-50%, -100%); pointer-events: none; background: var(--paper); border: 2px solid var(--edge);
  border-radius: 10px; padding: 5px 12px; font-size: 15px; font-weight: 700; white-space: nowrap; box-shadow: 0 3px 0 #b99a6a, 0 6px 12px rgba(58,36,18,.3); transition: opacity .15s; }
.pc-prompt::after { content: ''; position: absolute; left: 50%; bottom: -8px; margin-left: -7px; border: 7px solid transparent; border-top-color: var(--edge); border-bottom: 0; }
.pc-kbd { display: inline-block; min-width: 18px; text-align: center; padding: 0 5px; margin: 0 3px; border: 1.5px solid var(--ink); border-radius: 5px;
  background: #fff8ea; box-shadow: 0 2px 0 var(--ink); font-family: var(--game-font); }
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

.pc-slot .u { position: absolute; left: 3px; top: 2px; font-size: 10px; font-weight: 800; color: #fff8ea; background: #7a4a78; border-radius: 5px; padding: 0 3px; pointer-events: none; }
.pc-slot .qb { position: absolute; right: 3px; top: 2px; font-size: 10px; font-weight: 800; color: #fff; border-radius: 50%; width: 16px; height: 16px; display: grid; place-items: center; pointer-events: none; }
.pc-slot .q-優良 { background: #d0a020; } .pc-slot .q-普通 { background: #8a8a8a; } .pc-slot .q-瑕疵 { background: #a8584a; }
.pc-detail .cmp { margin-top: 4px; font-size: 12px; color: #6a4a32; }
.pc-detail .cmp .up { color: #3f8a4a; } .pc-detail .cmp .down { color: #c8453a; }
.pc-hot .u { position: absolute; left: 3px; top: 1px; font-size: 10px; font-weight: 800; color: #fff8ea; background: #7a4a78; border-radius: 5px; padding: 0 3px; pointer-events: none; }
canvas.aiming { cursor: crosshair !important; }
.pc-status.buff { background: #e6f2d8; border-color: #6fa83a; color: #2f6a2a; }
@media (max-width: 760px) { .pc-cols:not(.gear) { grid-template-columns: 1fr; } }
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
.pc-craft { max-width: 560px; margin: auto; }
.pc-craft-card { padding: 12px; margin: 8px 0; border: 1px solid #c9ad7e; border-radius: 9px; background: #fff8e7; }
.pc-craft-card h3, .pc-craft-card p { margin: 0 0 6px; }
.pc-craft-title { display: flex; align-items: center; gap: 8px; }
.pc-craft-title svg { width: 34px; height: 34px; flex: none; }
.pc-craft-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.pc-craft canvas { display: block; width: 100%; max-width: 460px; height: auto; margin: 8px auto; border-radius: 8px; touch-action: none; cursor: crosshair; }
.pc-craft output { display: block; margin: 8px 0; font-variant-numeric: tabular-nums; }
.pc-prompt.craft-prompt button { pointer-events: auto; min-height: 40px; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.pc-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 68px)); gap: 8px; justify-content: center; }

@media (max-width: 620px) { .pc-grid { grid-template-columns: repeat(6, minmax(0, 60px)); } }
.pc-slot { position: relative; aspect-ratio: 1; background: #fbf4e2; border: 2px solid #c9ad7e; border-radius: 10px; display: grid; place-items: center; cursor: pointer; user-select: none; touch-action: none; }
.pc-slot svg { width: 72%; height: 72%; filter: drop-shadow(1px 2px 0 rgba(58,30,10,.3)); pointer-events: none; }
.pc-slot.sel { border-color: var(--edge); box-shadow: 0 0 0 3px var(--lilac); }
.pc-slot .n { position: absolute; right: 4px; bottom: 2px; font-weight: 700; font-size: 13px; text-shadow: 0 0 3px #fff8ea, 0 0 3px #fff8ea; pointer-events: none; }
.pc-slot.dragging, .pc-gslot.dragging { opacity: .4; }
.pc-ghost { position: fixed; z-index: 50; width: 58px; height: 58px; transform: translate(-50%, -50%) rotate(-6deg); pointer-events: none;
  background: #fff8ea; border: 2px solid var(--edge); border-radius: 10px; display: grid; place-items: center; box-shadow: 0 8px 16px rgba(58,36,18,.35); }
.pc-ghost-hint { position:absolute;top:100%;min-width:118px;text-align:center;padding:4px;border-radius:6px;background:#753021;color:#fff4d8;font-size:13px;white-space:nowrap; }
.pc-ghost-hint.above {top:auto;bottom:100%}
.pc-ghost svg { width: 80%; height: 80%; }
.pc-tabs { display: flex; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
.pc-tab { cursor: pointer; border: 2px solid #c9ad7e; border-radius: 8px; padding: 3px 10px; background: #fbf4e2; font: inherit; font-size: 13px; font-weight: 700; }
.pc-tab.on { border-color: var(--edge); background: var(--lilac); color: #fff8ea; }
.pc-detail { margin-top: 12px; min-height: 64px; background: #fbf4e2; border: 2px dashed #c9ad7e; border-radius: 10px; padding: 10px; display: flex; gap: 12px; align-items: center; }
.pc-detail .pc-info { font-size: 14px; }
/* C 裝備畫面：說明欄預留高度，點選物品時面板不會變高、背包格不會跳動（否則雙擊會點歪） */
.pc-gearbag .pc-detail { min-height: 236px; align-items: flex-start; }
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
.pc-float { position: fixed; z-index: 22; pointer-events: none; font: 800 20px/1 var(--game-font); color: #fff8ea; transform: translate(-50%, -50%);
  text-shadow: -2px -2px 0 var(--ink), 2px -2px 0 var(--ink), -2px 2px 0 var(--ink), 2px 2px 0 var(--ink), 0 4px 6px rgba(0,0,0,.3); animation: pc-float 0.9s ease-out forwards; white-space: nowrap; }
.pc-float.hurt { color: #ff9a8a; } .pc-float.gold { color: #ffe08a; font-size: 15px; } .pc-float.item { color: #cfe6ff; font-size: 15px; } .pc-float.resist { color: #d8d0c4; font-size: 14px; }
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
.pc-talk .inp input { flex: 1; min-width: 0; font: inherit; font-size: 16px; padding: 6px 10px; border: 2px solid var(--edge); border-radius: 8px; background: #fffaf0; }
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
  background: radial-gradient(circle at 35% 30%, #e0584a, #a8281e 60%, #6e140e); color: #ffe6d8; font: 900 22px var(--game-font); box-shadow: 1px 3px 3px rgba(0,0,0,.4), inset 0 0 0 3px rgba(255,200,180,.25); }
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
.pc-card .rk { font: 800 28px/1 var(--game-font); color: #fff8ea; background: var(--red); border: 2px solid var(--ink); border-radius: 8px; width: 44px; height: 44px; display: grid; place-items: center; }
/* 快捷列 1~9 */
.pc-hotbar { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 31; display: flex; gap: 6px; padding: 6px 8px; background: rgba(246,236,212,.92);
  border: 2px solid var(--edge); border-radius: 12px; box-shadow: 0 3px 0 #b99a6a, 0 6px 14px rgba(58,36,18,.3); }
.pc-hot { position: relative; width: 50px; height: 50px; border: 2px solid #c9ad7e; border-radius: 9px; background: #fbf4e2; display: grid; place-items: center; cursor: pointer; touch-action: none; user-select: none; }
.pc-hot svg { width: 76%; height: 76%; filter: drop-shadow(1px 2px 0 rgba(58,30,10,.3)); pointer-events: none; }
.pc-hot .k { position: absolute; left: 4px; top: 1px; font: 700 12px var(--game-font); color: #8a6a4a; pointer-events: none; }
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
.pc-plate .warn { display: inline-block; color: #fff8ea; background: #c8453a; border: 2px solid var(--ink); border-radius: 50%; width: 22px; height: 22px; line-height: 19px; font: 900 16px/19px var(--game-font); margin-bottom: 2px; animation: pc-warn .25s infinite alternate; }
@keyframes pc-warn { to { transform: scale(1.15); } }
.pc-status { font-size: 12px !important; }
.pc-status.slow { background: #d6e8ff; } .pc-status.poison { background: #e6d6f0; } .pc-status.stink { background: #e8dcb0; }
.pc-mobile .pc-magic-toggle { right: max(16px, env(safe-area-inset-right)); bottom: 132px; }
.pc-magic-toggle { position: fixed; right: 10px; bottom: 82px; z-index: 23; pointer-events: auto; }

.pc-veil.research { padding:10px 15px 96px; }
.pc-veil.research .pc-panel { max-height:calc(100vh - 106px); max-height:calc(100dvh - 106px); }
.pc-rtools { display:flex; align-items:center; justify-content:space-between; gap:6px; margin:6px 0; }
.pc-rbench { position:relative; height:224px; border:1px solid #b99c70; border-radius:9px; background:repeating-linear-gradient(0deg,#77523408 0 1px,transparent 1px 5px),#eee0bd; box-shadow:inset 0 2px 5px #72513230; }
.pc-rbench.is-over { outline:2px solid #8d7048; outline-offset:-3px; }
.pc-rfield { position:absolute; inset:35px 45px; pointer-events:none; }
.pc-rpiece { position:absolute; translate:-50% -50%; box-sizing:border-box; width:86px; height:66px; display:grid; place-content:center; justify-items:center; padding:2px; border:1px solid #9f7c52; border-radius:6px; background:#fff5dd; box-shadow:0 3px #b69362; color:inherit; font:inherit; font-size:12px; line-height:1.1; cursor:grab; touch-action:none; pointer-events:auto; user-select:none; }
.pc-rpiece[aria-pressed=true] { outline:2px solid #785533; }
.pc-rpiece.is-dragging { opacity:0; pointer-events:none; }
.pc-rpiece.fused { animation:pc-rfuse .2s ease-out; }
.pc-rpiece.repelled { animation:pc-rrepel .22s ease-out; }
@keyframes pc-rfuse { from { transform:scale(.9); } }
@keyframes pc-rrepel { 40% { transform:rotate(5deg); } 75% { transform:rotate(-3deg); } }
.pc-rhint { margin:0; padding:16px; text-align:center; pointer-events:none; }
.pc-rhistory { margin:4px 0; padding:0; list-style:none; font-size:12px; }
.pc-rhistory strong { color:#715321; }
.pc-rglyph { display:inline-grid; place-items:center; flex:none; width:35px; height:35px; border:1px solid #c7af86; border-top:3px solid var(--tint); border-radius:5px; box-sizing:border-box; background:#fbf4df; }
.pc-rglyph svg { display:block; width:90%; height:90%; }
.pc-rresult { font-size:13px; background:#f7ecd1; }
.pc-rresult[data-result] { animation:pc-rstamp .24s ease-out; }
@keyframes pc-rstamp { from { opacity:.35; } to { opacity:1; } }
.pc-rfilter { display:grid; grid-template-columns:minmax(0,2fr) repeat(2,minmax(0,1fr)); gap:6px; margin:9px 0; }
.pc-rfilter :is(input,select) { width:100%; min-width:0; min-height:40px; box-sizing:border-box; border:1px solid #b99c70; border-radius:6px; background:#fff9ea; color:#503724; padding:4px; font:inherit; }
.pc-rlist { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,135px),1fr)); gap:6px; max-height:220px; overflow:auto; padding:3px; scrollbar-gutter:stable; }
.pc-rcard { display:flex; align-items:center; text-align:left; gap:5px; min-width:0; padding:5px; color:#503724; background:#fff7e4; border:1px solid #c1a679; border-radius:6px; font:inherit; cursor:pointer; user-select:none; }
.pc-rcard:hover, .pc-rcard:focus-visible { background:#f3e3bf; }
.pc-rcard .pc-rglyph { touch-action:none; cursor:grab; }
.pc-rcard small { display:block; font-size:11px; color:#70513a; }
.pc-rghost { position:fixed; z-index:50; pointer-events:none; }
.pc-rnotes { max-height:260px; overflow:auto; padding-inline-start:24px; }
.pc-rnotes li { padding:6px 0; border-bottom:1px solid #d8c399; }
.pc-rdiscover { position:fixed; inset:10px 0 96px; margin:auto; width:min(460px,calc(100% - 52px)); max-width:none; max-height:calc(100dvh - 126px); box-sizing:border-box; padding:0; color:var(--ink); background:#fff4d8; border:2px solid #9c754e; border-radius:14px; box-shadow:0 5px #ad8759,0 14px 36px #35231555; animation:pc-rreveal .28s ease-out; }
.pc-rdiscover::backdrop { background:#34251966; }
.pc-rdiscovery-paper { position:relative; overflow:hidden; display:grid; justify-items:center; gap:9px; padding:clamp(16px,4vw,32px); text-align:center; background:repeating-linear-gradient(0deg,#77523408 0 1px,transparent 1px 5px); }
.pc-rdiscovery-paper .pc-rglyph { width:78px; height:78px; }
.pc-rdiscovery-paper p { margin:0; }
.pc-rdiscovery-kicker { color:#765024; font-weight:700; letter-spacing:.12em; }
.pc-rdiscovery-stats { padding:8px 0; border-block:1px dashed #c9ad7e; font-size:13px; line-height:1.5; }
.pc-rconfetti { position:absolute; top:64px; left:50%; width:7px; height:10px; background:#c69b4c; pointer-events:none; opacity:0; animation:pc-rpaper .58s ease-out; }
.pc-rconfetti:nth-child(even) { background:#82a598; }
@keyframes pc-rreveal { from { opacity:.45; transform:translateY(8px) scale(.96); } }
@keyframes pc-rpaper { 20% { opacity:.8; } to { opacity:0; transform:translate(var(--x),var(--y)) rotate(var(--angle)); } }
@media (min-width:900px) {
  .pc-rworkspace { display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 3fr); gap:16px; align-items:start; }
  .pc-rtable { grid-column:2; grid-row:1; }
  .pc-rlibrary { grid-column:1; grid-row:1; }
  .pc-rlist { max-height:min(280px,42vh); align-content:start; }
}
.pc-runknown { display:grid; place-items:center; width:100px; height:100px; margin:auto; color:#f4e4c6; border-radius:40% 45% 38% 41%; background:#665542; font-size:38px; }
.pc-journal-page figure .pc-rglyph { width:94px; height:94px; }
@media (max-width:460px) { .pc-veil.research .pc-panel { padding:10px; } .pc-magic-panel .pc-head { gap:4px; margin-bottom:6px; padding-bottom:5px; } .pc-magic-panel .pc-head h2 { font-size:18px; } .pc-rfilter { grid-template-columns:1fr 1fr; } .pc-rfilter input { grid-column:1/-1; } .pc-rlist { max-height:188px; align-content:start; } }
@media (prefers-reduced-motion:reduce) { .pc-rresult[data-result], .pc-rpiece, .pc-rdiscover, .pc-rconfetti { animation:none !important; } }

.pc-magic-panel { min-width: 0; overflow-wrap: anywhere; }
.pc-magic-panel .pc-head, .pc-magic-tabs, .pc-magic-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.pc-magic-panel .pc-head h2 { flex: 1 1 auto; }
.pc-magic-panel details, .pc-magic-card { margin: 10px 0; padding: 10px; border: 1px solid #c9ad7e; border-radius: 8px; background: #fbf4e2; }
.pc-magic-card h3 { margin: 0; color: var(--element); }
.pc-magic-panel :is(select, summary), .pc-magic-panel button, .pc-magic-toggle { min-height: 40px; }
.pc-magic-panel .pc-rhelp { margin:6px 0; padding:4px 8px; }
.pc-rhelp summary { line-height:40px; cursor:pointer; }
.pc-magic-panel select { max-width: 100%; font: inherit; color: var(--ink); background: var(--paper); }
.pc-magic-tabs button { min-width: 40px; border-bottom: 3px solid var(--element); }
.pc-magic-tabs [aria-pressed="true"] { background: var(--edge); color: var(--paper); }
.pc-magic-turn { position: fixed; inset: 0; z-index: 24; pointer-events: none; display: grid; place-items: center; }
.pc-magic-turn[hidden] { display: none; }
/* 蓄力：角色頭頂的小進度條（不遮擋戰鬥畫面）；快捷欄上被選擇的魔法發光 */
.pc-charge { position: fixed; z-index: 23; width: 64px; height: 8px; margin: -4px 0 0 -32px; border: 2px solid #3a2412; border-radius: 6px; background: rgba(251,244,226,.85); pointer-events: none; overflow: hidden; box-shadow: 0 2px 0 rgba(58,36,18,.35); }
.pc-charge[hidden] { display: none; }
.pc-charge i { display: block; height: 100%; width: 0; background: var(--element, #8a6ad0); transition: width .05s linear; }
.pc-charge.ready { border-color: #fff4cc; box-shadow: 0 0 10px var(--element, #8a6ad0), 0 2px 0 rgba(58,36,18,.35); animation: pc-chargeready .5s ease-in-out infinite alternate; }
@keyframes pc-chargeready { to { transform: scale(1.08); } }
.pc-hot.armed { border-color: var(--gold, #e0b24a); box-shadow: 0 0 0 3px rgba(224,178,74,.55), 0 0 14px rgba(224,178,74,.6); transform: translateY(-3px); }
/* 備用樣式（ui-art.js 載入後由它的 UI_CSS 覆蓋外觀）：HUD 魔法、拾取提示、丟棄視窗、羅盤、狀態圖示 */
.pc-spellchip { display: flex; align-items: center; gap: 6px; background: var(--paper); border: 2px solid var(--edge); border-radius: 10px; padding: 4px 10px; font-weight: 700; font-size: 14px; pointer-events: none; }
.pc-spellchip.none { opacity: .7; } .pc-spellchip .ico svg, .pc-spellchip .ico .spell-rune { width: 26px; height: 26px; display: inline-block; } .pc-hot svg.spell-ico, .pc-hot > svg { width: 70%; height: 70%; } .pc-spellchip .cd { color: #8a3a3a; min-width: 2.5em; }
.pc-pickup { position: fixed; z-index: 22; transform: translate(-50%, -100%); display: flex; align-items: center; gap: 6px; background: var(--paper); border: 2px solid var(--edge); border-radius: 9px; padding: 3px 9px; font-size: 13px; pointer-events: none; white-space: nowrap; }
.pc-pickup .ico svg { width: 22px; height: 22px; } .pc-pickup .key { background: #fff8ea; border: 1.5px solid var(--ink); border-radius: 5px; padding: 0 5px; font-weight: 800; }
.pc-discard { margin-top: 10px; padding: 10px; border: 2px dashed #c9ad7e; border-radius: 10px; background: #fbf4e2; } .pc-discard .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; } .pc-discard input { width: 70px; font: inherit; } .pc-discard .warn { margin-top: 8px; color: #8a3a3a; font-weight: 700; }
.pc-discard [data-dc="ok"] { touch-action: manipulation; }
.pc-wheel-host { position: fixed; inset: 0; z-index: 26; pointer-events: none; } .pc-wheel-host > * { pointer-events: auto; }
.pc-wheel-fallback { transform: translate(-50%, -50%); display: grid; grid-template-columns: repeat(4, auto); gap: 6px; background: rgba(58,40,30,.5); padding: 10px; border-radius: 14px; color: #fff; }
.pc-wheel-fallback .pc-wheel-slot { padding: 6px 8px; border-radius: 8px; background: rgba(58,40,30,.5); } .pc-wheel-fallback .pc-wheel-slot.sel { background: rgba(240,200,80,.95); color: #3a2412; }
.pc-stico { display: inline-flex; width: 15px; height: 15px; margin-left: 3px; vertical-align: middle; font-size: 11px; } .pc-stico svg { width: 100%; height: 100%; }
.pc-float.burn { color: #ffb070; font-size: 13px; }
.pc-magic-gesture { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; width: min(220px, 85vw); text-align: center; }
.pc-magic-gesture p { grid-column: 1 / -1; margin: 0; background: var(--paper); border: 1px solid var(--edge); border-radius: 8px; padding: 4px; }
.pc-magic-dot { pointer-events: auto; touch-action: none; justify-self: center; width: 48px; height: 48px; border-radius: 50%; border: 3px solid #fff4cc; background: var(--element); color: white; box-shadow: 0 0 15px var(--element); font-size: 23px; cursor: pointer; }
.pc-magic-dotspace { min-height: 48px; }
.pc-magic-cancel { grid-column: 1 / -1; justify-self: center; min-height: 40px; pointer-events: auto; touch-action: none; }
.pc-hot .spell-rune, .pc-ghost .spell-rune { color: var(--element); font-size: 23px; }
@media (max-width: 480px) {
  .pc-hud { gap:5px; }
  .pc-hud .pc-chip { padding:4px 7px; font-size:13px; gap:5px; white-space:nowrap; }
  .pc-hud .pc-hp { width:60px; }
  .pc-ui .pc-hotbar { gap: 0; padding-inline: 0; }
  .pc-ui .pc-hot { box-sizing: border-box; width: min(40px, calc((100vw - 10px) / 9)); height: 42px; }
}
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
/* 手機排版（2026-12-02，與 Codex 交叉審查後修正）：對話框彈出時保持置中、觸控目標至少約 40px、
   窄螢幕賣出列的數量鍵換到下一行、立繪縮小；橫式矮螢幕讓面板用滿高度並收起快捷欄 */
.pc-talk.open { animation-name: pc-talkpop; }
@keyframes pc-talkpop { from { transform: translateX(-50%) perspective(900px) rotateX(70deg); } to { transform: translateX(-50%) perspective(900px) rotateX(0); } }
@media (max-width: 600px) {
  .pc-talk .por { width: 96px; } .pc-talk .por img { height: 200px; } .pc-talk .who { left: 112px; }
}
@media (max-width: 900px) { .pc-row.sellrow { flex-wrap: wrap; } .pc-row.sellrow .qty { flex-basis: 100%; justify-content: flex-end; } }
@media (pointer: coarse) {
  .pc-btn, .pc-close, .pc-talk .ch button { min-height: 42px; }
  .pc-row .qty button { width: 40px; height: 40px; } .pc-row .qty button.all { min-width: 40px; }
  .pc-row.sellrow input.sel { width: 26px; height: 26px; }
}
@media (max-height: 480px) {
  .pc-veil { padding: 8px 12px; } .pc-panel { max-height: calc(100vh - 16px); }
  .pc-veil.open.shop ~ .pc-hotbar { display: none; }   /* 只有商店畫面收起（背包、裝備要能拖到快捷欄） */
  .pc-talk { bottom: 6px; } .pc-talk .por img { height: 210px; } .pc-talk .body { max-height: calc(100vh - 44px); overflow: auto; }
}
/* 頭目的血條 */
.pc-bossbar { position: fixed; bottom: 84px; left: 50%; transform: translateX(-50%); z-index: 21; width: min(520px, calc(100vw - 32px)); pointer-events: none; opacity: 0; transition: opacity .3s;
  background: rgba(46,31,42,.88); border: 2px solid #c8a060; border-radius: 12px; padding: 6px 14px 8px; color: #fff3dc; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
.pc-bossbar.on { opacity: 1; }
.pc-bossbar .bn { font-weight: 800; font-size: 16px; letter-spacing: .1em; }
.pc-bossbar .bn small { font-weight: 600; font-size: 12px; margin-left: 8px; color: #e8d8c0; letter-spacing: 0; }
.pc-bossbar .bn small.warn { color: #ff9a8a; }
.pc-bossbar .rk { display: inline-block; background: #c8453a; color: #fff; border: 1.5px solid #fff3dc; border-radius: 6px; padding: 0 6px; margin-right: 8px; font: 800 13px var(--game-font); }
.pc-bossbar .hb { height: 12px; border: 2px solid #fff3dc; border-radius: 7px; background: #3a1a1a; overflow: hidden; margin-top: 4px; }
.pc-bossbar .hb i { display: block; height: 100%; background: linear-gradient(#ff8a6a, #c8302a); transition: width .2s; }
.pc-bossbar .hn { font-size: 11px; margin-top: 2px; color: #e8d8c0; }
/* 帳簿整理 */
.pc-ledger { display: grid; grid-template-columns: minmax(0, 1fr) 250px; gap: 18px; align-items: start; }
/* 題目區自己捲動，計算機一直留在右邊看得到的地方 */
.pc-ledger .paper { max-height: calc(100vh - 250px); overflow-y: auto; overscroll-behavior: contain; }
.pc-ledger .calc { position:sticky;top:0;box-shadow:3px 5px 0 #58443255,inset 0 1px 0 #fff2d0;border-color:#8e694d }
@media (max-width: 760px) { .pc-ledger { grid-template-columns: minmax(0, 1fr); } .pc-ledger .paper { max-height: 42vh; } .pc-ledger .calc { position: sticky; bottom: 0; top: auto; padding: 8px; } .pc-ledger .keys { gap: 5px; margin-top: 6px; } .pc-ledger .keys button { padding: 4px 0; font-size: 16px; } .pc-ledger .chint { display: none; } }
@media (max-height: 700px) { .pc-ledger .calc { padding: 8px; } .pc-ledger .keys { gap: 5px; margin-top: 6px; } .pc-ledger .keys button { padding: 4px 0; font-size: 16px; } .pc-ledger .disp { font-size: 21px; } .pc-ledger .chint { display: none; } }
.pc-ledger .modes { display: inline-flex; gap: 4px; margin-right: 6px; }
.pc-ledger .modes button { padding: 3px 10px; }
.pc-ledger .hand-only { display: inline-flex; gap: 8px; align-items: center; }
.pc-ledger.mode-keys .hand-only, .pc-ledger.mode-keys canvas.hand, .pc-ledger.mode-keys .read { display: none; }
.pc-ledger.mode-hand input.kin { display: none; }
.pc-ledger input.kin { width: 270px; max-width: 60vw; height: 60px; box-sizing: border-box; padding: 0 14px; font: 700 30px var(--game-font); letter-spacing: .25em; color: #2a1a30; background: rgba(255,255,255,.8); border: 2px solid #b99a6a; border-radius: 8px; outline: none; }
.pc-ledger input.kin:focus { border-color: var(--edge); background: #fff; box-shadow: 0 0 0 3px #f2d27a; }
.pc-ledger input.kin::placeholder { font: 14px var(--game-font); letter-spacing: 0; color: #b0987a; }
.pc-ledger .line.ok input.kin { border-color: #6fa83a; background: #f2fae6; }
.pc-ledger .line.bad input.kin { border-color: #c8453a; }
.pc-ledger .paper { background: repeating-linear-gradient(0deg, #fffdf4 0 31px, #d8e4f0 31px 32px), #fffdf4; border: 2px solid #c9ad7e; border-radius: 6px; padding: 14px 16px 12px 46px; position: relative;
  box-shadow: 3px 5px 0 rgba(90,58,42,.25); }
.pc-ledger .paper::before { content:'';position:absolute;left:19px;top:0;bottom:0;width:15px;border-right:1px solid #bd7a75;background:radial-gradient(circle at 4px 8px,#a48366 1.5px,#0000 3px) repeat-y 0 0/12px 32px;pointer-events:none }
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
.pc-ledger .mark { font: 900 26px var(--game-font); width: 28px; text-align: center; }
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
.pc-ledger .disp { background: linear-gradient(#cfeff2, #9fd6dc); border: 2px solid var(--ink); border-radius: 8px; padding: 6px 10px; text-align: right; font: 700 26px/1.2 var(--game-font); color: #1e3a40; min-height: 32px; overflow: hidden; box-shadow: inset 0 2px 4px rgba(0,0,0,.2); }
.pc-ledger .keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-top: 10px; }
.pc-ledger .keys button { cursor: pointer; border: 2px solid var(--ink); border-radius: 9px; background: #fbf4e2; font: 700 19px var(--game-font); padding: 8px 0; box-shadow: 0 3px 0 var(--ink); }
.pc-ledger .keys button:active, .pc-ledger .keys button.hit { transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
.pc-ledger .keys button.op { background: #e0b24a; } .pc-ledger .keys button.fn { background: #e8b8b0; } .pc-ledger .keys button.eq { background: #9fd07a; grid-row: span 2; }
.pc-ledger .keys button.zero { grid-column: span 2; }
.pc-ledger .chint { color: #e8dcf2; font-size: 11px; margin-top: 8px; text-align: center; }
/* 睡覺：畫面暗下來 */
.pc-sleep { position: fixed; inset: 0; z-index: 90; background: #1a1428; opacity: 0; transition: opacity .9s; display: grid; place-items: center; pointer-events: none; }
.pc-sleep.on { opacity: 1; pointer-events: auto; }
.pc-sleep div { color: #e8dcf2; font: 700 28px var(--game-font); letter-spacing: .3em; }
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
.pc-cook .bin { font: 700 16px var(--game-font); color: #5a3a2a; background: #f3e2bc; border: 2px solid #a8804a; border-radius: 10px; padding: 10px 6px; cursor: pointer; box-shadow: 2px 3px 0 rgba(90,58,42,.25); }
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
.pc-cook .plate .dish {background:radial-gradient(ellipse,#fffcf1 61%,#ced9bb 63%,#f8e6c7 70%);box-shadow:1px 4px 0 #4b29254d}
.pc-cook .plate .t {background:linear-gradient(140deg,#f3c271,#c98239);box-shadow:inset 0 0 0 3px #f8d8937d,1px 3px 0 #5a392c48}
.pc-cook .plate .e i {background:radial-gradient(circle at 35% 25%,#ffeab0,#f8ae30 52%,#c87628)}
.pc-towel .memo {background:repeating-linear-gradient(#fff1d9 0 23px,#cdae853d 23px 24px);box-shadow:2px 4px 0 #52352430}
.pc-craft canvas {border:2px solid #8a635e;box-shadow:3px 5px 0 #4d352740}
.pc-veil:has(.pc-cols.gear) .pc-panel {width:min(980px,97vw)}
.pc-cook .plate .t { position: absolute; left: 14px; top: 14px; width: 34px; height: 32px; border-radius: 10px 10px 4px 4px; background: #d08a3e; border: 2px solid #7a4a22; }
.pc-cook .plate .t.ok { background: #9a5a26; }
.pc-cook .plate .e { position: absolute; left: 46px; top: 16px; width: 38px; height: 30px; border-radius: 48% 52% 44% 56%; background: #fbfaf4; border: 1px solid #c8b890; }
.pc-cook .plate .e.ok { background: #f0d8a8; }
.pc-cook .plate .e i { position: absolute; left: 12px; top: 8px; width: 13px; height: 13px; border-radius: 50%; background: #f2a82a; }
.pc-cook .msg { grid-column: 1 / -1; text-align: center; font-weight: 700; color: #5a3a2a; min-height: 1.4em; }
.pc-shopjob { display:grid; gap:10px; width:min(100%, 34rem); margin:auto; color:#5a3a2a; }
.pc-shopjob p { margin:0; overflow-wrap:anywhere; }
.pc-shopjob button { min-height:42px; touch-action:manipulation; white-space:normal; }
.pc-shopjob button[data-job="hold"], .pc-jobpad { touch-action:none; user-select:none; }
.pc-shopjob button[aria-pressed="true"] { outline:2px solid #855b38; }
.pc-shopjob progress { width:100%; accent-color:#95683f; }
.pc-jobpad { display:block; width:min(100%, 320px); margin:auto; background:#eedbbd; border:1px solid #aa855e; border-radius:6px; }
.pc-joborder { min-height:1.5em; text-align:center; font-size:1.25rem; }
.pc-jobactions { display:flex; flex-wrap:wrap; gap:6px; justify-content:center; }
.pc-jobheat { height:36px; position:relative; border-radius:4px; background:linear-gradient(90deg,#652820,#ed542f,#fec65b); }
.pc-jobheat span { position:absolute; inset:5px auto 5px 4px; width:20px; border:1px solid #4f3529; }
.pc-jobheat i { position:absolute; top:2px; bottom:2px; border:2px solid #fff3cb; }
.pc-jobheat b { position:absolute; top:0; height:100%; border-left:3px solid #372820; }
.pc-jobgrid { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); width:min(100%, 300px); margin:auto; position:relative; background:#ead7b6; }
.pc-jobgrid :is(button,span) { display:grid; place-items:center; aspect-ratio:1; min-height:0; padding:0; border:1px solid #ae8962; position:relative; }
.pc-jobgrid svg { position:absolute; width:100%; height:100%; z-index:1; pointer-events:none; }
.pc-jobgrid polyline { fill:none; stroke:#e1a01c; stroke-width:.1; }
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
const bagRoom = (bag, proto, limit) => limit === Infinity ? Infinity : bag.reduce((total, e) =>
  total + (sameKind(e, proto) ? Math.max(0, 99 - e.n) : 0), Math.max(0, limit - bag.length) * 99);
function bagPut(bag, proto, n = 1, limit = SLOTS) {
  const { n: _n, ...p } = proto; void _n;
  if (!Number.isSafeInteger(n) || n < 1 || n > bagRoom(bag, p, limit)) return false;
  for (const e of bag) {
    if (!sameKind(e, p) || e.n >= 99) continue;
    const moved = Math.min(n, 99 - e.n);
    e.n += moved; n -= moved;
    if (!n) return true;
  }
  while (n > 0) {
    const moved = Math.min(n, 99);
    bag.push({ ...p, n: moved });
    n -= moved;
  }
  return true;
}
export const ELEMENTS = {
  木: { color: '#528040', rune: '❧' }, 水: { color: '#327daf', rune: '◈' },
  雷: { color: '#8554bd', rune: 'ϟ' }, 火: { color: '#bc4931', rune: '✦' },
  風: { color: '#338273', rune: '❋' }, 土: { color: '#976a40', rune: '◆' },
  金: { color: '#89732b', rune: '✧' },
};
const MAGIC = {
  chain: { radius: 4.5, decay: 0.62, jumps: {
    lightning: 2, sparkThread: 1, staticRing: 1, arcLance: 3,
    stormSeal: 2, stormField: 2, thunderRail: 4,
  } },
  counters: { 金: '木', 木: '土', 土: '水', 水: '火', 火: '金' },
  strong: 1.5, weak: 0.75, neutral: 1, namedWeakness: 1.5,
  defaultTalents: ['水', '風'], focusMax: 100, focusRegen: 8, regenDelay: 2,
  // 熟練階段（初階魔法測試數值，docs/魔法戰鬥與物品系統.txt 第 08 節）：charge＝詠唱秒數（不含 0.2 秒長按判定），
  // cycle＝完整技能週期；施放後冷卻＝max(minCooldown, cycle − 有效詠唱)。xp 門檻沿用 0／10／30／60／100
  levels: [{ xp: 0, name: '初學', charge: 1.5, cycle: 2.0 }, { xp: 10, name: '入門', charge: 1.2, cycle: 1.8 },
    { xp: 30, name: '熟練', charge: 0.8, cycle: 1.6 }, { xp: 60, name: '高熟練', charge: 0.4, cycle: 1.4 }, { xp: 100, name: '精通', charge: 0, cycle: 1.2 }],
  minCooldown: 0.3, holdThreshold: 0.2,                         // 最低施放後冷卻；左鍵長短按門檻（秒）
  castXP: 2, talentMul: 1.5,
  // 擅長屬性（第 09 節）：研究素材／費用倍率、學會時的初始熟練度（佔精通門檻的比例）、施法經驗、魔力消耗、魔法傷害
  talent: { yes: { mat: 1, fee: 1, initXP: 0.1, xp: 1.5, cost: 0.85, dmg: 1.1 }, no: { mat: 2, fee: 1.5, initXP: 0, xp: 1, cost: 1, dmg: 1 } },
  fireResist: { shellShield: 0.15, kingPlate: 0.25 }, fxTime: 0.45,
  // 詠唱中移動速度倍率；施放後保持選取（可連續施放）
  chargeMoveMul: 0.7, keepArmed: true,
};
// 異常狀態（第 11、12 節）：初階效果，資料集中於此
const STATUS = {
  bind:  { normal: 2, boss: 0.7, control: true },                                   // 木：束縛（禁止移動，可原地攻擊）
  wet:   { normal: { secs: 3, slow: 0.15 }, boss: { secs: 2, slow: 0.05 } },        // 水：濕潤（移動速度降低）
  burn:  { secs: 3, every: 1, pct: 0.05 },                                           // 火：燃燒（每秒本次直接傷害 5%，共 15%）
  knock: { heroWidths: 1.05, secs: 0.42, control: true },                             // 風：擊退（頭目不位移）
  break: { normal: { secs: 3, pct: 0.10 }, boss: { secs: 3, pct: 0.05 } },          // 土：破甲（降低防禦數值）
  para:  { normal: 0.5, boss: 0, control: true },                                    // 電：麻痺（頭目免疫初階麻痺）
  pierce: 0.10,                                                                      // 金：穿透（本次忽略 10% 有效防禦）
  protect: { normal: 1, boss: 4 },                                                   // 控制結束後的保護期（秒）
  defFactor: 0.5,                                                                    // 魔物防禦換算：傷害 − 有效防禦 × 0.5
  label: { bind: '束縛', wet: '濕潤', burn: '燃燒', break: '破甲', para: '麻痺', knock: '擊退' },
};
// 魔物防禦（暫定，破甲與穿透需要有防禦數值才有意義；換算傷害 − 防禦 × STATUS.defFactor，數值小以免改變原本的戰鬥節奏）
const MONSTER_DEF = { blue: 1, teal: 1, metal: 3, spirit: 0, baby: 2, bear: 4, king: 8, spider: 5 };
for (const [k, D] of [...Object.entries(FOES), ...Object.entries(BOSS_DEF)]) D.def ??= MONSTER_DEF[k] ?? 0;
const WEAPON_ATTACK = { staffReach: 2.6 };                     // 法杖近身敲擊的距離
export const SPELLS = {
  vine: { name: '藤蔓纏繞', element: '木', kind: 'area', damage: 22, radius: 2.4, range: 10, cost: 16, cd: 4, travel: { delay: 0.35 },
    research: { material: 'moonHerb', amount: 1, trials: 2, note: '藤蔓會沿著水氣聚攏，能纏住一般魔物並短暫阻止牠移動。' }, effect: 'bind' },
  waterBolt: { name: '水彈', element: '水', kind: 'area', damage: 24, radius: 1.8, range: 12, cost: 14, cd: 3, travel: { speed: 22 },
    research: { material: 'slimeGel', amount: 1, trials: 2, note: '凝膠的水分能聚成穩定水滴，集中後可投射。' }, effect: 'wet' },
  lightning: { name: '雷電球', element: '雷', kind: 'area', damage: 45, radius: 2.1, range: 13, cost: 28, cd: 6, travel: { delay: 0.3 }, effect: 'para',
    research: { material: 'thunderCore', amount: 1, trials: 1, note: '晶核的電弧會向外跳躍，落點附近皆可能被擊中。' } },
  fireball: { name: '火球', element: '火', kind: 'area', damage: 32, radius: 2.8, range: 11, cost: 22, cd: 4.5, travel: { speed: 18 },
    research: { material: 'stinkBall', amount: 1, trials: 2, note: '乾燥顆粒受熱時會迸散，火球能在落點擴開。' }, effect: 'burn' },
  windBlade: { name: '風刃', element: '風', kind: 'area', damage: 26, radius: 1.7, range: 14, cost: 16, cd: 3.5, travel: { speed: 26 },
    research: { material: 'windFeather', amount: 1, trials: 2, note: '羽片切開氣流的痕跡能用來找出風刃的方向。' }, effect: 'knock' },
  earthSpike: { name: '土錐', element: '土', kind: 'area', damage: 31, radius: 2.6, range: 9, cost: 20, cd: 4, travel: { delay: 0.4 },
    research: { material: 'richSoil', amount: 1, trials: 2, note: '濕土壓緊後能短暫維持錐形，可由地面施放。' }, effect: 'break' },
  metalBlade: { name: '金屬飛刃', element: '金', kind: 'area', damage: 35, radius: 1.6, range: 13, cost: 22, cd: 4, travel: { speed: 30 },
    research: { material: 'metalGel', amount: 1, trials: 2, note: '金屬微粒聚在一起後可維持薄刃，適合精準投射。' }, effect: 'pierce' },
  herbPull: { name: '微風採集', element: '風', kind: 'gather', radius: 1.8, range: 8, cost: 10, cd: 3, travel: { delay: 0.3 },
    research: { material: 'moonHerb', amount: 1, trials: 2, note: '微風能托起成熟的月露薄荷與落點附近的物品，有空位便可收進背包。' } },
};
for (const spell of Object.values(SPELLS)) Object.assign(spell, { tier: '初階', rank: 1 });
Object.assign(SPELLS, EXTRA_SPELLS);
export const renewableMaterials = () => ['moonHerb', ...new Set(
  [...Object.values(FOES), ...Object.values(BOSS_DEF)].flatMap((foe) => foe.drops.filter(([, chance]) => chance > 0).map(([id]) => id)),
)].filter((id) => Object.hasOwn(MATERIALS, id) && ITEMS[id]?.type === 'material');
const combinationLogKeys = new Map(RECIPES9.map((r) => [pairKey(r.a, r.b, r.ordered), r.id]));
for (const id of Object.keys(SPELLS)) combinationLogKeys.set(pairKey('s:' + id, 's:' + id), id);
const spellOf = (id) => Object.hasOwn(SPELLS, id) ? SPELLS[id] : null;
const elementMul = (atk, def) => {
  const parts = Array.isArray(atk) ? atk : [atk];
  return parts.reduce((sum, e) => sum + (MAGIC.counters[e] && MAGIC.counters[e] === def ? MAGIC.strong
    : MAGIC.counters[def] && MAGIC.counters[def] === e ? MAGIC.weak : MAGIC.neutral), 0) / (parts.length || 1) || MAGIC.neutral;
};
// 魔法羅盤：三組配置 × 7 格（只存技能 id 引用，可空白、可重複）；selected＝目前選擇的魔法
const WHEEL_PAGES = 3, WHEEL_SLOTS = 7;
const freshWheel = () => ({ pages: Array.from({ length: WHEEL_PAGES }, () => Array(WHEEL_SLOTS).fill(null)), page: 0 });
const freshMagic = () => ({ talents: [...MAGIC.defaultTalents], talentsChosen: false, records: {}, combinations: [], failedCombinations: {}, selected: null, wheel: freshWheel() });
const cleanMagic = (magic) => {
  const m = freshMagic();
  const talents = Array.isArray(magic?.talents) && [...new Set(magic.talents.filter((e) => Object.hasOwn(ELEMENTS, e)))];
  if (talents && talents.length === MAGIC.defaultTalents.length) {
    m.talents = talents;
    m.talentsChosen = magic.talentsChosen === true;
  }
  for (const [id, spell] of Object.entries(SPELLS)) {
    const r = magic?.records?.[id];
    if (r && typeof r === 'object') m.records[id] = {
      trials: Number.isFinite(r.trials) ? Math.max(0, Math.min(spell.research.trials ?? 0, Math.floor(r.trials))) : 0,
      xp: Number.isFinite(r.xp) ? Math.max(0, Math.min(MAGIC.levels.at(-1).xp, Math.floor(r.xp))) : 0,
      mastered: r.mastered === true,
    };
  }
  if (Array.isArray(magic?.combinations)) m.combinations = [...new Set(magic.combinations.filter((key) => m.records[combinationLogKeys.get(key)]?.mastered === true))];
  for (const [key, clue] of Object.entries(magic?.failedCombinations || {})) {
    const cards = key.split(/[+>]/);
    if (cards.length === 2 && cards.every((card) => cardElement(card, SPELLS)) &&
        !findRecipe(...cards) && !combinationLogKeys.has(key) &&
        key === pairKey(...cards, !!findRecipe(cards[1], cards[0])?.ordered) &&
        typeof clue === 'string' && clue.trim()) m.failedCombinations[key] = clue;
  }
  const known = (id) => typeof id === 'string' && !!m.records[id]?.mastered;
  m.selected = known(magic?.selected) ? magic.selected : null;
  const w = magic?.wheel;
  if (w && Array.isArray(w.pages)) m.wheel.pages = m.wheel.pages.map((row, p) => row.map((_, i) => (known(w.pages[p]?.[i]) ? w.pages[p][i] : null)));
  if (Number.isInteger(w?.page) && w.page >= 0 && w.page < WHEEL_PAGES) m.wheel.page = w.page;
  return m;
};
const learned = (magic, id) => !!spellOf(id) && magic.records[id]?.mastered === true;
const KEYS = { abilities: 'KeyF', bag: 'KeyB', gear: 'KeyC', research: 'KeyK', log: 'KeyQ', journal: 'KeyJ' };
const KEY_LABELS = { abilities: '能力點數', bag: '背包', gear: '裝備', research: '魔法研究', log: '任務', journal: '圖鑑' };
const keyAllowed = (code) => typeof code === 'string' && /^Key[A-Z]$/.test(code) && !['KeyW','KeyA','KeyS','KeyD','KeyE','KeyR'].includes(code);
const cleanKeys = (keys) => {
  const out = Object.fromEntries(Object.entries(KEYS).map(([k,d]) => [k, keyAllowed(keys?.[k]) ? keys[k] : d]));
  if (!keyAllowed(keys?.abilities)) {
    const occupied = new Set(Object.keys(out).filter((k) => k !== 'abilities').map((k) => out[k]));
    out.abilities = ['KeyF','KeyG','KeyH','KeyV','KeyZ','KeyX','KeyT'].find((key) => !occupied.has(key));
  }
  return new Set(Object.values(out)).size === Object.keys(KEYS).length ? out : { ...KEYS };
};
function recordPossessions(st) {
  for (const e of [...st.bag, ...(st.mailbox || []), ...Object.values(st.gear)]) {
    const id = typeof e === 'string' ? e : e?.id;
    if (id && Object.hasOwn(ITEMS, id)) st.journal.item[id] = true;
  }
  if (st.dimensionBox) st.journal.item.dimensionBox = true;
}
const ABILITIES = {
  STR: ['力量', '近戰物理攻擊'], DEX: ['敏捷', '遠程物理攻擊、暴擊率'],
  INT: ['智力', '魔法攻擊'], VIT: ['體質', '最大生命、物理防禦'],
  SPI: ['精神', '最大專注、魔法防禦'], END: ['耐力', '衝刺時間、體力恢復'],
};
const levelXP = (level) => 50 * level * (level - 1);
const levelOf = (xp) => Math.min(100, Math.floor((1 + Math.sqrt(1 + xp * .08)) / 2));
const earnedPoints = (xp) => (levelOf(xp) - 1) * 5;
const freePoints = (p) => earnedPoints(p.xp) - Object.values(p.alloc).reduce((a, b) => a + b, 0);
function cleanProgress(value) {
  const xp = Number.isSafeInteger(value?.xp) ? Math.max(0, Math.min(levelXP(100), value.xp)) : 0;
  let left = earnedPoints(xp);
  const alloc = Object.fromEntries(Object.keys(ABILITIES).map((key) => {
    const input = value?.alloc?.[key];
    const points = Number.isSafeInteger(input) ? Math.max(0, Math.min(left, input)) : 0;
    left -= points;
    return [key, points];
  }));
  return { xp, alloc };
}
const SAVE_VERSION = 13;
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
  { to: 5, note: '更新第 4 階段：四間店鋪的店員資料（好感度等），廣場攤販移進房屋；已買的物品、金錢完全不動', run: (st) => { st.npc = { ...fresh().npc, ...(st.npc || {}) }; } },
  { to: 6, note: '更新第 6 階段：魔法天賦、研究紀錄與熟練度', run: (st) => { st.magic ??= freshMagic(); } },
  { to: 7, note: '魔法戰鬥與物品系統：快捷欄只放魔法與可直接使用的道具（魔石、裝備、素材解除快捷配置，背包物品不動）、魔法羅盤、地面物品',
    run: (st) => { st.ground ??= []; st.magic = { ...freshMagic(), ...(st.magic || {}) }; } },
  { to: 8, note: '背包擴容、月露薄荷、圖鑑與按鍵設定', run: (st) => {
    st.settings.keys = cleanKeys(st.settings.keys);
    for (const d of [...Object.values(st.quests).map((q) => q.def), ...(st.board?.list || [])]) {
      if (d.tpl === 'boss_bear') d.reward.money = BEAR_REWARD;
      for (const k of ['title', 'desc']) if (d[k]) d[k] = d[k].replace(/月光草(?!原)/g, '月露薄荷');
    }
    for (const [id, tpl] of Object.entries({ bear: 'boss_bear', king: 'boss_king', spider: 'boss_spider', baby: 'beetles', teal: 'teal', spirit: 'spirit', metal: 'metal' }))
      if (st.done[tpl]) st.journal.monster[id] = true;
    for (const q of Object.values(st.quests)) if (q.s === 'done') {
      st.claimed[q.def.tpl] = Math.max(st.claimed[q.def.tpl] || 0, q.def.day);
    }
    if (st.board) st.board.list = st.board.list.filter((q) => st.claimed[q.tpl] !== st.board.day && !(q.once && st.done[q.tpl]));
  } },
  { to: 9, note: '自由組合研究，舊實驗次數保留為首次發現的素材折抵', run: (st) => {
    st.magic = { ...freshMagic(), ...st.magic, combinations: [] };
  } },
  { to: 10, note: '角色等級與能力點數', run: (st) => { st.progress = cleanProgress(st.progress); } },
  // 主線劇情：更新前的存檔標記為 legacy，已達成的教學依既有紀錄跳過；金錢、裝備、魔法、姓名、天生屬性都不動
  { to: 11, note: '主線劇情系統（第一章）', run: (st) => { st.story = freshStory(true); } },
  { to: 12, note: '統一居民好感度與送禮紀錄', run: (st) => { st.residents = cleanResidents(null,st); } },
  { to: 13, note: '加入店家委託進度', run: (st) => { st.shopJobs ??= {}; } },
];
// 1～9 快捷欄可放的東西（第 04 節）：已學會的魔法、食品、藥水類；魔石、裝備、素材不可放
const HOT_TYPES = ['food', 'potion'];
const hotAllowed = (magic, id) => learned(magic, id) || (Object.hasOwn(ITEMS, id) && HOT_TYPES.includes(ITEMS[id].type));
// 地面物品（第 14 節）：存在時間以現實時間計（毫秒時間戳），來源 foe／boss／drop
const GROUND = { life: { foe: 180, boss: 600, drop: 180 }, blink: 10, pickWidths: 1.5, heroWidth: 2.4, scatter: 1.4, highValue: 10000 };
const cleanGround = (list) => (Array.isArray(list) ? list : []).filter((g) => g && Object.hasOwn(ITEMS, g.id) && Number.isSafeInteger(g.n) && g.n > 0
  && Number.isFinite(g.x) && Number.isFinite(g.z) && Number.isFinite(g.expires) && g.expires > Date.now() && typeof g.map === 'string' && typeof g.uid === 'string');
const npcFresh = () => ({ affinity: 0, met: false, chatDay: 0, buyDay: 0 });
const fresh = () => ({ saveVersion: SAVE_VERSION, residents:cleanResidents(null), side:{}, shopJobs:{}, progress: cleanProgress(null), magic: freshMagic(), lastTown: '風鈴鎮', revive: null, money: 30000, hp: 80, bag: [{ id: 'bread', n: 2 }, { id: 'apple', n: 3 }], mailbox: [], gear: Object.fromEntries(GEAR_KEYS.map((k) => [k, null])), kills: 0, dimensionBox: false, claimed: {}, journal: { monster: {}, item: {} },
  guild: { reg: false, name: '', pts: 0 }, quests: {}, done: {}, board: null, lodging: null, rosanna: { trust: 0, talkDay: 0, chatDay: 0, seen: [] }, npc: Object.fromEntries(Object.keys(SHOP_NPC).map((k) => [k, npcFresh()])), settings: { docMode: 'hand', stepVol: 0.5, magicVol: 0.6, keys: { ...KEYS } }, clock: { day: 1, min: 8 * 60 + 30 }, hot: ['bread', 'apple', null, null, null, null, null, null, null], ground: [] });
export function parseSave(raw, backup = () => {}) {
    const s = JSON.parse(raw), v0 = s?.saveVersion ?? 1;
    if (!Array.isArray(s?.bag) || !Number.isInteger(v0) || v0 < 1 || v0 > SAVE_VERSION ||
        (s.money !== undefined && (!Number.isFinite(s.money) || s.money < 0)) ||
        (s.hp !== undefined && (!Number.isFinite(s.hp) || s.hp < 0)) ||
        (s.guild?.pts !== undefined && (!Number.isFinite(s.guild.pts) || s.guild.pts < 0)) ||
        (s.revive != null && (!Object.hasOwn(TOWNS, s.revive.town) || !Array.isArray(s.revive.lostMats))) ||
        (s.clock && ((s.clock.day != null && (!Number.isSafeInteger(s.clock.day) || s.clock.day < 1)) ||
          (s.clock.min != null && (!Number.isFinite(s.clock.min) || s.clock.min < 0 || s.clock.min >= 1440))))) {
      throw new Error('存檔資料或版本無法辨識');
    }
    if (v0 < SAVE_VERSION) backup(v0, raw);
    const st = { ...fresh(), ...s, bag: s.bag.filter((e) => e && Object.hasOwn(ITEMS, e.id) && Number.isSafeInteger(e.n) && e.n > 0), gear: { ...fresh().gear, ...(s.gear || {}) }, guild: { ...fresh().guild, ...(s.guild || {}) }, quests: s.quests || {} };
    // 舊版任務（沒有每日內容）：清掉，改用每天更新的公佈欄
    for (const [k, q] of Object.entries(st.quests)) if (!q || !q.def) delete st.quests[k];
    st.progress = cleanProgress(st.progress);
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
    // 廣場攤位移除後，調查委託的第二個地點改成噴水池的水晶（說明文字跟著改，進度不變）
    for (const d of [...Object.values(st.quests).map((q) => q.def), ...((st.board && st.board.list) || [])]) if (d && d.desc) d.desc = d.desc.replace('魔法陣、攤位、路燈', '魔法陣、噴水池的水晶、路燈');
    // 版本遷移
    if (v0 < SAVE_VERSION) {
      st.saveVersion = v0;
      for (const m of MIGRATIONS) {
        if (m.to <= v0) continue;
        if (st.saveVersion !== v0) backup(st.saveVersion, JSON.stringify(st));
        m.run(st);
        st.saveVersion = m.to;
      }
    }
    st.dimensionBox = st.dimensionBox === true;
    st.residents = cleanResidents(st.residents);
    for (const [id, quest] of Object.entries(st.quests)) {
      if (quest.s === 'active' && DORMANT_REQUESTS.has(quest.def?.tpl)) quest.s = 'paused';
    }
    if (st.board) st.board.list = st.board.list.filter(q => !DORMANT_REQUESTS.has(q.tpl));
    st.side = Object.fromEntries(Object.entries(st.side || {}).filter(([id,value])=>(Object.hasOwn(SIDE_QUESTS,id)||Object.hasOwn(EXPLORATIONS,id)||id.startsWith('affinity_')&&Object.hasOwn(AFFINITY_SCENES,id.slice(9)))&&['battle','escort','active','ready','done'].includes(value)));
    st.story = cleanStory(v0 < 11 ? st.story : s.story, true);   // 沒有劇情資料的存檔一律視為既有玩家（legacy）
    st.saveVersion = SAVE_VERSION;
    st.settings.keys = cleanKeys(st.settings.keys);
    st.journal = { monster: { ...st.journal?.monster }, item: { ...st.journal?.item } };
    st.claimed = { ...st.claimed };
    st.magic = cleanMagic(st.magic);
    st.hot = Array.from({ length: 9 }, (_, i) => {
      const id = s.hot?.[i];
      return hotAllowed(st.magic, id) ? id : s.hot ? null : fresh().hot[i];   // 魔石、裝備、素材：只解除快捷配置，背包裡的物品不動
    });
    st.ground = cleanGround(s.ground).map(g => g.map === 'outdoor' && g.x < -96 ? {...g,x:-74,z:-21} : g);                              // 地面物品：過期的不再讀入（到期時間是原始時間，不會延長）
    st.npc = Object.fromEntries(Object.keys(SHOP_NPC).map((k) => [k, { ...npcFresh(), ...((st.npc || {})[k] || {}) }]));   // 店員資料：缺的欄位補預設
    // 裝備格整理：只留九個位置，每格是 {id, q} 或 null；不存在的物品或放錯位置的東西退回背包（放不下就進暫存區），不會消失
    st.mailbox = Array.isArray(st.mailbox) ? st.mailbox.filter((e) => ITEMS[e.id]) : [];
    const gearIn = st.gear || {}; st.gear = {};
    for (const [k, , kind] of GEAR) {
      let v = gearIn[k]; v = typeof v === 'string' ? { id: v } : v && v.id ? v : null;
      if (v && !ITEMS[v.id]) v = null;
      if (v && ITEMS[v.id].slot !== kind) { const p = newEntry(v.id, v.q ? { q: v.q } : {}); if (!bagPut(st.bag, p, 1, st.dimensionBox ? Infinity : SLOTS)) st.mailbox.push({ ...p, n: 1 }); v = null; }
      st.gear[k] = v;
    }
    recordPossessions(st);
    return st;
}
function load() {
  const backup = (version, raw) => {
    try { localStorage.setItem(`${SAVE}-backup-${version === 'invalid' ? version : 'v' + version}`, raw); } catch { /* 儲存空間不足 */ }
  };
  let raw;
  try {
    raw = localStorage.getItem(SAVE);
    if (raw !== null) {
      const st = parseSave(raw, backup);
      if ((JSON.parse(raw).saveVersion ?? 1) < SAVE_VERSION) save(st);
      return st;
    }
  } catch {
    if (raw !== undefined && raw !== null) backup('invalid', raw);
  }
  try {                                                         // 舊版存檔：金幣數 → 以「銀幣」換算（舊價格大約是現在的百分之一）
    const s = JSON.parse(localStorage.getItem(SAVE_V1));
    if (s && Array.isArray(s.bag)) {
      const st = parseSave(JSON.stringify({ ...s, money: (s.gold || 0) * 100 }), backup);
      if (s.equip && ITEMS[s.equip]) { const i = st.bag.findIndex((e) => e.id === s.equip); if (i >= 0) { if (--st.bag[i].n <= 0) st.bag.splice(i, 1); st.gear[ITEMS[s.equip].slot === 'offhand' ? 'offhand' : 'weapon'] = { id: s.equip }; } }
      delete st.gold; delete st.equip; save(st); return st;
    }
  } catch (e) { /* 沒有舊存檔 */ }
  // 測試專用：?nostory 用更新前的新角色（舊有的回歸測試從這個狀態開始），主線視為既有玩家
  if (/[?&]nostory\b/.test(location.search)) return { ...fresh(), story: freshStory(true) };
  return newGame();
}
// 全新角色（劇情系統.txt 第四節）：第 1 天 06:00、3 金幣、沒有武器與額外防具、尚未登記、沒有魔法；食物由瑪芮在開場送
function newGame() {
  const st = fresh();
  return { ...st, clock: { day: 1, min: 6 * 60 }, money: 30000, bag: [], hot: Array(9).fill(null), story: freshStory(false) };
}
function save(st) { try { localStorage.setItem(SAVE, JSON.stringify(st)); } catch (e) { /* 無痕模式等 */ } }
const escHTML = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- 主程式 ---------------------------------------------------------------------------------------------------------
// H：harness；world：{ go(to), show(h, on, delay), dust[], herbs[], inside }；inter：互動點 [{ kind, x, z, y, r, label, ... }]
// foes：[{ h, kind: 'slime' | 'spirit' }]；fx：paper-life bursts；swing：主角揮擊用的 Group；portraits：{ erin, hero }
export function initGame({ H, world, inter = [], foes: foeList = [], bosses: bossList = [], fx = null, swing = null, portraits = {} }) {
  if (H.flags.TEST) return null;
  const THREE = H.THREE;
  const st = load();
  recordPossessions(st);
  // 測試專用 ?nostory：舊有的回歸測試比主線早寫，第一章視為已完成，劇情不介入
  if (/[?&]nostory\b/.test(location.search)) { for (const e of CHAPTER1.events) st.story.done[e.id] ??= 0; st.story.chapters[CHAPTER1.id] ??= 0; }
  // 主線劇情（lib/story.js）：真正的引擎在介面都建好之後才建立（見「主線劇情」一節），這之前用空殼
  let story = { talk: () => null, signal() {}, tick() {}, status: () => null, main: () => null, isDone: () => true };
  let dying = false, safeUntil = 0, deathInfo = null;              // 死亡流程狀態（倒下中／復活保護到期時間／結算資料）
  let clock = 0;                                                   // 戰鬥時鐘（秒，真實時間）：攻擊間隔、異常狀態、加持
  const buffs = { haste: 0, hasteMul: 1, wind: false, guard: 0, guardDef: 0 };   // 魔石的暫時加持（到期時間用 clock）
  let aiming = null;                                               // 正在瞄準施放的魔石 { id }
  let preparing = null, focus = MAGIC.focusMax + st.progress.alloc.SPI * 2, focusRegenAt = 0;
  const spellCooldowns = {};
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.className = 'pc-ui'; document.body.appendChild(root);
  watchLanguage(root);
  const capture = new URLSearchParams(location.search).has('capture');
  const keyText = (action) => st.settings.keys[action].slice(3);
  root.innerHTML = `
    <div class="pc-hud"><div class="pc-chip" id="pc-clock"></div><div class="pc-chip" id="pc-moneychip"></div>
      <div class="pc-chip">HP <span class="pc-hp"><i id="pc-hpbar"></i></span><span id="pc-hpn" style="font-size:13px"></span></div>
      <div class="pc-chip pc-level-chip"><b id="pc-level"></b><span id="pc-exp" class="pc-exp" role="progressbar" aria-label="升級經驗" aria-valuemin="0"><i id="pc-exp-fill"></i></span><span id="pc-exp-text"></span></div><span id="pc-stat" style="display:contents"></span></div>
    <div class="pc-track" id="pc-track"></div>
    <button class="pc-gearbtn pc-chip" id="pc-gearbtn" title="設定（腳步聲音量等）">⚙</button>
    <div class="pc-keys pc-chip"><span class="pc-kbd">左鍵</span>攻擊 <span class="pc-kbd">Shift</span>奔跑 <span class="pc-kbd" data-key-label="bag">${keyText('bag')}</span>背包 <span class="pc-kbd" data-key-label="gear">${keyText('gear')}</span>裝備 <span class="pc-kbd" data-key-label="log">${keyText('log')}</span>任務 <span class="pc-kbd">E</span>互動／拾取 <span class="pc-kbd" data-key-label="journal">${keyText('journal')}</span>圖鑑</div>
    <button class="pc-btn pc-magic-toggle" id="pc-magic-toggle" title="魔法研究筆記（K）">✧ 魔法 <span id="pc-focus"></span></button>
    <div class="pc-journal-hud">
      <button class="pc-btn pc-journal-toggle" id="pc-journal-toggle" title="開啟圖鑑">圖鑑</button>
      <div class="pc-spellchip none" id="pc-spellchip"></div>
    </div>
    <div class="pc-magic-turn" id="pc-magic-turn" hidden></div>
    <div class="pc-charge" id="pc-charge" hidden><i></i></div>
    <div class="pc-stam" id="pc-stam" style="opacity:0"><i></i></div>
    <div id="pc-plates"></div>
    <div class="pc-prompt" id="pc-prompt" style="opacity:0"></div>
    <div class="pc-veil" id="pc-veil"><div class="pc-panel" id="pc-panel" role="dialog" aria-modal="true"></div></div>
    <div class="pc-talk" id="pc-talk"><div class="box"><div class="por" id="pc-por"></div><div class="who" id="pc-who"></div><div class="body"><div class="txt" id="pc-txt"></div><div class="ch" id="pc-ch"></div></div><div class="more" id="pc-more">▼ 空白鍵 / 點擊 繼續</div></div></div>
    <div class="pc-hotbar" id="pc-hotbar"></div>`;
  if (capture) { root.querySelector('.pc-keys').style.display = 'none'; root.querySelector('.pc-gearbtn').style.display = 'none'; }
  const $ = (id) => root.querySelector('#' + id);
  const veil = $('pc-veil'), panel = $('pc-panel'), prompt = $('pc-prompt');
  let binding = null;
  let mode = null, shopKey = null, bagTab = 'all', selected = -1, near = null;

  // ---- 數值、HUD ------------------------------------------------------------------------------------------------------
  // 能力值＝基礎能力＋九個裝備格的加成（依品質倍率）＋魔石加持；每次都從頭算，反覆穿脫不會累加
  const gid = (k) => (st.gear[k] ? st.gear[k].id : null);
  const itemStat = (id, q, p) => Math.round((ITEMS[id][p] || 0) * (QUALITY[q] ?? 1));
  const stats = () => {
    const s = { ...BASE };
    for (const k of GEAR_KEYS) { const g = st.gear[k]; if (g && ITEMS[g.id]) for (const p of STAT_KEYS) s[p] += itemStat(g.id, g.q, p); }
    const { STR, DEX, INT, VIT, SPI, END } = st.progress.alloc;
    s.atk += gid('weapon') && ITEMS[gid('weapon')].ranged ? DEX : STR;
    s.crit = Math.min(.35, DEX * .004);
    s.mag += INT;
    s.hp += VIT * 4;
    const guard = buffs.guard > clock ? buffs.guardDef : 0;
    s.magicDef = s.def + guard + Math.floor(SPI / 2);
    s.def += guard + Math.floor(VIT / 2);
    s.focus = MAGIC.focusMax + SPI * 2;
    s.endurance = END;
    s.fireResist = GEAR_KEYS.reduce((total, k) => total + (MAGIC.fireResist[gid(k)] || 0), 0);
    return s;
  };
  const maxHP = () => stats().hp;
  const maxFocus = () => MAGIC.focusMax + st.progress.alloc.SPI * 2;
  const addXP = (amount) => {
    const before = levelOf(st.progress.xp);
    st.progress.xp = Math.min(levelXP(100), st.progress.xp + amount);
    const level = levelOf(st.progress.xp);
    if (level > before) toast(`升到 Lv.${level}・獲得 ${(level - before) * 5} 點自由能力`);
  };
  const resetCost = () => levelOf(st.progress.xp) * 10000;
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
    warned.clear();
    refreshBoard();
    if (!quiet) toast(`第 ${st.clock.day} 天開始了！公會公佈欄的委託換新了`);
    save(st);
  };
  const addClockMinutes = (mins, quiet = false) => {
    st.clock.min += mins;
    while (st.clock.min >= 1440) {
      st.clock.min -= 1440;
      st.clock.day++;
      newDay(quiet);
    }
  };
  // 背景分頁或睡眠造成的長間隔，超過單幀上限的部分視為暫停。
  const advanceWorldTime = (elapsed) => addClockMinutes(Math.min(elapsed, TIME.maxFrameSeconds) * GAME_MIN_PER_SEC);
  const slimeQuest = () => guildActives().find((q) => q.def.tpl === 'slime');
  const tutorialPosting = (d) => d.tpl==='slime'&&!st.story.legacy&&!Object.hasOwn(st.story.done,'MS01_07')&&!st.done.slime;
  const guildSlotCount = () => guildActives().filter(q=>!tutorialPosting(q.def)).length;
  const refreshBoard = () => {
    const day = st.clock.day;
    if (st.board?.day !== day) {
      st.board = { day, list: postingsFor(day, st.done, rankOf(st.guild.pts), st.claimed, guildActives().map((q) => q.def.tpl)) };
      for (const [k, q] of Object.entries(st.quests)) if (q.s === 'done') delete st.quests[k];   // 清理舊版已領取的任務紀錄
    }
    if (!st.guild.reg || Object.hasOwn(st.story.chapters, 1) || st.done.slime || slimeQuest() ||
        st.board.list.some((q) => q.tpl === 'slime' && !st.quests[q.id])) return;
    // 主線需要時可略過每日抽選與冷卻，沿用同日原模板的要求與報酬。
    let id = `slime-${day}-story`;
    while (st.quests[id] || st.board.list.some((q) => q.id === id)) id += '-補';
    st.board.list.push({ tpl: 'slime', ...QUEST_TPL.slime(qrng(day * 104729 + 7)), day, id });
    save(st);
  };
  if (st.board?.day !== st.clock.day) { refreshBoard(); save(st); }
  const updateKeyHints = () => {
    for (const el of document.querySelectorAll('[data-key-label]')) el.textContent = keyText(el.dataset.keyLabel);
    $('pc-magic-toggle').title = `魔法研究筆記（${keyText('research')}）`;
    $('pc-journal-toggle').title = `開啟圖鑑（${keyText('journal')}）`;
  };
  const hud = () => {
    const s = stats(); st.hp = Math.min(st.hp, s.hp);
    $('pc-moneychip').innerHTML = moneyHTML(st.money);
    $('pc-hpbar').style.width = (st.hp / s.hp * 100) + '%'; $('pc-hpn').textContent = `${st.hp}/${s.hp}`;
    const level = levelOf(st.progress.xp), capped = level === 100;
    const total = capped ? 1 : levelXP(level + 1) - levelXP(level);
    const current = capped ? 1 : st.progress.xp - levelXP(level);
    $('pc-level').textContent = `Lv. ${level}`;
    $('pc-exp').setAttribute('aria-valuemax', total);
    $('pc-exp').setAttribute('aria-valuenow', current);
    $('pc-exp-fill').style.width = (current / total * 100) + '%';
    $('pc-exp-text').textContent = capped ? '已滿級' : `${current}/${total}`;
    renderHot(); renderStatus();
    const ms = st.story.track ? story.status() : null, cur = ms && !ms.done ? ms.current : null;
    $('pc-track').innerHTML = (cur ? `<div class="t story"><span class="pc-tag" style="background:#7a4a78">主線</span>${escHTML(t(cur.title))} · ${escHTML(t(cur.objective))}</div>` : '') + actives().map((q) => { const [a, b] = progress(q), r = a >= b, d = q.def; const step = d.goal.docs && !q.checkin && !r ? '　→ 先到櫃台報到' : ''; return `<div class="t ${r ? 'ready' : ''}"><span class="pc-tag" style="background:${QTYPE[d.type]}">${d.type}</span>${d.title}　${a}/${b}${r ? (d.inn ? '　✔ 回旅館櫃台報告' : '　✔ 回公會報告') : step}</div>`; }).join('');
    renderClock();
  };
  const commit = () => { recordPossessions(st); save(st); hud(); reRender(); };
  // ---- 快捷列 1~9 -----------------------------------------------------------------------------------------------------
  const renderHot = () => {
    $('pc-hotbar').innerHTML = st.hot.map((id, i) => {
      const spell = spellOf(id);
      if (spell) return `<div class="pc-hot ${preparing?.id === id ? 'armed' : ''}" data-hot="${i}" title="${spell.name}（按 ${i + 1} 選擇／收起，長按左鍵蓄力・右鍵或拖出去清除）"><span class="k">${i + 1}</span>${hotIcon(id)}</div>`;
      const it = id && ITEMS[id], n = id ? count(id) : 0, eq = !!id && GEAR_KEYS.some((k) => gid(k) === id);
      return `<div class="pc-hot ${!it ? 'empty' : !n && !eq ? 'out' : ''} ${eq ? 'eq' : ''}" data-hot="${i}" title="${it ? `${it.name}（按 ${i + 1} 使用・右鍵或拖出去清除）` : '可拖入食品、藥水或已學魔法'}"><span class="k">${i + 1}</span>${it ? iconSVG(it) : ''}${it && n ? `<span class="n">${n}</span>` : ''}${it && it.type === 'stone' && n ? `<span class="u">${stoneEntries(id)[0][0].uses ?? it.uses}次</span>` : ''}</div>`;
    }).join('');
  };
  const hotIcon = (id) => {
    const spell = spellOf(id);
    if (!spell) return iconSVG(ITEMS[id]);
    return spellIcon(id);                                         // 技能圖示（ui-art.js；未載入時用屬性符號）
  };
  const useHot = (i) => {
    if (dying || sleeping) return;                                 // 倒下或休息中不能使用道具
    const id = st.hot[i]; if (!id) return;
    if (preparing?.charging) stopCharge();                         // 蓄力中按其他快捷鍵：先取消這次蓄力（不消耗）
    if (spellOf(id)) { if (!mode) prepareSpell(id); return; }
    if (!hotAllowed(st.magic, id)) return;                        // 魔石、裝備、素材不能從快捷欄使用
    if (mode && mode !== 'bag' && mode !== 'gear') return;
    const it = ITEMS[id], el = $('pc-hotbar').children[i]; if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    const bi = st.bag.findIndex((e) => e.id === id);
    if (it.type === 'food') { if (bi < 0) return toast(`${it.name}已經吃完了`); eat(bi); return; }
  };
  const hotAssign = (id, slot) => {
    const spell = spellOf(id), it = spell || ITEMS[id];
    if (!it || (spell && !learned(st.magic, id))) return false;
    if (!hotAllowed(st.magic, id)) { toast(ITEMS[id]?.type === 'stone' ? '魔石是法杖專用的鑲嵌道具，不能放進快捷欄（鑲嵌功能之後開放）' : '快捷欄只能放已學會的魔法、食品與藥水'); return false; }
    const old = st.hot.indexOf(id);
    if (slot === undefined && old >= 0) { toast(`「${it.name}」已經在快捷鍵 ${old + 1}`); return false; }
    slot ??= st.hot.indexOf(null);
    if (slot < 0) { toast('快捷列滿了，請選擇要替換的位置'); return false; }
    if (!Number.isInteger(slot) || slot >= st.hot.length) return false;
    if (old >= 0) st.hot[old] = null;
    st.hot[slot] = id; toast(`「${it.name}」放到快捷鍵 ${slot + 1}`); commit(); return true;
  };

  // ---- 背包操作 -----------------------------------------------------------------------------------------------------
  // 背包格：{ id, n, q（品質，可省略＝標準）, uses（魔石剩餘次數） }。只有「完全相同」的才會疊在一起，個別資料不會因堆疊而遺失
  const addEntry = (proto, n = 1, bag = st.bag) => {
    if (!bagPut(bag, proto, n, bagLimit())) return false;
    if (bag === st.bag) st.journal.item[proto.id] = true;
    return true;
  };
  const bagLimit = () => st.dimensionBox ? Infinity : SLOTS;
  const canAdd = (proto, bag = st.bag) => bagRoom(bag, proto, bagLimit()) > 0;
  const add = (id, n = 1, extra = {}) => addEntry(newEntry(id, extra), n);
  const takeAt = (i) => { const e = st.bag[i]; if (!e) return null; const { n, ...one } = e; void n; if (--e.n <= 0) st.bag.splice(i, 1); return one; };
  const remove = (id, n = 1) => { for (let k = 0; k < n; k++) { const i = st.bag.findIndex((x) => x.id === id); if (i < 0) return false; takeAt(i); } return true; };
  // 暫存區：背包滿了放不下的東西（例如舊版魔石搬回背包時），有空位就自動放回
  const deliverMailbox = () => { if (!st.mailbox || !st.mailbox.length) return 0; let moved = 0; st.mailbox = st.mailbox.filter((e) => { const { n = 1, ...p } = e; if (addEntry(p, n)) { moved += n; return false; } return true; }); if (moved) toast(`暫存區的 ${moved} 件物品放回背包了`); return moved; };
  const grantRewards = (d) => {
    st.money += d.reward.money;
    if(d.once) residentGain(d.inn?'rosanna':'erin',25);
    else residentWork(d.inn?'rosanna':'erin');
    addXP(d.inn ? 55 : 85);
    let stored = false;
    for (const id of d.reward.items || []) {
      if (add(id)) continue;
      st.mailbox.push({ ...newEntry(id), n: 1 });
      st.journal.item[id] = true;
      stored = true;
    }
    if (stored) toast('背包滿了，放不下的任務獎勵已送到暫存區。');
  };
  const slotFor = (id) => { const it = ITEMS[id]; if (!it || !it.slot) return null; if (it.slot !== 'acc') return GEAR.find((g) => g[2] === it.slot)[0]; return !st.gear.acc1 ? 'acc1' : !st.gear.acc2 ? 'acc2' : 'acc1'; };
  const accepts = (slotKey, id) => { const g = GEAR.find((x) => x[0] === slotKey); return !!(g && ITEMS[id] && ITEMS[id].slot === g[2]); };
  const cantEquip = (it, slotKey) => (it.type === 'food' ? '食物不能裝備，雙擊可以吃掉' : it.type === 'stone' ? '魔石留作法杖鑲嵌，目前無法裝備'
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
  const eat = (i) => {
    const e = st.bag[i], it = e && ITEMS[e.id];
    if (!it || it.type !== 'food') return;
    if (it.effects?.stamina ? stamina >= 100 : st.hp >= maxHP()) return toast(it.effects?.stamina ? '體力已滿' : '已經吃飽了～');
    takeAt(i);
    if (it.effects?.stamina) { stamina = Math.min(100, stamina + it.effects?.stamina); toast(`喝了「${it.name}」，恢復體力`); }
    else { st.hp = Math.min(maxHP(), st.hp + it.heal); toast(`吃了「${it.name}」HP +${it.heal}`); }
    selected = -1; commit();
  };
  const useAt = (i) => { const e = st.bag[i]; if (!e) return; const it = ITEMS[e.id]; if (it.type === 'food') eat(i); else if (it.type === 'stone') toast('魔石是法杖專用的鑲嵌道具，目前只能收集、加工與存放（鑲嵌功能之後開放）'); else if (it.slot) equipAt(i); else toast(`${it.name}：${it.desc}`); };
  // ---- 魔石：消耗品。只有效果成功發動才扣 1 次；先用剩餘次數少的那顆；次數用完就消失 ----
  const stoneEntries = (id) => st.bag.map((e, i) => [e, i]).filter(([e]) => e.id === id).sort((a, b) => (a[0].uses ?? 0) - (b[0].uses ?? 0));
  const spendStone = (id) => {
    const pick = stoneEntries(id)[0]; if (!pick) return -1;
    const [e, i] = pick, left = (e.uses ?? ITEMS[id].uses) - 1;
    const next = { ...takeAt(i), uses: left };
    if (left > 0 && !addEntry(next)) { (st.mailbox = st.mailbox || []).push({ ...next, n: 1 }); toast('背包滿了，用過的魔石先放進暫存區'); }
    return left;
  };
  const badStatus = () => ['slow', 'poison', 'stink', 'bind', 'stun'].some((k) => status[k] > clock);
  const stoneDone = (id, extra = '') => { const it = ITEMS[id], left = spendStone(id); toast(`${it.use.label}！${extra}${left > 0 ? `（${it.name}剩 ${left} 次）` : `（${it.name}的力量用盡，碎掉了）`}`); commit(); };
  // 魔石目前不能直接施放（第 05 節：法杖鑲嵌功能之後才開放）。原本的施放程式保留給未來的鑲嵌普攻，暫不呼叫
  const STONE_DIRECT_USE = false;
  const useStone = (id) => {
    if (!STONE_DIRECT_USE) { toast('魔石是法杖專用的鑲嵌道具，目前只能收集、加工與存放（鑲嵌功能之後開放）'); return; }
    const it = ITEMS[id], u = it && it.use; if (!u) return;
    if (dying) return; if (!stoneEntries(id).length) return toast(`背包裡沒有${it.name}`);
    cancelSpell(true);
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
    if (!aiming || mode || dying) return;
    const id = aiming.id, u = ITEMS[id].use, T = aimAt(cx, cy), hp = H.hero.group.position; if (!T) return;
    const d = Math.hypot(T.x - hp.x, T.z - hp.z);
    if (d > u.range) { toast(`太遠了（${d.toFixed(0)} / 射程 ${u.range}），再靠近一點`); return; }   // 目標無效：還在瞄準，不消耗
    cancelAim(true); if (!stoneEntries(id).length) return;
    spellFlash(T, u.radius, u.color);
    if (fx) fx.spawn([T.x, 1.2, T.z], { count: 26, scale: 1.2 });
    if (itElement(id)) FX().impact({ spellId: id, element: itElement(id), at: { x: T.x, z: T.z }, radius: u.radius });   // 屬性魔石也有對應屬性的命中特效
    const dir = new THREE.Vector3(T.x - hp.x, 0, T.z - hp.z).normalize(), dmg = u.dmg + stats().mag; let n = 0;
    for (const f of targets()) { const p = f.h.group.position; if (Math.hypot(p.x - T.x, p.z - T.z) < u.radius) { hit(f, dmg, dir, u.elements || itElement(id)); n++; } }
    stoneDone(id, n ? `命中 ${n} 個目標` : '');
  };
  const itElement = (id) => Object.hasOwn(ELEMENTS, ITEMS[id].elem) ? ITEMS[id].elem : null;

  // ---- 魔法研究與施法 -----------------------------------------------------------------------------------------------
  let researchTab = 'study', pickedSpell = null;
  let researchSection = 'cards', researchElement = '', researchSource = '', researchQuery = '';
  const researchDeskLimit = 6;
  let researchDesk = [], researchRecent = [], researchResult = null, discovery = null;
  let researchSelected = null, nextResearchCard = 0;
  const spellRecord = (id) => st.magic.records[id] || { trials: 0, xp: 0, mastered: false };
  const capXP = () => MAGIC.levels.at(-1).xp;
  const proficiency = (id) => {
    const xp = spellRecord(id).xp, index = MAGIC.levels.findLastIndex((level) => xp >= level.xp);
    const stage = MAGIC.levels[index];
    return { xp, level: index + 1, next: MAGIC.levels[index + 1]?.xp ?? null, stage: stage.name, charge: Math.max(0, stage.charge), cycle: stage.cycle };
  };
  // 擅長屬性（第 09 節）：研究成本、初始熟練度、施法經驗、魔力消耗、魔法傷害
  const isTalent = (element) => st.magic.talents.includes(element);
  const talentOf = (element) => (isTalent(element) ? MAGIC.talent.yes : MAGIC.talent.no);
  const spellCost = (id) => Math.max(1, Math.round(SPELLS[id].cost * talentOf(SPELLS[id].element).cost));
  const spellDamage = (id) => SPELLS[id].damage ? Math.round((SPELLS[id].damage + stats().mag) * talentOf(SPELLS[id].element).dmg) : 0;
  const gainXP = (spell, xp, amount) => Math.min(capXP(), xp + Math.round(amount * talentOf(spell.element).xp));
  const canStudy = () => !dying && !sleeping && !!H.hero;
  const researchHas = (key) => {
    if (!cardElement(key, SPELLS)) return false;
    const id = key.slice(2);
    if (key.startsWith('m:')) return count(id) > 0;
    return key.startsWith('e:') || learned(st.magic, id);
  };
  const researchName = (key) => {
    const id = key.slice(2);
    return key.startsWith('e:') ? id + '元素' : key.startsWith('m:') ? ITEMS[id].name : SPELLS[id].name;
  };
  const recipeCosts = (r) => {
    const spell = SPELLS[r.id], talent = talentOf(spell.element), materials = {};
    for (const key of [r.a, r.b]) if (key.startsWith('m:')) {
      const id = key.slice(2);
      materials[id] = (materials[id] || 0) + Math.ceil(talent.mat);
    }
    const previous = spellRecord(r.id);
    if (!previous.mastered && previous.trials && Object.hasOwn(materials, spell.research.material)) {
      const id = spell.research.material;
      materials[id] = Math.max(0, materials[id] - previous.trials * RESEARCH.legacyDiscount);
    }
    return { materials, fee: Math.round(RESEARCH.fee[spell.rank - 1] * talent.fee),
      initXP: Math.round(capXP() * talent.initXP) };
  };
  const teachingRecipes = [['e:風', 'm:moonHerb'], ['s:herbPull', 'm:windFeather']].map(([a, b]) => findRecipe(a, b));
  const teachingResearch = () => st.story.flags.ms08_teaching && !story.isDone('MS01_08') && !learned(st.magic, 'basketWind');
  const teachingRecipe = () => teachingRecipes[learned(st.magic, 'herbPull') ? 1 : 0];
  function researchPreview(a, b) {
    if (!researchHas(a) || !researchHas(b)) return { kind: 'blocked', reason: '請放入兩張已取得的卡片。' };
    const r = findRecipe(a, b);
    if (teachingResearch() && r !== teachingRecipe()) {
      const goal = teachingRecipe().id === 'herbPull' ? '風元素＋月露薄荷' : '微風採集＋風靈羽';
      return { kind: 'blocked', reason: `請先試試「${goal}」。這次未消耗素材或費用。` };
    }
    if (a === b && a.startsWith('m:') && count(a.slice(2)) < 2) return { kind: 'blocked', reason: '背包中沒有第二份素材。' };
    if (a === b && a.startsWith('s:')) {
      const id = a.slice(2), key = pairKey(a, b), xp = spellRecord(id).xp;
      const after = gainXP(SPELLS[id], xp, RESEARCH.refineXP);
      if (st.magic.combinations.includes(key) || after === xp) return { kind: 'known', key, id, reason: '這項術式已校準，或熟練度已達上限。' };
      return { kind: 'refine', key, id, xp: after - xp, fee: Math.round(RESEARCH.refineFee * talentOf(SPELLS[id].element).fee) };
    }
    if (!r) {
      const key = pairKey(a, b, !!findRecipe(b, a)?.ordered);
      const clue = st.magic.failedCombinations[key];
      return { kind: 'failure', key, fee: clue ? 0 : RESEARCH.failedFee, reason: clue || researchHint(a, b, SPELLS) };
    }
    const { id } = r, key = pairKey(r.a, r.b, r.ordered);
    if (st.magic.combinations.includes(key)) return { kind: 'known', key, id, reason: '已記在研究筆記中，未消耗任何物品。' };
    if (learned(st.magic, id)) return { kind: 'recorded', key, id, fee: 0, reason: '已掌握這項魔法，將這條路徑補記進筆記。' };
    const costs = recipeCosts(r);
    if (teachingResearch()) costs.fee = 0;
    return { kind: 'discovery', key, id, ...costs };
  }
  function combineResearch(a, b) {
    const result = researchPreview(a, b);
    if (mode !== 'research' || !canStudy()) return { ok: false, kind: 'blocked', reason: '請先開啟魔法研究。' };
    if (result.kind === 'blocked') return { ok: false, ...result };
    const fee = result.fee ?? 0;
    const materials = result.materials ?? {};
    const missing = Object.entries(materials).filter(([id, n]) => count(id) < n);
    if (missing.length) return { ok: false, kind: 'blocked',
      reason: '素材不足，還需要 ' + missing.map(([id, n]) => `${ITEMS[id].name} ×${n - count(id)}`).join('、') + '。' };
    if (result.kind === 'known' || (result.kind === 'failure' && fee === 0)) return { ok: true, ...result };
    if (st.money < fee) return { ok: false, kind: 'blocked', reason: `研究費用不足，需要 ${moneyText(fee)}。` };

    const { id, key } = result;
    const records = { ...st.magic.records };
    if (result.kind === 'discovery') records[id] = { ...spellRecord(id), xp: Math.max(spellRecord(id).xp, result.initXP), mastered: true };
    if (result.kind === 'refine') records[id] = { ...spellRecord(id), xp: spellRecord(id).xp + result.xp };
    const magic = { ...st.magic, records };
    if (result.kind === 'failure') magic.failedCombinations = { ...magic.failedCombinations, [key]: result.reason };
    else magic.combinations = [...magic.combinations, key];
    const bag = Object.keys(materials).length ? craftBagAfter(materials) : st.bag, money = st.money - fee;
    try { localStorage.setItem(SAVE, JSON.stringify({ ...st, bag, money, magic })); }
    catch { return { ok: false, kind: 'blocked', reason: '存檔寫入失敗，素材與費用已保留。' }; }
    Object.assign(st, { bag, money, magic }); hud();
    return { ok: true, ...result };
  }
  const chooseTalents = (talents) => {
    if (mode !== 'research' || !canStudy() || st.magic.talentsChosen ||
        !Array.isArray(talents) || talents.length !== MAGIC.defaultTalents.length ||
        new Set(talents).size !== talents.length || !talents.every((e) => Object.hasOwn(ELEMENTS, e))) return false;
    const magic = { ...st.magic, talents: [...talents], talentsChosen: true };
    try { localStorage.setItem(SAVE, JSON.stringify({ ...st, magic })); }
    catch { toast('存檔寫入失敗，天賦尚未確認'); return false; }
    st.magic = magic; reRender(); toast(`已確認擅長屬性：${talents.join('、')}`); return true;
  };
  const spellIcon = (id) => SPELL_ICONS[id] || `<span class="spell-rune" style="--element:${ELEMENTS[SPELLS[id].element].color}">${ELEMENTS[SPELLS[id].element].rune}</span>`;
  const researchEscape = (value) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const researchArt = (key) => key.startsWith('m:') ? iconSVG(ITEMS[key.slice(2)]) :
    key.startsWith('e:') ? ELEMENT_ICONS[key.slice(2)] : spellIcon(key.slice(2));
  const researchGlyph = (key) => `<span class="pc-rglyph" style="--tint:${ELEMENTS[cardElement(key, SPELLS)].color}">${researchArt(key)}</span>`;
  const spellDetails = (id) => {
    const s = SPELLS[id], p = proficiency(id);
    const effect = s.kind === 'heal' ? `回復 ${s.power} 生命` : s.kind === 'ward' ? `吸收 ${s.power} 傷害，維持 ${s.duration} 秒` :
      s.kind === 'gather' ? '採集月露薄荷與拾取物品' :
        `傷害 ${spellDamage(id)}${s.kind === 'pulse' ? '／次，共三次' : s.kind === 'line' ? '・直線貫穿' : ''}${s.effect ? '・' + (STATUS.label[s.effect] || '穿透') : ''}`;
    const jumps = MAGIC.chain.jumps[id];
    const chain = jumps ? `・可連鎖 ${jumps} 跳，每跳傷害遞減` : '';
    return `${s.tier}・${s.element}${isTalent(s.element) ? '・擅長' : ''}・${effect}${chain}・魔力 ${spellCost(id)}・熟練 ${p.stage}（${p.xp}）・${p.charge ? `詠唱 ${p.charge} 秒` : '免詠唱'}・冷卻 ${spellCooldownOf(id).toFixed(1)} 秒${s.range ? `・射程 ${s.range}` : '・自身'}`;
  };
  const researchList = () => {
    const keys = [...Object.keys(ELEMENTS).map((e) => 'e:' + e),
      ...Object.keys(MATERIALS).filter((id) => count(id)).map((id) => 'm:' + id),
      ...Object.keys(SPELLS).filter((id) => learned(st.magic, id)).map((id) => 's:' + id)];
    const query = researchQuery.trim().toLocaleLowerCase();
    return keys.filter((key) => (!researchElement || cardElement(key, SPELLS) === researchElement) &&
      (!researchSource || key.startsWith(researchSource)) && (!query || researchName(key).toLocaleLowerCase().includes(query)))
      .map((key) => {
        const id = key.slice(2), material = key.startsWith('m:'), spell = key.startsWith('s:');
        const detail = material ? MATERIALS[id][1] : spell ? spellDetails(id) : '可重複使用';
        return `<button type="button" class="pc-rcard" data-r-card="${key}" title="${detail}">${researchGlyph(key)}
          <span><b>${researchName(key)}${material ? ' ×' + count(id) : ''}</b><small>${spell ? proficiency(id).stage + '・' + SPELLS[id].tier : detail}</small></span></button>`;
      }).join('') || '<p>沒有符合的卡片。</p>';
  };
  const researchNotebook = () => {
    const notes = [...st.magic.combinations].reverse().map((key) => {
      const cards = key.split(/[+>]/), id = findRecipe(...cards)?.id || cards[0].slice(2);
      if (!learned(st.magic, id)) return '';
      return `<li>${cards.map(researchName).join(key.includes('>') ? ' 先於 ' : ' ＋ ')} → ${SPELLS[id].name}${cards[0] === cards[1] && cards[0].startsWith('s:') ? '（已校準）' : ''}</li>`;
    }).join('');
    const legacy = Object.entries(st.magic.records).filter(([, r]) => r.trials && !r.mastered).map(([id, r]) =>
      `<li>${SPELLS[id].element}系舊實驗 ×${r.trials}・${SPELLS[id].research.note}</li>`).join('');
    const failures = Object.entries(st.magic.failedCombinations).reverse().map(([key, clue]) =>
      `<li>${key.split(/[+>]/).map(researchName).join(key.includes('>') ? ' 先於 ' : ' ＋ ')} → 已試過・未成形<br>${researchEscape(clue)}</li>`).join('');
    return `<p>通常兩張卡可交換。少數導流術式要先置入載體。每項魔法可用兩張同名卡校準一次。</p>
      ${notes || failures || legacy ? `<ul class="pc-rnotes">${notes}${failures}${legacy}</ul>` : '<p>試過的組合會記在這裡。</p>'}`;
  };
  const researchPiece = (key) => researchGlyph(key) + `<span>${researchName(key)}${key.startsWith('m:') ? ' ×' + count(key.slice(2)) : ''}</span>`;
  function researchDiscoveryView({ id }) {
    const spell = SPELLS[id];
    const paper = [[-98, -12, -45], [-75, 34, 55], [-53, -28, -30], [54, -25, 70], [76, 34, -65], [98, 0, 45]];
    return `<dialog class="pc-rdiscover" data-r-discovery aria-labelledby="pc-rdiscovery-title" aria-describedby="pc-rdiscovery-note pc-rdiscovery-stats">
      <div class="pc-rdiscovery-paper">
        ${paper.map(([x, y, angle]) => `<i class="pc-rconfetti" aria-hidden="true" style="--x:${x}px;--y:${y}px;--angle:${angle}deg"></i>`).join('')}
        <p class="pc-rdiscovery-kicker">✧ 新發現</p>
        ${researchGlyph('s:' + id)}
        <h2 id="pc-rdiscovery-title">${spell.name}</h2>
        <p id="pc-rdiscovery-note">${spell.research.note}</p>
        <p class="pc-rdiscovery-stats" id="pc-rdiscovery-stats">${spellDetails(id)}</p>
        <button type="button" class="pc-btn" data-r-dismiss autofocus>收進圖鑑</button>
      </div>
    </dialog>`;
  }
  function researchStudyView() {
    const options = (chosen) => Object.keys(ELEMENTS).map((e) => `<option ${e === chosen ? 'selected' : ''}>${e}</option>`).join('');
    return `<div class="pc-rlab">
      <div class="pc-magic-tabs"><button class="pc-btn ${researchSection === 'cards' ? '' : 'alt'}" data-r-section="cards">組合桌</button><button class="pc-btn ${researchSection === 'notes' ? '' : 'alt'}" data-r-section="notes">研究筆記</button></div>
      ${researchSection === 'notes' ? researchNotebook() : `<div class="pc-rworkspace">
      <div class="pc-rtable">
      <div class="pc-rtools"><span aria-live="polite">桌面 ${researchDesk.length}／${researchDeskLimit}</span>
        <button class="pc-btn alt" data-r-clear ${researchDesk.length ? '' : 'disabled'}>清空桌面</button></div>
      <div class="pc-rbench" data-r-drop aria-label="研究桌面">
        ${!researchDesk.length ? `<p class="pc-rhint">拖曳圖示放上桌面，疊卡或點選兩張卡組合。</p>` : ''}
        <div class="pc-rfield">${researchDesk.map(({ key, uid, x, y, anim }) =>
          `<button type="button" class="pc-rpiece ${anim || ''}" data-r-piece="${uid}" data-r-key="${key}"
            aria-pressed="${researchSelected === uid}" style="left:${x * 100}%;top:${y * 100}%">${researchPiece(key)}</button>`).join('')}</div>
      </div>
      <ol class="pc-rhistory" aria-label="最近反應">${researchRecent.map(({ reaction, kind }) =>
        `<li>${reaction}${kind === 'discovery' ? ' <strong>NEW</strong>' : ''}</li>`).join('')}</ol>
      <div class="pc-rresult" role="status" ${researchResult ? `data-result="${researchResult.kind}"` : ''}>${researchResult?.message || ''}</div>
      </div>
      <div class="pc-rlibrary">
      <div class="pc-rfilter">
        <input type="search" aria-label="搜尋素材" placeholder="搜尋素材" value="${researchEscape(researchQuery)}" data-r-search>
        <select data-r-element aria-label="篩選屬性"><option value="">全部屬性</option>${options(researchElement)}</select>
        <select data-r-source aria-label="素材來源">${[['', '所有素材'], ['e:', '元素'], ['m:', '背包素材'], ['s:', '已發現魔法']].map(([k, label]) =>
          `<option value="${k}" ${k === researchSource ? 'selected' : ''}>${label}</option>`).join('')}</select>
      </div>
      <div class="pc-rlist" aria-label="研究卡片" data-r-list>${researchList()}</div>
      </div></div>${discovery ? researchDiscoveryView(discovery) : ''}`}
      <details><summary>擅長屬性・${st.magic.talents.join('、')}</summary>
        <p>首次失敗收 ${moneyText(RESEARCH.failedFee)}，重試已記錄的組合免費。發現時才消耗投入的素材。初／中／高階工費分別為 ${RESEARCH.fee.map(moneyText).join('、')}，校準工費 ${moneyText(RESEARCH.refineFee)}（皆為基礎值）。</p>
        <p>擅長消耗 1 倍素材與費用，初始熟練度 10。其他屬性消耗 2 倍素材與 1.5 倍費用，初始熟練度 0。擅長施法熟練成長 150%、魔力消耗 85%、傷害 110%。</p>
        ${!st.magic.talentsChosen && canStudy() && st.story.legacy ? `<div class="pc-magic-actions">${st.magic.talents.map((e, i) =>
          `<label>擅長 ${i + 1} <select data-talent>${options(e)}</select></label>`).join('')}
          <button class="pc-btn" data-talent-confirm>確認兩種擅長屬性</button></div>` : ''}
      </details>
    </div>`;
  }
  // 「魔法配置」分頁（第 07 節）：已學會魔法清單、三組羅盤配置、1～9 快捷欄；拖曳、交換、右鍵解除、點選後點格子
  let cfgElement = '', cfgTier = '', cfgQuery = '';
  function configList() {
    const query = cfgQuery.trim().toLowerCase();
    return Object.entries(SPELLS).filter(([id, spell]) => learned(st.magic, id) &&
      (!cfgElement || spell.element === cfgElement) && (!cfgTier || spell.tier === cfgTier) &&
      (!query || spell.name.toLowerCase().includes(query))).map(([id, spell]) =>
      `<button class="pc-wcfg-spell ${pickedSpell === id ? 'picked' : ''}" data-spell="${id}" aria-pressed="${pickedSpell === id}" draggable="true">${spellIcon(id)}<b>${spell.name}</b><small>${spell.element}・${spell.tier}・${proficiency(id).stage}</small></button>`).join('')
      || '<p class="pc-empty">沒有符合條件的已學魔法。</p>';
  }
  function researchConfigView() {
    const cell = (id) => (id ? `${spellIcon(id)}<span>${SPELLS[id].name}</span>` : '<span class="plus">?</span>');
    const options = (keys, selected) => keys.map((key) =>
      `<option ${key === selected ? 'selected' : ''}>${key}</option>`).join('');
    const pages = st.magic.wheel.pages.map((row, p) => `<div class="pc-wcfg-page" data-page="${p}"><h4>配置 ${['Ⅰ', 'Ⅱ', 'Ⅲ'][p]}${st.magic.wheel.page === p ? '（目前）' : ''}</h4>
      <div class="pc-wcfg-slots">${row.map((id, i) => `<div class="pc-wcfg-slot ${id ? '' : 'empty'}" data-page="${p}" data-slot="${i}" draggable="${!!id}" title="${id ? SPELLS[id].name + '（右鍵解除）' : '空白'}">${cell(id)}</div>`).join('')}</div></div>`).join('');
    const hot = `<div class="pc-wcfg-hot">${st.hot.map((id, i) => `<div class="pc-wcfg-hslot ${id ? '' : 'empty'}" data-hot="${i}" draggable="${!!(id && spellOf(id))}"><b>${i + 1}</b>${id ? (spellOf(id) ? cell(id) : `${iconSVG(ITEMS[id])}<span>${ITEMS[id].name}</span>`) : '<span class="plus">＋</span>'}</div>`).join('')}</div>`;
    return `<div class="pc-wheelcfg"><p>點選魔法，再點格子放入。也可拖曳配置，或用右鍵清除。</p>
      <div class="pc-wcfg-library"><div class="pc-wcfg-filter">
        <input type="search" data-cfg-query aria-label="搜尋魔法" placeholder="搜尋魔法" value="${researchEscape(cfgQuery)}">
        <select data-cfg-element aria-label="魔法屬性"><option value="">所有屬性</option>${options(Object.keys(ELEMENTS), cfgElement)}</select>
        <select data-cfg-tier aria-label="魔法階級"><option value="">所有階級</option>${options(['初階', '中階', '高階'], cfgTier)}</select>
      </div><div class="pc-wcfg-list">${configList()}</div></div>
      <div class="pc-wcfg-layout"><h4>1～9 快捷欄</h4>${hot}<div class="pc-wcfg-pages">${pages}</div></div></div>`;
  }
  function researchView() {
    return `<div class="pc-magic-panel"><div class="pc-head"><h2>✧ 魔法研究筆記</h2><button class="pc-close" data-act="close">關閉 <span class="pc-kbd" data-key-label="research">${keyText('research')}</span></button></div>
      <div class="pc-magic-tabs" role="tablist"><button class="pc-btn ${researchTab === 'study' ? '' : 'alt'}" data-research-page="study">研究</button><button class="pc-btn ${researchTab === 'config' ? '' : 'alt'}" data-research-page="config">魔法配置</button></div>
      ${teachingResearch() ? `<p class="pc-desc">研究教學・${teachingRecipe().id === 'herbPull' ? '風元素＋月露薄荷＝微風採集' : '微風採集＋風靈羽＝兜風採集'}（工費已補助）</p>` : ''}
      ${researchTab === 'study' ? `<details class="pc-rhelp"><summary>操作說明</summary><p>拖曳桌面卡可重新擺放，拖出桌面即可移除。點列表卡可放上桌面，再點另一張卡即可組合。</p>
      <p>按數字鍵或長按 Tab 選擇魔法。短按左鍵普攻，長按 ${MAGIC.holdThreshold} 秒開始詠唱，完成後放開施放。</p></details>` : ''}
      ${researchTab === 'config' ? researchConfigView() : researchStudyView()}</div>`;
  }
  const openResearch = () => {
    if (dying || sleeping || (mode && mode !== 'research')) return false;
    if (mode === 'research') close(); else { researchSection = 'cards'; open('research'); }
    return true;
  };
  // 配置：羅盤格（page, slot）或快捷欄（hot）放入技能引用；格子之間交換
  const wheelSet = (p, i, id) => { st.magic.wheel.pages[p][i] = id; commit(); };
  const placeSpell = (target, id) => {
    if (!id || !learned(st.magic, id)) return false;
    if (target.hot !== undefined) { st.hot[target.hot] = id; commit(); return true; }   // 快捷欄可以和羅盤重複配置同一個魔法
    wheelSet(target.page, target.slot, id); return true;
  };
  const cfgTarget = (el) => (el?.dataset.hot !== undefined ? { hot: +el.dataset.hot } : el?.dataset.slot !== undefined ? { page: +el.dataset.page, slot: +el.dataset.slot } : null);
  const cfgGet = (t) => (t.hot !== undefined ? st.hot[t.hot] : st.magic.wheel.pages[t.page][t.slot]);
  const cfgPut = (t, id) => { if (t.hot !== undefined) st.hot[t.hot] = id; else st.magic.wheel.pages[t.page][t.slot] = id; };
  const cfgSwap = (a, b) => { const x = cfgGet(a), y = cfgGet(b); if (b.hot !== undefined && x && !spellOf(x)) return; if (a.hot !== undefined && y && !spellOf(y)) return; cfgPut(a, y); cfgPut(b, x); commit(); };

  const spellBlock = (id) => {
    const s = spellOf(id);
    if (!s || !learned(st.magic, id)) return '尚未掌握這項魔法';
    if (mode || dying || !H.hero || status.stun > clock) return '現在無法施法';
    const remaining = (spellCooldowns[id] || 0) - clock;
    if (remaining > 0) return `「${s.name}」冷卻中，還需 ${remaining.toFixed(1)} 秒`;
    return focus < spellCost(id) ? `魔力不足（需要 ${spellCost(id)}）` : '';
  };
  // ---- 左鍵：短按普攻、長按詠唱（第 03 節）---------------------------------------------------------------------------
  // preparing＝目前選擇的魔法 { id, charging, t（有效詠唱秒數）, ready, aim }；press＝這次左鍵按壓
  // 按下時不攻擊；0.2 秒內放開＝武器普攻；滿 0.2 秒且選了魔法＝開始詠唱（冷卻／魔力不足只提示，不轉普攻）；
  // 詠唱完成放開＝施放；未完成放開＝取消（不消耗、不加熟練、不普攻）。普攻與魔法冷卻各自獨立。
  const magicTurn = $('pc-magic-turn');
  const chargeEl = $('pc-charge');
  const NOFX = new Proxy({}, { get: () => () => {} });
  let mfx = null, gfx = null, UIART = null;               // 特效、地面物品特效、介面美術（載入後才有；沒有也能玩）
  const FX = () => mfx || NOFX;
  const pendingSpells = [];                              // 飛行中、尚未判定的法術
  let press = null;
  const markArmed = () => { renderHot(); renderSpellChip(); };
  const stopCharge = (msg = '') => {
    if (!preparing || !preparing.charging) return false;
    preparing.charging = false; preparing.t = 0; preparing.ready = false;
    chargeEl.hidden = true; FX().chargeEnd('cancel');
    if (msg) toast(msg);
    return true;
  };
  const cancelSpell = (quiet = false) => {
    if (!preparing) return false;
    if (preparing.charging) { preparing.charging = false; FX().chargeEnd('cancel'); }
    preparing = null; st.magic.selected = null; chargeEl.hidden = true; magicTurn.hidden = true;
    canvas.classList.remove('aiming'); markArmed();
    if (!quiet) toast('收起了魔法（左鍵只做武器普攻）');
    return true;
  };
  // 選擇魔法（數字鍵：再按一次同一個＝收起；羅盤：只選擇）。冷卻、魔力不足仍可選，開始詠唱時才檢查
  function prepareSpell(id, { toggle = true, quiet = false } = {}) {
    if (toggle && preparing?.id === id) { cancelSpell(); return false; }
    const s = spellOf(id);
    if (!s || !learned(st.magic, id)) { toast('尚未掌握這項魔法'); return false; }
    if (mode || dying || !H.hero) return false;
    if (preparing?.charging) stopCharge();
    preparing = { id, charging: false, t: 0, ready: false, aim: null };
    st.magic.selected = id; markArmed();
    if (!quiet) { const p = proficiency(id); toast(`選擇「${s.name}」（${p.stage}）：長按左鍵${p.charge ? `詠唱 ${p.charge} 秒後放開施放` : '後放開即可施放'}，短按仍是武器普攻`); }
    return true;
  }
  // 滿 0.2 秒時呼叫：開始詠唱。回傳 'chant'／'blocked'／'plain'
  const beginChant = (aim) => {
    if (!preparing) return 'plain';
    const reason = spellBlock(preparing.id);
    if (reason) { toast(reason); return 'blocked'; }
    Object.assign(preparing, { charging: true, t: 0, ready: false, aim: aim || preparing.aim });
    return 'chant';
  };
  // 放開：詠唱完成＝施放；未完成＝取消
  const releaseCharge = (target) => {
    if (!preparing || !preparing.charging) return false;
    if (!preparing.ready) { stopCharge('詠唱未完成，取消施法（沒有消耗）'); return true; }
    const id = preparing.id, aim = target || preparing.aim, chant = preparing.t;
    preparing.charging = false; preparing.t = 0; preparing.ready = false; chargeEl.hidden = true;
    FX().chargeEnd('cast');
    const r = castSpell(id, aim, { chant });
    if (!r.ok) toast(r.reason);
    return true;
  };
  // 施法點（第 15 節）：法杖＝杖頂、其他武器或空手＝手部（角色身前）
  const castPoint = () => {
    const hp = H.hero.group.position, w = gid('weapon') && ITEMS[gid('weapon')], R = camRight(), side = flipUntil > clock ? flipSide : facing();
    const staff = !!(w && w.magic);
    return { x: hp.x + R.x * side * 0.9, y: hp.y + (staff ? 4.3 : 2.3), z: hp.z + R.z * side * 0.9 };
  };
  // 每幀：詠唱進度、頭頂小進度條（精通不顯示）、特效；奔跑、開介面、倒下、進室內、麻痺都會中斷
  const chargeStep = (dt, running) => {
    if (!preparing) return;
    if (dying || status.stun > clock) { stopCharge(); return; }
    if (!preparing.charging) return;
    if (mode) { stopCharge(); return; }                    // 室內也能施法（2026-12-04 起）
    if (running) { stopCharge('奔跑中斷了詠唱（沒有消耗）'); return; }
    const s = SPELLS[preparing.id], p = proficiency(preparing.id), hp = H.hero.group.position;
    preparing.t = Math.min(p.charge, preparing.t + dt);       // 有效詠唱時間最多算到要求的詠唱時間
    const progress = p.charge > 0 ? Math.min(1, preparing.t / p.charge) : 1;
    if (progress >= 1 && !preparing.ready) { preparing.ready = true; FX().ready(s.element, castPoint()); }
    if (preparing.aim) {                                  // 面向游標那一側
      const R = camRight(), side = Math.sign((preparing.aim.x - hp.x) * R.x + (preparing.aim.z - hp.z) * R.z);
      aimHeading = Math.atan2(preparing.aim.x - hp.x, preparing.aim.z - hp.z);
      if (side) flipSide = side;
      flipUntil = clock + 0.15;
    }
    FX().charge({ spellId: preparing.id, element: s.element, hero: { x: hp.x, y: hp.y, z: hp.z }, hand: castPoint(), showProgress: p.charge > 0,
      aim: preparing.aim && { x: preparing.aim.x, z: preparing.aim.z }, progress, ready: preparing.ready });
    if (p.charge <= 0) { chargeEl.hidden = true; return; }
    const [sx, sy] = toScreen(hp.x, hp.y + 6.0, hp.z);
    chargeEl.hidden = false; chargeEl.style.left = sx + 'px'; chargeEl.style.top = sy + 'px';
    chargeEl.style.setProperty('--element', ELEMENTS[s.element].color);
    chargeEl.classList.toggle('ready', preparing.ready);
    chargeEl.firstElementChild.style.width = Math.round(progress * 100) + '%';
  };
  const pressStep = () => {
    if (!press || press.phase !== 'wait' || clock - press.t < MAGIC.holdThreshold) return;
    press.phase = beginChant(aimAt(press.x, press.y));
  };
  const distanceTo = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // 魔石施放用的地面光圈（保留給未來的法杖鑲嵌普攻）
  const spellFlash = (point, radius, color) => {
    const r = new THREE.Mesh(ring.geometry, paperMat(color));
    r.rotation.x = -Math.PI / 2; r.position.set(point.x, 0.18, point.z); scene.add(r);
    fxList.push({ t: 0, dur: MAGIC.fxTime,
      update: (k) => { r.scale.setScalar(radius * (0.3 + 0.7 * Math.min(1, k))); r.material.opacity = Math.max(0, 1 - k); },
      end: () => { scene.remove(r); r.material.dispose(); } });
  };
  const travelOf = (s, dist) => (s.travel?.speed ? dist / s.travel.speed : s.travel?.delay ?? 0.3);
  const spellCooldownOf = (id, chant) => {
    const p = proficiency(id);
    return Math.max(MAGIC.minCooldown, p.cycle - Math.min(chant ?? p.charge, p.charge) + RESEARCH.tierCooldown[SPELLS[id].rank - 1]);
  };
  const lineDistance = (point, from, to) => {
    const dx = to.x - from.x, dz = to.z - from.z;
    const k = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.z - from.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(point.x - from.x - k * dx, point.z - from.z - k * dz);
  };
  const chainHits = [];
  const spellFxEvents = [];
  function trackFx(log, event) {
    if (!capture) return;
    log.push(event);
    if (log.length > 96) log.shift();
  }
  function chainLightning(id, seed, direct, damage, impactHit) {
    const { radius, decay, jumps } = MAGIC.chain;
    const visited = new Set(direct);
    let source = seed;
    for (let hop = 1; hop <= jumps[id]; hop++) {
      let target, nearest = radius;
      for (const foe of targets()) {
        if (visited.has(foe)) continue;
        const distance = distanceTo(source.h.group.position, foe.h.group.position);
        if (distance > nearest || (target && distance === nearest)) continue;
        target = foe;
        nearest = distance;
      }
      if (!target) break;
      visited.add(target);
      const base = Math.max(1, Math.round(damage * decay ** hop));
      const delay = hop * .10;
      const dealt = impactHit(target, base, delay);
      FX().arc({ from: source.h.group, to: target.h.group, delay });
      trackFx(chainHits, { id, hop, from: source, to: target, distance: nearest, base, dealt });
      source = target;
    }
  }
  let ward = { hp: 0, until: 0 };
  // 施放：扣魔力、進入冷卻（＝週期 − 有效詠唱，最低 0.3 秒）、交給特效演出；法術到達時（travel 秒後）才判定
  function castSpell(id, target, { chant } = {}) {
    const reason = spellBlock(id);
    if (reason) return { ok: false, reason };
    const s = SPELLS[id], hp = H.hero.group.position;
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.z)) return { ok: false, reason: '請把游標移到地面上' };
    if (s.kind === 'heal' && st.hp >= maxHP()) {
      story.signal('spell', { id, kind: s.kind, tried: true, landed: 0, to: target, map: mapKey() });   // 主線教學：生命全滿時完成詠唱即算練習（不扣血、不消耗）
      return { ok: false, reason: '生命已滿（沒有消耗）。' };
    }
    if (s.kind === 'ward' && ward.until > clock && ward.hp > s.power) return { ok: false, reason: '身上的護衣仍較牢固（沒有消耗）。' };
    let dist = distanceTo(hp, target), to = { x: target.x, z: target.z };
    if (dist > s.range) { to = { x: hp.x + (target.x - hp.x) / dist * s.range, z: hp.z + (target.z - hp.z) / dist * s.range }; dist = s.range; }   // 游標太遠：往同方向飛到射程盡頭
    if (s.kind === 'gather') {
      const herb = !world.inside && inter.some((it) => it.kind === 'herb' && herbOK[it.i] && distanceTo(it, to) <= s.radius);
      const drops = nearGround(to, s.radius);
      if (!herb && !drops.length) return { ok: false, reason: '落點附近沒有可採集的植物或物品（沒有消耗）' };
      if (!(herb && canAdd(herbEntry())) && !drops.some((g) => canAdd(protoOf(g)))) return { ok: false, reason: '背包滿了（沒有消耗）' };
    }
    focus -= spellCost(id); focusRegenAt = clock + MAGIC.regenDelay; spellCooldowns[id] = clock + spellCooldownOf(id, chant);
    renderFocus();
    const travel = travelOf(s, dist), dir = new THREE.Vector3(to.x - hp.x, 0, to.z - hp.z);
    if (dir.lengthSq() < 1e-6) dir.copy(camRight()); dir.normalize();
    const R = camRight(), side = Math.sign(dir.x * R.x + dir.z * R.z);
    aimHeading = Math.atan2(dir.x, dir.z);
    if (side) flipSide = side;
    flipUntil = clock + 0.4;
    if (swing) fxList.push({ t: 0, dur: 0.3, update: (k) => { swing.rotation.z = -Math.sin(Math.min(1, k) * Math.PI) * 0.25; } });
    FX().cast({ spellId: id, element: s.element, from: castPoint(), to, travel, radius: s.radius, kind: s.kind, variant: s.icon, push: s.effect === 'knock' });
    pendingSpells.push({ id, at: clock + travel, to, dir, from: { x: hp.x, z: hp.z }, map: mapKey(), damage: spellDamage(id), pulse: 0, credited: false });
    if (!MAGIC.keepArmed) cancelSpell(true);
    renderSpellChip();
    return { ok: true, travel, target: to };
  }
  // 法術到達：範圍判定、傷害（含擅長加成，只算一次）、屬性回饋、附加效果、熟練度（命中或採集成功才算成功施放）
  const resolveSpell = (p) => {
    const s = SPELLS[p.id];
    if (p.map !== mapKey() || dying) return;
    const hero = H.hero.group.position;
    const personal = s.kind === 'heal' || s.kind === 'ward';
    FX().impact({ spellId: p.id, element: s.element, at: personal ? hero : p.to, from: p.from, radius: s.radius,
      kind: s.kind, pulse: p.pulse, variant: s.icon });
    trackFx(spellFxEvents, { id: p.id, pulse: p.pulse, kind: s.kind || 'area', push: s.effect === 'knock',
      dir: { x: p.dir.x, z: p.dir.z } });
    let landed = 0, practice = false;
    if (s.kind === 'gather') {
      if (p.map !== mapKey()) return;
      const herb = !world.inside && inter.find((it) => it.kind === 'herb' && herbOK[it.i] && distanceTo(it, p.to) <= s.radius);
      const pinwheels = count('practicePinwheel');
      landed = Number(!!herb && collectHerb(herb)) + collectDrops(p.to, s.radius);
      practice = count('practicePinwheel') > pinwheels;
    } else if (s.kind === 'heal') {
      const hp = st.hp;
      st.hp = Math.min(maxHP(), hp + s.power);
      landed = st.hp - hp;
    } else if (s.kind === 'ward') {
      if (ward.until <= clock || ward.hp <= s.power) {
        ward = { hp: s.power, until: clock + s.duration, element: s.element, variant: s.icon };
        FX().ward({ target: H.hero.group, element: s.element, seconds: s.duration, variant: s.icon });
        landed = ward.hp;
      }
    } else {
      const direct = targets().filter((f) => {
        const pos = f.h.group.position;
        return (s.kind === 'line' ? lineDistance(pos, p.from, p.to) : distanceTo(pos, p.to)) <= s.radius;
      });
      const impactHit = (f, damage, delay = 0) => {
        const weak = f.D.weakTo === s.element, mul = elementMul(s.element, f.D.element) * (weak ? MAGIC.namedWeakness : 1);
        const dealt = hit(f, damage, p.dir, s.element, { pierce: s.effect === 'pierce' ? STATUS.pierce : 0, knock: s.effect === 'knock' });
        landed++;
        FX().hit({ element: s.element, target: f.h.group, damage: dealt, mul, boss: !!f.boss, delay, pierce: s.effect === 'pierce' });
        if (!f.dead && s.effect) applyEffect(f, s.effect, dealt, p.dir);
        return dealt;
      };
      let pushed;
      for (const f of direct) {
        const previous = f.sts?.knock;
        impactHit(f, p.damage);
        if (!pushed && f.sts?.knock && f.sts.knock !== previous) pushed = f.h.group;
      }
      if (s.effect === 'knock') FX().windWall({
        ...p, spellId: p.id, radius: s.radius, target: pushed, seconds: STATUS.knock.secs,
      });
      if (direct.length && p.pulse === 0 && MAGIC.chain.jumps[p.id]) {
        const seed = direct.reduce((a, b) => distanceTo(a.h.group.position, p.to) <=
          distanceTo(b.h.group.position, p.to) ? a : b);
        chainLightning(p.id, seed, direct, p.damage, impactHit);
      }
    }
    if (!p.pulse) story.signal('spell', { id: p.id, kind: s.kind, to: p.to, map: p.map, landed, practice });   // 主線教學：施法落點、是否命中／採集成功
    if (s.kind === 'pulse' && p.pulse < 2) pendingSpells.push({
      ...p, at: clock + RESEARCH.pulseGap, pulse: p.pulse + 1, credited: p.credited || landed > 0,
    });
    if (!landed || p.credited) { if (!p.pulse || landed) commit(); return; }
    const r = st.magic.records[p.id], before = proficiency(p.id).level;
    if (r) r.xp = gainXP(s, r.xp, MAGIC.castXP);
    const now = proficiency(p.id);
    toast(`${s.name}！${s.kind === 'gather' ? '採集成功' : s.kind === 'heal' ? `生命 ＋${landed}` : s.kind === 'ward' ? `護衣 ＋${landed}` : `命中 ${landed} 個目標`}${now.level > before ? `・熟練提升到「${now.stage}」${now.charge ? `（詠唱 ${now.charge} 秒）` : '（免詠唱）'}` : ''}`);
    commit();
  };
  const spellStep = () => {
    for (let i = pendingSpells.length - 1; i >= 0; i--) if (clock >= pendingSpells[i].at) resolveSpell(pendingSpells.splice(i, 1)[0]);
  };
  // HUD：目前選擇的魔法（圖示、名稱、冷卻）
  const spellChip = $('pc-spellchip');
  const renderSpellChip = () => {
    const id = preparing?.id;
    if (!id) { spellChip.className = 'pc-spellchip none'; setMarkup(spellChip, '<span class="ico"></span><b class="nm">未選擇魔法</b><span class="cd"></span>'); return; }
    const left = Math.max(0, (spellCooldowns[id] || 0) - clock);
    spellChip.className = 'pc-spellchip' + (left > 0 ? ' cooling' : '');
    const html = `<span class="ico">${spellIcon(id)}</span><b class="nm">${SPELLS[id].name}</b><span class="cd">${left > 0 ? left.toFixed(1) + 's' : ''}</span>`;
    setMarkup(spellChip, html);
  };
  // 次元道具箱：賽洛斐爾的「艾爾維亞城的進貨」（好感 2 心）之後才上架；已經綁定的舊存檔照常顯示「已綁定」
  const stockVisible = (id) => id !== 'dimensionBox' || st.dimensionBox || st.side.imports === 'done';
  const buy = (id) => { if (!Object.hasOwn(ITEMS, id) || id === 'storyCloak') return; const it = ITEMS[id];
    if (id === 'dimensionBox') {
      if (!stockVisible(id) || shopKey !== 'stone' || mode !== 'shop' || insideShop() !== 'stone' || !shopOpen('stone') || st.dimensionBox || st.money < it.price) return false;
      st.money -= it.price; st.dimensionBox = true; shopBought('stone'); deliverMailbox(); commit(); toast('次元道具箱已永久綁定'); return true;
    }
    const fromWeaponShop = mode === 'shop' && shopKey === 'weapon' && insideShop() === 'weapon';
    if (st.money < it.price) return toast(fromWeaponShop ? '德坎：「錢不夠就先去接點委託，武器又不會長腿跑掉。」' : '錢不夠喔…');
    if (!add(id)) return toast('背包滿了！');
    st.money -= it.price; toast(`買了「${it.name}」（${moneyText(it.price)}）`);
    if (mode === 'shop' && shopKey) shopBought(shopKey);
    commit();
    if (fromWeaponShop && it.type === 'weapon') story.signal('buy', id);
  };
  const sell = (id) => { if (remove(id)) { st.money += sellPrice(id); toast(`賣掉「${ITEMS[id].name}」+${moneyText(sellPrice(id))}`); commit(); } };

  // ---- 面板畫面 -----------------------------------------------------------------------------------------------------
  const statTxt = (it) => { const p = []; if (it.atk) p.push(`攻擊 +${it.atk}`); if (it.def) p.push(`防禦 +${it.def}`); if (it.mag) p.push(`魔力 +${it.mag}`); if (it.hp) p.push(`HP上限 +${it.hp}`); if (it.heal) p.push(`HP +${it.heal}`); return p.length ? ` <small>${p.join('　')}</small>` : ''; };
  function shopView() {
    const sh = SHOPS[shopKey];
    const [h0, h1] = HOURS[sh.hours];
    return `<div class="pc-head"><h2>${sh.name}</h2><div class="pc-say">${npcName(shopKey)}：「${SHOP_NPC[shopKey].hello}」<small style="display:block;opacity:.7">營業時間 ${hhmm(h0)}～${hhmm(h1)}</small></div>${moneyHTML(st.money)}<button class="pc-close" data-act="close">關閉 <span class="pc-kbd">E</span></button></div>
      <div class="pc-cols"><div><p class="pc-sub">商品</p><div class="pc-list">${sh.stock.filter(stockVisible).map((id) => { const it = ITEMS[id]; return `
        <div class="pc-row"><div class="pc-ico">${iconSVG(it)}</div><div class="pc-info"><div class="pc-name">${it.name}${statTxt(it)}</div><div class="pc-desc">${it.desc}</div></div>
        ${moneyHTML(it.price)}<button class="pc-btn" data-act="buy" data-id="${id}" ${((st.money < it.price && (shopKey !== 'weapon' || story.isDone('MS01_06_OPTIONAL'))) || (id === 'dimensionBox' && st.dimensionBox)) ? 'disabled' : ''}>${id === 'dimensionBox' && st.dimensionBox ? '已綁定' : '購買'}</button></div>`; }).join('')}</div></div>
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
  const reRender = () => {
    const top = panel.scrollTop, listTop = panel.querySelector('.pc-wcfg-list')?.scrollTop;
    render();
    panel.scrollTop = top;
    const list = panel.querySelector('.pc-wcfg-list');
    if (list && listTop !== undefined) list.scrollTop = listTop;
  };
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
    const shown = st.bag.map((e, i) => ({ ...e, i })).filter((e) => (mode !== 'gear' || ITEMS[e.id].slot) && (filter === 'all' || tabOf(ITEMS[e.id]) === filter));
    const cells = [];
    for (let k = 0; k < Math.max(shown.length, st.dimensionBox ? Math.ceil((shown.length + 1) / 8) * 8 : SLOTS); k++) {
      const e = shown[k]; if (!e) { cells.push(`<div class="pc-slot" style="cursor:default"></div>`); continue; }
      const it = ITEMS[e.id], tip = `${it.name}${e.q && e.q !== '標準' ? `（${e.q}）` : ''}${it.type === 'stone' ? `　剩 ${e.uses ?? it.uses}/${craftUses(it.uses, e.q)} 次` : ''}${it.slot ? `　裝備位置：${SLOT_NAME[it.slot]}` : ''}`;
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
    if (!it) return `<div class="pc-empty">點一格看說明；雙擊可以裝備或吃掉，也可以把裝備拖到裝備格、把食物拖到快捷列；選好物品後可以「丟棄」到地上。${st.mailbox && st.mailbox.length ? `<br>📦 暫存區有 ${st.mailbox.reduce((s, e) => s + (e.n || 1), 0)} 件物品，背包有空位時會自動放回。` : ''}</div>`;
    const action = it.type === 'food' ? '食用' : it.slot ? '裝備' : '';
    const info = [TYPE_NAME[it.type] || '其他'];
    if (Object.values(it.effects || {}).includes('pending')) info.push('部分效果待實裝');
    if (it.slot) info.push(`裝備位置：${SLOT_NAME[it.slot]}`, `品質：${qName(sel)}`);
    if (it.type === 'stone') info.push(`屬性：${it.elem}`, `效果：${it.use.label}${it.use.dmg ? `（範圍傷害 ${it.use.dmg}＋魔力）` : it.use.heal ? `（HP +${it.use.heal}${it.use.cleanse ? '、解除異常' : ''}）` : it.use.secs ? `（${it.use.secs} 秒${it.use.def ? `、防禦 +${it.use.def}` : ''}${it.use.speed ? '、移動加快、攻擊帶風屬性' : ''}）` : ''}`, `剩餘 ${sel.uses ?? it.uses}/${craftUses(it.uses, sel.q)} 次`);
    if (it.heal) info.push(`HP +${it.heal}`);
    if (it.effects?.stamina) info.push(`體力 +${it.effects.stamina}`);
    const sl = statLine(sel.id, sel.q);
    return `<div class="pc-ico">${iconSVG(it)}</div><div class="pc-info"><div class="pc-name">${it.name} ×${sel.n}　<small>${info.join('・')}${sl ? '・' + sl : ''}</small></div><div class="pc-desc">${it.desc}　（賣價 ${moneyText(sellPrice(sel.id))}）</div>${compareTxt(sel)}</div>
      ${hotAllowed(st.magic, sel.id) ? `<button class="pc-btn alt" data-act="hot" data-id="${sel.id}" title="放進快捷列（1~9）">設為快捷鍵</button>` : ''}${action ? `<button class="pc-btn" data-act="use" data-i="${selected}">${action}</button>` : ''}
      <button class="pc-btn alt" data-act="discard" data-i="${selected}" title="丟到腳邊的地上（消失前可以撿回來）">丟棄</button>`;
  };
  const tabs = () => `<div class="pc-tabs">${BAG_TABS.filter(([k]) => mode !== 'gear' || ['all','weapon','armor','acc'].includes(k)).map(([k, n]) => `<button class="pc-tab ${bagTab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('')}</div>`;
  function bagView() {
    return `<div class="pc-head"><h2>背包</h2><div class="pc-say">${st.bag.length}/${st.dimensionBox ? '無上限' : SLOTS} 格　·　按 <span class="pc-kbd" data-key-label="gear">${keyText('gear')}</span> 打開裝備欄</div>${moneyHTML(st.money)}<button class="pc-close" data-act="close">關閉 <span class="pc-kbd" data-key-label="bag">${keyText('bag')}</span></button></div>
      ${tabs()}<div class="pc-bagdrop" data-drop="bag"><div class="pc-grid">${bagCells(bagTab)}</div></div><div class="pc-detail">${detail()}</div>${discard && st.bag[discard.i] ? discardHTML() : ''}`;
  }
  function abilityView() {
    const p = st.progress, level = levelOf(p.xp), available = freePoints(p);
    return `<div class="pc-head"><h2>冒險者能力</h2><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">${keyText('abilities')}</span></button></div>
      <div class="pc-level"><b>Lv. ${level}</b><span>${level === 100 ? '等級已滿' : `經驗 ${p.xp - levelXP(level)}／${levelXP(level + 1) - levelXP(level)}`}</span><strong>可分配 ${available} 點</strong></div>
      <div class="pc-abilities">${Object.entries(ABILITIES).map(([key, [name, help]]) =>
        `<div><span><strong>${name} <small>${key}</small></strong><small>${help}</small></span><b>${p.alloc[key]}</b><button class="pc-btn" data-ability="${key}" aria-label="增加${name}" ${available ? '' : 'disabled'}>＋</button></div>`).join('')}</div>
      <button class="pc-btn alt" data-respec ${st.money >= resetCost() && Object.values(p.alloc).some(Boolean) ? '' : 'disabled'}>重製點數・${moneyText(resetCost())}</button>`;
  }
  panel.addEventListener('click', (event) => {
    if (mode === 'gear' && event.target.closest('[data-open-abilities]')) { open('abilities'); return; }
    if (mode !== 'abilities') return;
    const key = event.target.closest('[data-ability]')?.dataset.ability;
    if (key && Object.hasOwn(ABILITIES, key) && freePoints(st.progress) > 0) {
      st.progress.alloc[key]++;
    } else if (event.target.closest('[data-respec]') && st.money >= resetCost() && Object.values(st.progress.alloc).some(Boolean)) {
      if (!window.confirm(`花費 ${moneyText(resetCost())} 重製所有已分配點數？`)) return;
      st.money -= resetCost();
      st.progress = cleanProgress({ xp: st.progress.xp });
      st.hp = Math.min(st.hp, maxHP());
      focus = Math.min(focus, maxFocus());
    } else return;
    commit();
    renderFocus();
  });
  function gearView() {
    const s = stats(), plus = (k) => s[k] - BASE[k] ? `<span class="plus">(+${s[k] - BASE[k]})</span>` : '';
    const slot = ([k, label], col, row) => { const g = st.gear[k], it = g && ITEMS[g.id]; return `<div class="pc-gslot ${it ? 'full' : ''}" style="grid-column:${col};grid-row:${row}" data-gear="${k}" title="${it ? `${it.name}${g.q && g.q !== '標準' ? `（${g.q}）` : ''}　${statLine(g.id, g.q)}（雙擊卸下）` : label + '（空）'}">${it ? iconSVG(it) : ''}<span class="lab">${label}</span></div>`; };
    const w = gid('weapon') && ITEMS[gid('weapon')];
    const left = GEAR.slice(0, 4).map((g, r) => slot(g, 1, r + 1)).join(''), right = GEAR.slice(4).map((g, r) => slot(g, 3, r + 1)).join('');
    return `<div class="pc-head"><h2>裝備</h2><div class="pc-say">雙擊背包物品或拖到對應的格子就能裝備；雙擊或拖回背包可卸下。</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd" data-key-label="gear">${keyText('gear')}</span></button></div>
      <div class="pc-cols gear"><div class="pc-gearpaper"><p class="pc-sub">裝備欄</p>
        <div class="pc-doll">${left}<div class="pc-portrait"><img src="${portraits.hero || ''}" alt="主角" draggable="false"></div>${right}</div></div>
        <div class="pc-stats"><p class="pc-sub">冒險者能力值</p>
          <div class="r"><span>角色等級</span><b>Lv. ${levelOf(st.progress.xp)}</b></div>
          <button class="pc-btn alt" data-open-abilities>分配能力點數（${freePoints(st.progress)}）</button>
          <div class="r"><span>冒險者</span><b>${st.guild.reg ? `${st.guild.name}（等級 ${rankOf(st.guild.pts)}）` : '尚未登記'}</b></div>
          <div class="r"><span>HP</span><b>${st.hp} / ${s.hp}${plus('hp')}</b></div>
          <div class="r"><span>攻擊</span><b>${s.atk}${plus('atk')}</b></div>
          <div class="r"><span>防禦</span><b>${s.def}${plus('def')}</b></div>
          <div class="r"><span>魔力</span><b>${s.mag}${plus('mag')}</b></div>
          ${s.fireResist ? `<div class="r"><span>火屬性抗性</span><b>${Math.round(s.fireResist * 100)}%</b></div>` : ''}
          <div class="r"><span>武器</span><b>${w ? w.name + (w.ranged ? '（遠程）' : w.magic ? '（魔法）' : '') : '空手'}</b></div>
          <div class="r"><span>擊倒魔物</span><b>${st.kills}</b></div>
          <div class="r"><span>錢包</span><b>${moneyHTML(st.money)}</b></div>
        </div>
        <div class="pc-gearbag"><p class="pc-sub">背包</p>${tabs()}<div class="pc-bagdrop" data-drop="bag"><div class="pc-grid">${bagCells(bagTab)}</div></div><div class="pc-detail">${detail()}</div>${discard ? discardHTML() : ''}</div>
      </div>`;
  }
  function boardView() {
    refreshBoard();
    const g = st.guild, active = guildSlotCount();
    const card = g.reg ? `<div class="pc-card"><div class="rk">${rankOf(g.pts)}</div><div><b>冒險者卡片　${g.name}</b><br>完成委託 ${g.pts} 件　·　進行中 ${active}/${BOARD.maxActive}</div></div>`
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
    const today = st.board.list.filter((q) => st.quests[q.id]?.s === 'active' ||
      (meetsQuestRank(q, rankOf(g.pts)) && (q.tpl !== 'slime' || !slimeQuest())));
    const older = guildActives().filter((q) => !today.some((p) => p.id === q.def.id)).map((q) => q.def);
    return `<div class="pc-head"><h2>任務公佈欄</h2><div class="pc-say">第 ${st.clock.day} 天的委託　·　每天 0:00 換新　·　討伐、採集、勞動、文書處理、調查</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">E</span></button></div>
      ${card}<div class="pc-board">${[...today, ...older].map((d, i) => {
        const q = st.quests[d.id], [a, b] = q ? progress(q) : [0, 1];
        let act;
        if (q && q.s === 'active') act = a >= b ? `<span class="st">可以回報了！到櫃台找艾琳</span>` : `<span class="st">進行中 ${a}/${b}</span><button class="pc-btn alt" data-act="drop" data-q="${d.id}">放棄</button>`;
        else if (q && q.s === 'done') act = `<span class="st">已完成 ✔</span>`;
        else act = `<span></span><button class="pc-btn" data-act="take" data-q="${d.id}" ${!g.reg || (active >= BOARD.maxActive && !tutorialPosting(d)) ? 'disabled' : ''}>接受委託</button>`;
        const look = noteLook(d.id);
        return `<div class="pc-note ${look.cls} ${d.boss ? 'boss' : ''} ${q && q.s === 'done' ? 'done' : ''}" style="${look.style}">${d.boss ? '<div class="seal" title="高危險委託">危</div>' : ''}<span class="pc-tag" style="background:${QTYPE[d.type]}">${d.type}</span>${d.day !== st.clock.day ? `<span class="pc-tag" style="background:#8a7a6a">第 ${d.day} 天</span>` : ''}
          ${questRank(d) ? `<span class="danger">${d.boss ? '⚠ 高危險・' : ''}${questRank(d)} 級以上</span>` : ''}<h3>${d.title}</h3><div class="cl">委託人：${d.client}</div><p>${d.desc}</p>
          <div class="rw">報酬：${moneyHTML(d.reward.money)}${(d.reward.items || []).map((id) => `＋${ITEMS[id].name}`).join('')}</div><div class="act">${act}</div></div>`;
      }).join('')}</div>`;
  }
  const npcProfiles = {
    erin: { name:'艾琳', personality:'親切細心、穩重，偶爾俏皮', habit:'思考時用筆輕敲下巴', likes:'蜂蜜餅乾、花茶、漂亮的文具', dislikes:'帳目不符、不守時、逞強' },
    rosanna: { name:'露珊娜', personality:'內向怕生，熟悉後會撒嬌和開玩笑', habit:'緊張時捏裙襬，在抽屜藏青草', likes:'新鮮牧草、花草、甜食', dislikes:'雷聲、苦味、毛髮濕掉、突然被摸耳朵' },
    weapon: { name:'德坎', personality:'豪爽直率，講究鍛造品質', habit:'聽敲擊聲檢查刀刃', likes:'好鋼料、炭烤肉串', dislikes:'偷工減料、沒保養的武器' },
    food: { name:'瑪芮', personality:'熱心健談、愛操心', habit:'總會多烤一小籃麵包', likes:'新鮮蘋果、一起吃飯', dislikes:'浪費食物、空腹出遠門' },
    stone: { name:'賽洛斐爾', personality:'冷靜斯文，對研磨精度要求高', habit:'用同一角度檢查每面晶石', likes:'高純度魔石、研究筆記', dislikes:'砂痕、混放的礦石' },
    tailor: { name:'妮珂', personality:'活潑手巧，擅長搭配布料', habit:'量尺寸時會用耳朵夾住裁縫粉筆', likes:'柔軟布料、花紋緞帶', dislikes:'剪歪的布、打結的線' },
  };
  const heartsOf = (id) => st.residents[id].points / 100;
  const heartsHTML = (id) => `<span class="pc-hearts pc-heart-grid" aria-label="${heartsOf(id)}／10">${Array.from({length:10},(_,i)=>`<i style="--heart:${Math.min(100,Math.max(0,st.residents[id].points-i*100))}%">♥</i>`).join('')}</span>`;
  // 回傳實際增加的點數（好感已滿時為 0），呼叫端據此決定要不要冒好感愛心
  const residentGain = (id,n) => {
    const r=st.residents[id], before=r.points;
    r.points=Math.min(1000,Math.max(0,r.points+n));
    return r.points-before;
  };
  // 回報類的好感（探索、店家委託、好感劇情）：真的有加分才在那位居民頭頂冒愛心
  const affinityReward = (id,n) => { const gained=residentGain(id,n); if (gained>0) world.emote?.(id,'affinity',1.5); return gained; };
  const jobText = shopJobText;
  const shopPay = () => 8000 + rankIdx(rankOf(st.guild.pts)) * 1400;
  const shopJobs = createShopJobs({
    state: st,
    here: () => insideShop(),
    open: (shop) => shopOpen(shop),
    shopHours: (shop) => shopHours(shop),
    now: worldMin,
    tier: () => rankIdx(rankOf(st.guild.pts)),
    save: () => save(st),
    reward: (shop, excellent) => {
      st.money += shopPay();
      addXP(55);
      affinityReward(shop, excellent ? 12 : 8);
      commit();
    },
  });
  let shopJobUnmount = null;
  function openShopJob(shop, id) {
    open('shopjob', shop);
    if (mode !== 'shopjob') return;
    panel.dataset.job = id;
    panel.innerHTML = `<header class="pc-head"><h2>${shopJobs.title(id)}</h2><button class="pc-close" data-act="close">${t('關閉')}</button></header>`;
    shopJobUnmount = shopJobs.mount(panel, shop, id);
  }
  function shopJobTalk(shop) {
    const pending = shopJobs.list(shop);
    const choices = pending.map(id => [`${shopJobs.title(id)} · ${shopJobs.status(id)}`, () => {
      const job = st.shopJobs[id];
      if (job.stage === 'ready') {
        const pay = shopPay();
        if (!shopJobs.report(shop, id)) return null;
        return [residentLine(shop, shopJobs.result(shop, id, job)), SYS(`${t('任務完成')} · ${moneyText(pay)} · XP +55`)];
      }
      if (job.stage === 'failed' && shopJobs.retry(shop, id)) return [residentLine(shop, shopJobs.result(shop, id, job)), residentLine(shop, shopJobs.speech(id)), SYS(shopJobs.status(id))];
      return [SYS(shopJobs.status(id))];
    }]);
    for (const id of shopJobs.offers(shop)) {
      if (pending.includes(id) || st.shopJobs[id]?.paid === st.clock.day || !shopJobs.hours(shop, id)) continue;
      choices.push([`${shopJobs.title(id)} · ${moneyText(shopPay())}`, () => {
        if (!shopJobs.begin(shop, id)) return null;
        return [residentLine(shop, shopJobs.speech(id)), SYS(shopJobs.status(id))];
      }]);
    }
    choices.push([t('稍後再說'), () => null]);
    return [residentLine(shop, jobText('店家委託|Shop jobs|店の依頼'), { choices })];
  }
  const residentChat = (id) => {
    const r=st.residents[id];
    if(r.chatDay===st.clock.day)return;
    r.chatDay=st.clock.day;
    residentGain(id,3);
    const item=Object.keys(RESIDENTS[id].gifts).find(item=>ITEMS[item]&&!r.known[item]);
    save(st);
    return item;
  };
  const residentWork = (id, points=10) => {
    const r=st.residents[id];
    if(r.workDay!==st.clock.day){r.workDay=st.clock.day;r.work=0;}
    const n=Math.min(points,30-r.work);
    r.work+=n;
    residentGain(id,n);
  };
  const journalGroups = { npc: '人物', monster: '魔物', plant: '植物', item: '道具', magic: '魔法' };
  const journalData = { npc: npcProfiles, magic: SPELLS, monster: { ...FOES, ...BOSS_DEF }, plant: { moonHerb: ITEMS.moonHerb },
    item: Object.fromEntries(Object.entries(ITEMS).filter(([id]) => id !== 'moonHerb')) };
  let journalTab = 'monster', journalIndex = 0;
  const known = (cat, id) => cat === 'npc' ? true : cat === 'magic' ? learned(st.magic, id) : (cat === 'monster' ? st.journal.monster : st.journal.item)[id] === true;
  const monsterArt = {
    blue: ['slime_blue'], teal: ['slime_teal'], metal: ['slime_metal'], spirit: ['spirit_front'],
    baby: ['baby'], bear: ['bear_calm', 'bear_rage'], king: ['journal_king'], spider: ['spider'],
  };
  const monsterNotes = {
    blue: { danger: '低', area: '風鈴鎮周邊草地', habitat: '森林、草原及河湖邊', desc: '最常見的史萊姆，靠吸收水分維持身體。黏液會拖慢腳步。' },
    teal: { danger: '中', area: '東邊月光草原、風之祠及迷夢森林', habitat: '潮濕林地與草原', desc: '藍綠色凝膠會分泌酸液，接觸時會腐蝕皮膚與裝備。' },
    metal: { danger: '中至高', area: '西邊森林風之祠', habitat: '潮濕洞窟與礦脈周邊', desc: '吸收金屬後形成鏡面外皮，會發射帶毒的水銀彈。' },
    spirit: { danger: '低', area: '風鈴鎮廣場噴泉附近', habitat: '森林、花田、山丘與風口', desc: '風元素凝成的小精靈，喜愛花香和清脆聲響，常成對或成群嬉戲。' },
    baby: { danger: 'C 級', area: '甲蟲平原', habitat: '溫暖森林、丘陵及農地周邊', desc: '圓滾滾的小甲蟲會把有機廢棄物和泥土揉成臭彈，受侵擾時便投彈反擊。' },
    bear: { habitat: '森林', desc: '平常嗜睡而溫和，遭驚擾便膨大暴走，以利爪和土彈攻擊。熟睡時較容易受傷。' },
    king: { habitat: '溫暖森林、丘陵及農地周邊', desc: '糞甲蟲寶群體的首領，背負加農炮台，連發火土糞彈並附加惡臭。' },
    spider: { habitat: '高濕度洞窟與帶電迷宮深處', desc: '在迷宮深處築巢，以帶電蛛網封鎖通道，困住入侵者再進攻。' },
  };
  const silhouettes = new Map();
  function silhouette(src) {
    if (!silhouettes.has(src)) {
      silhouettes.set(src, (async () => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const width = image.naturalWidth || 48, height = image.naturalHeight || 48;
        const scale = 360 / Math.max(width, height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return canvas.toDataURL();
      })());
    }
    return silhouettes.get(src);
  }
  function renderJournalSilhouettes() {
    if (journalTab === 'magic' || journalTab === 'npc') return;
    const [id, entry] = Object.entries(journalData[journalTab])[journalIndex];
    if (known(journalTab, id)) return;
    const sources = journalTab === 'monster' ? monsterArt[id].map((name) => `./assets/${name}.png`) :
      [`data:image/svg+xml,${encodeURIComponent(iconSVG(entry).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" '))}`];
    panel.querySelectorAll('.pc-journal-page figure img').forEach((image, i) => {
      silhouette(sources[i]).then((url) => { if (image.isConnected) image.src = url; })
        .catch(() => silhouettes.delete(sources[i]));
    });
  }
  const npcPortrait = (id) => portraits[id] || portraits['shop_' + id];
  const journalThumb = (cat, id, entry) => {
    if (!known(cat, id)) return '<span aria-hidden="true">？</span>';
    if (cat === 'npc') return `<img src="${npcPortrait(id)}" alt="">`;
    if (cat === 'monster') return `<img src="./assets/journal_thumb_${id}.png" alt="">`;
    return cat === 'magic' ? spellIcon(id) : iconSVG(entry);
  };
  const discoveredBy = (id) => {
    const keys = st.magic.combinations.filter((key) => findRecipe(...key.split(/[+>]/))?.id === id);
    return keys.length ? keys.map((key) => key.split(/[+>]/).map(researchName).join(key.includes('>') ? ' → ' : ' ＋ ')).join('；')
      : '沒有已保存的首次研究組合';
  };
  function journalView() {
    const list = Object.entries(journalData[journalTab]);
    const [id, entry] = list[journalIndex] || list[0];
    const unlocked = known(journalTab, id), monster = journalTab === 'monster';
    const art = journalTab === 'npc' ? `<img src="${npcPortrait(id)}" alt="${entry.name}">` : journalTab === 'magic' ? (unlocked ? researchGlyph('s:' + id) : '<span class="pc-runknown" aria-hidden="true">？</span>') : unlocked && !monster ? iconSVG(entry) : (monster ? monsterArt[id] : [null]).map((name, i) =>
      unlocked ? `<img src="./assets/${name}.png" alt="${entry.name}${id === 'bear' ? (i ? '（暴走）' : '（熟睡）') : ''}" draggable="false">` :
        '<img alt="未解鎖" draggable="false">').join('');
    const note = monster ? monsterNotes[id] : null;
    const weakness = monster && (entry.weakTo ||
      Object.keys(MAGIC.counters).find((element) => MAGIC.counters[element] === entry.element &&
        elementMul(element, entry.element) > 1));
    const fields = journalTab === 'npc' ? [
      ['種族',RESIDENTS[id].race],['職業',RESIDENTS[id].job],['好感度',heartsHTML(id)],
      ['關係',relationStage(st.residents[id].points)],['今日贈禮',st.residents[id].giftDay===st.clock.day?'已贈送':'尚未贈送'],
      ['個性', entry.personality], ['習慣', entry.habit],
      ...Object.entries(GIFT).map(([kind,[title]])=>[title,Object.entries(st.residents[id].known).filter(([item,value])=>ITEMS[item]&&value===kind).map(([item])=>ITEMS[item].name).join('、')||'尚未發現']),
    ] : journalTab === 'magic' ? [['施法', spellDetails(id)], ['研究組合', discoveredBy(id)]] : monster ? [
      ['屬性', entry.element], ['危險等級', note.danger || entry.rank + ' 級'],
      ['活動區域', ['baby','king','spider'].includes(id) ? '本版本暫停出現' : `${note.area || entry.area}（棲息：${note.habitat}）`],
      ['弱點', weakness ? weakness + '屬性' : '目前無屬性弱點'],
      ['攻擊', entry.shot || [...(entry.ai?.melee.map((a) => a.name) || []),
        ...(entry.ai?.ranged.attacks.map((a) => ({ dirt: '土彈', barrage: '火土糞彈', spit: '電網', field: '雷網領域' })[a]) || [])].join('、')],
      ['掉落', entry.drops.map(([k]) => ITEMS[k].name).join('、')],
    ] : journalTab === 'plant' ? [
      ['圖鑑編號', 'No. 027'], ['英文名稱', 'Moondew Mint'], ['分類', '魔法草本植物'], ['屬性', '草木（輔助系）'],
      ['稀有度', '★★☆☆☆（常見～稍稀有）'], ['生長環境', '涼爽潮濕、月光充足的林地、溪畔或溫室'], ['採收時期', '滿月前後的月夜'],
      ['外觀', '帶微光的葉片、淡紫白色花朵與凝結的魔力露珠'],
      ['用途', '製作魔力穩定劑、調製舒緩茶飲、安撫草木系魔物'],
      ['採集位置', '風鈴鎮東邊的月光草原'], ['加工品', Object.keys(MINT_PRODUCTS).map((k) => ITEMS[k].name).join('、')],
    ] : [
      ['分類', TYPE_NAME[entry.type] || (id === 'dimensionBox' ? '空間系魔法道具' : '其他')],
      ['使用', id === 'dimensionBox' ? '於魔石店購買後自動綁定' : entry.slot ? SLOT_NAME[entry.slot] : entry.type === 'food' ? '食用' : null],
      ['數值', statTxt(entry) || (entry.effects?.stamina ? `體力 +${entry.effects?.stamina}` : null)], ['獲得方式', [
        Object.values(SHOPS).some((shop) => shop.stock.includes(id)) && '商店購買',
        RECIPES.some((r) => r.product === id) && '工作區製作',
        Object.values(journalData.monster).some((f) => f.drops.some(([k]) => k === id)) && '魔物掉落',
      ].filter(Boolean).join('、')], ['稀有度', null],
    ];
    const description = note?.desc || entry.desc || entry.lore || entry.research?.note;
    return `<div class="pc-journal"><div class="pc-head"><h2>冒險者圖鑑</h2><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">${keyText('journal')}</span></button></div>
      <nav class="pc-tabs">${Object.entries(journalGroups).map(([k,v]) => `<button class="pc-tab ${k === journalTab ? 'on' : ''}" data-journal-tab="${k}">${v}</button>`).join('')}</nav>
      <p>${journalGroups[journalTab]}　${list.filter(([k]) => known(journalTab, k)).length}／${list.length}</p>
      <div class="pc-journal-spread"><div class="pc-journal-list">${list.map(([k,v], i) => `<button class="pc-btn alt" aria-pressed="${i === journalIndex}"><span class="pc-jthumb">${journalThumb(journalTab,k,v)}</span><span>${known(journalTab,k) ? v.name : '？？？'}</span></button>`).join('')}</div>
      <div class="pc-journal-spine" aria-hidden="true"></div><article class="pc-journal-page"><figure class="${monster ? 'monster' : ''}">${art}</figure>
        <h3>${unlocked ? entry.name : '？？？'}</h3>${unlocked ? `${description ? `<p>${description}</p>` : ''}<dl>${fields.filter(([, v]) => v).map(([k,v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}</article></div></div>`;
  }
  panel.addEventListener('click', (e) => {
    if (mode !== 'journal') return;
    const tab = e.target.closest('[data-journal-tab]'), row = e.target.closest('.pc-journal-list button');
    if (tab) { journalTab = tab.dataset.journalTab; journalIndex = 0; render(); }
    else if (row) {
      const list = row.parentElement, top = list.scrollTop;
      journalIndex = Array.from(list.children).indexOf(row);
      render();
      panel.querySelector('.pc-journal-list').scrollTop = top;
    }
  });
  function render() {
    if (mode === 'journal') {
      panel.innerHTML = journalView();
      renderJournalSilhouettes();
    }
    else if (mode === 'research') {
      panel.innerHTML = researchView();
      panel.querySelector('[data-r-discovery]')?.showModal();
    }
    else if (mode === 'craft') renderCraft();
    else if (mode === 'shop') panel.innerHTML = shopView(); else if (mode === 'bag') panel.innerHTML = bagView();
    else if (mode === 'gift') panel.innerHTML = giftView();
    else if (mode === 'touch-magic') panel.innerHTML = `<div class="pc-head"><h2>技能</h2><button class="pc-close" data-act="close">關閉</button></div><div class="pc-touch-spells">${Object.keys(SPELLS).filter(id=>learned(st.magic,id)).map(id=>`<button class="pc-btn alt" data-touch-spell="${id}">${spellIcon(id)}${SPELLS[id].name}</button>`).join('') || '<p>尚未習得技能。</p>'}</div>`;
    else if (mode === 'abilities') panel.innerHTML = abilityView();
    else if (mode === 'register') panel.innerHTML = registerView();
    else if (mode === 'chapter') panel.innerHTML = '<div class="pc-chapter-finish" role="status"><h2>第一章　來自異鄉的旅人</h2><p>已完成</p><p>歡迎來到風鈴鎮。</p></div>';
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
    refreshBoard();
    const d = st.board.list.find((p) => p.id === id); if (!d) return;
    if (st.quests[id] || (d.once && st.done[d.tpl])) return;
    if (!st.guild.reg) return toast('請先到櫃台登記成為冒險者');
    if (guildSlotCount() >= BOARD.maxActive && !tutorialPosting(d)) return toast(`同時最多只能接 ${BOARD.maxActive} 個委託`);
    if (!meetsQuestRank(d, rankOf(st.guild.pts))) return toast(`需要冒險者等級 ${questRank(d)} 以上（目前 ${rankOf(st.guild.pts)}）`);
    if (d.tpl === 'slime' && slimeQuest()) return;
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
    if (st.quests[d.id] !== q || q.s !== 'active') return null;
    if (d.goal.item) remove(d.goal.item, d.goal.n);
    grantRewards(d);
    const r0 = rankOf(st.guild.pts); st.guild.pts++; const r1 = rankOf(st.guild.pts);
    st.done[d.tpl] = (st.done[d.tpl] || 0) + 1;
    st.claimed[d.tpl] = st.clock.day;
    if (st.board) st.board.list = st.board.list.filter((q) => q.id !== d.id && q.tpl !== d.tpl);
    delete st.quests[d.id];
    recordPossessions(st); save(st); hud(); syncWorld();
    story.signal('report', d.tpl);
    return r1 !== r0 ? r1 : null;
  };

  // ---- 文字 RPG 對話 --------------------------------------------------------------------------------------------------
  // page：{ who: 'erin' | 'hero' | 'sys', text, choices?: [[label, fn]], input?: { value, ok(v) } }；fn 回傳新的 pages 或 null（結束）
  const NAMES = { erin: '櫃台 艾琳', hero: () => st.guild.name || '我', sys: '' };
  let talk = null, typing = null;
  const talkEl = $('pc-talk'), txtEl = $('pc-txt'), chEl = $('pc-ch'), porEl = $('pc-por'), whoEl = $('pc-who'), moreEl = $('pc-more');
  const sayTo = (pages, sticky = false, staff = talk?.staff) => { if (!pages || !pages.length) return endTalk(); if (mode && mode !== 'talk') close(); stopCharge(); cancelAim(true); talk = { pages, i: 0, sticky: sticky || !!talk?.sticky || Boolean(staff?.street), staged: !!talk?.staged || pages.some(page=>page.scene), staff }; mode = 'talk'; talkEl.classList.add('open'); dispatchEvent(new Event('blur')); prompt.style.opacity = 0; showPage(); };
  let talkDone = null;                                             // 劇情對話結束時的回呼（一段對話只呼叫一次）
  const endTalk = () => { if(stagingPage){stagingPage=false;director.stop();} world.stageReset?.(); const bear=bosses.find(x=>x.kind==='bear');if(bear?.parts?.calm){bear.parts.calm.visible=bear.state==='calm';bear.parts.rage.visible=bear.state!=='calm';} talk = null; clearInterval(typing); typing = null; chEl.replaceChildren(); talkEl.classList.remove('open'); if (mode === 'talk') mode = null; const f = talkDone; talkDone = null; f?.(); };
  let stagingPage = false;
  function showPage() {
    const p=talk.pages[talk.i];
    if(p.scene){
      const steps=typeof p.scene==='function'?p.scene():p.scene;
      stagingPage=true;talkEl.classList.remove('open');
      const owner=talk;
      if(director.run(steps,()=>{
        stagingPage=false;
        if(talk===owner){talkEl.classList.add('open');drawTalkPage();}
      }))return;
      stagingPage=false;talkEl.classList.add('open');
    }
    drawTalkPage();
  }
  function drawTalkPage() {
    const p = talk.pages[talk.i]; clearInterval(typing);
    const who = p.who || 'erin', name = typeof NAMES[who] === 'function' ? NAMES[who]() : NAMES[who];
    porEl.className = 'por' + (who === 'sys' ? ' none' : ''); porEl.innerHTML = who === 'sys' ? '' : `<img src="${portraits[who] || ''}" alt="">`;
    whoEl.style.display = name ? '' : 'none'; whoEl.toggleAttribute('data-no-i18n', who === 'hero' && !!st.guild.name); whoEl.textContent = name; whoEl.style.background = who === 'hero' ? 'var(--lilac)' : 'var(--teal)';
    txtEl.className = 'txt' + (who === 'sys' ? ' sys' : ''); chEl.innerHTML = ''; moreEl.style.display = 'none';
    const full = p.text.split('\n').map(t).join('\n'); let k = 0; txtEl.textContent = '';
    const finish = () => { clearInterval(typing); typing = null; txtEl.textContent = full; afterType(p); };
    talk.finish = finish;
    typing = setInterval(() => { k += 2; txtEl.textContent = full.slice(0, k); if (k >= full.length) finish(); }, 28);
  }
  function afterType(p) {
    p.onRead?.();
    if (p.choices) {
      chEl.innerHTML = p.choices.map(([label], i) => `<button data-c="${i}"><b>${i + 1}.</b>${t(label)}</button>`).join('');
    } else if (p.input) {
      chEl.innerHTML = `<div class="inp"><input id="pc-inp" maxlength="12" value="${p.input.value || ''}" placeholder="${p.input.placeholder || ''}"><button class="pc-btn" data-ok="1">決定</button></div>`;
      const inp = chEl.querySelector('#pc-inp'); inp.focus(); inp.select();
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submitInput(); });
    } else moreEl.style.display = '';
  }
  const choose = (i) => { const p = talk && talk.pages[talk.i]; if (!p || !p.choices || !p.choices[i]) return; sayTo(p.choices[i][1]()); };
  const submitInput = () => { const p = talk && talk.pages[talk.i]; const v = chEl.querySelector('#pc-inp')?.value.trim(); if (!v) return; sayTo(p.input.ok(v)); };
  const advance = () => {
    if (!talk || stagingPage) return; const p = talk.pages[talk.i];
    if (typing) { talk.finish(); return; }
    if (p.choices || p.input) return;
    if (p.then) { sayTo(p.then()); return; }
    talk.i++; if (talk.i >= talk.pages.length) endTalk(); else showPage();
  };
  talkEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) { choose(+b.dataset.c); return; } if (e.target.closest('[data-ok]')) { submitInput(); return; } if (!e.target.closest('input')) advance(); });

  const E = (text) => ({ who: 'erin', text }), ME = (text) => ({ who: 'hero', text }), SYS = (text, extra) => ({ who: 'sys', text, ...extra });
  // 艾琳的對話樹
  const erinMenu = (greet = null) => {
    const ready = guildActives().filter(isReady), toCheckIn = guildActives().filter((q) => q.def.goal.docs && !q.checkin && !isReady(q));
    const ch = [];
    if (!st.guild.reg && st.story.legacy) ch.push(['我想登記成為冒險者', registerTalk]);   // 新角色由主線「新的身分」登記
    ch.push(['聊天',()=>residentChatPages('erin')]);
    if (ready.length) ch.push([`回報任務（${ready.length} 件）`, reportTalk]);
    if (toCheckIn.length) ch.push(['我來報到，做帳簿整理的工作', () => checkInTalk(toCheckIn[0])]);
    ch.push(['有什麼工作嗎？', () => [E('委託都貼在右邊的公佈欄上喔！分成五種：討伐、採集、勞動、文書處理和調查。'), E('討伐就是打倒魔物；採集是收集指定的素材；勞動是幫忙出力氣；文書處理要坐下來算帳；調查則是去現場找線索。'),
      E('公佈欄每天半夜 0 點會換上新的委託，數量和報酬每天都不一樣。接下的委託就算過了一天也還算數，不用急～'),
      E(`帳簿整理的工作要先到我這裡報到，我會把帳簿和魔導計算機擺到大廳左邊的桌上。`),
      { ...E(`公會的營業時間是 ${hhmm(GUILD_OPEN)} 到 ${hhmm(GUILD_CLOSE)}。一次最多接 ${BOARD.maxActive} 件，完成後回櫃台找我回報就能領報酬～`), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    if (st.guild.reg) ch.push(['看看我的冒險者卡片', () => [{ ...E(`${st.guild.name}，冒險者等級 ${rankOf(st.guild.pts)}，目前完成了 ${st.guild.pts} 件委託。${nextRankText()}`), then: () => erinMenu('還有什麼事嗎？') }]]);
    ch.push(['錢要怎麼換算？', () => [E('這個國家的錢有三種：銅幣、銀幣和金幣。'), E('100 枚銅幣可以換 1 枚銀幣，100 枚銀幣可以換 1 枚金幣。'), { ...E('一個麵包大約 80 銅幣，一把好的鐵劍要 1 金幣 60 銀幣。委託的報酬也是用這三種錢支付喔！'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['廣場上那些飄來飄去的是？', () => [E('那是小型風精靈，由風元素凝聚而成的小生命，大概只有手掌那麼大。'), E('牠們喜歡花香、清晨的微風，還有會發出清脆聲響的東西，像是風鈴。個性活潑又好奇，很少主動攻擊人……'), E('不過被打擾的話會吹起一陣怪風惡作劇，要小心喔。擊退牠們時偶爾會留下風靈羽、花香凝露，運氣好還有稀有的風之結晶！'), { ...E('最近廣場上的特別調皮，鎮長好像也在擔心，公佈欄上有相關的調查委託。'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['史萊姆是什麼樣的魔物？', () => [E('史萊姆族是由高含水凝膠構成的柔軟魔物，屬性是水。會依環境吸收的物質改變顏色、性質和攻擊方式。'),
      E('最常見的是「藍色史萊姆」，會射出黏液水彈，被打中腳會被黏住、走不快。東邊草原多是「藍綠色史萊姆」，會噴有腐蝕性的酸液彈。'),
      E('西邊森林偶爾會出現吸收了金屬的「白鐵色史萊姆」，牠的水銀彈有毒，被打中會中毒一陣子，要特別小心！'),
      E('牠們領地意識不強，但受驚或感到威脅時會主動攻擊。看到頭上冒出「！」就是要出手了，趕快移動或按 Shift 衝刺閃開～'),
      { ...E('打倒後可以拿到史萊姆凝膠、酸性膠液，運氣好還有稀有的金屬凝膠，魔石店都會收購喔。'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
    ch.push(['這裡是什麼地方？', () => [E('這裡是「風鈴鎮」的冒險者公會！小鎮中央有水晶噴泉和市集，東邊是長滿月露薄荷的草原，西邊的森林裡還有一座古老的風之祠。'), { ...E('北邊那條路一直走下去，就能看到王都的城堡喔。'), then: () => erinMenu('還有什麼想問的嗎？') }]]);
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
    if (story.main()?.id !== 'MS01_07' || !ready.some((q) => q.def.tpl === 'slime')) {
      pages.push({ ...E('還有其他事嗎？'), then: () => erinMenu('還有什麼事嗎？') });
    }
    return pages;
  };
  // 帳簿整理：先報到，艾琳把帳簿和魔導計算機放到大廳左邊的桌上
  const checkInTalk = (q) => [ME('我是來做帳簿整理的！'), E(`啊，是接了「${q.def.title}」的${st.guild.name}吧？謝謝你來幫忙～`),
    E(`今天要核對的帳目有 ${q.def.goal.docs} 筆。我把帳簿和魔導計算機放在大廳左邊那張桌子上了。`),
    E('算好之後，用筆把答案一個字一個字寫在帳簿的格子裡，寫錯了可以擦掉重寫喔。'),
    { ...E('全部寫完按「交給艾琳檢查」，再回來跟我回報就可以了！'), then: () => { q.checkin = true; save(st); syncWorld(); hud(); return [SYS('（左邊桌上出現了帳簿和計算機）')]; } }];

  // ---- 開關介面 -----------------------------------------------------------------------------------------------------
  const open = (m, key = null) => { if (sleeping || dying) return; if (mode === 'shopjob') close(); stopCharge(); cancelAim(true); endTalk(); discardCraft(); if ((m === 'bag' || m === 'gear') && deliverMailbox()) save(st); mode = m; shopKey = key; selected = -1; discard = null; if (m === 'gear') bagTab = 'all'; panel.scrollTop = 0; sellSel = {}; veil.classList.add('open'); veil.classList.toggle('shop', m === 'shop' || m === 'craft'); veil.classList.toggle('research', m === 'research'); dispatchEvent(new Event('blur')); render(); };
  const close = () => { clearItemDrag(); if (mode === 'research') {
    endResearchDrag(); researchDesk = []; researchSelected = null; researchRecent = []; discovery = null; researchResult = null;
  } shopJobUnmount?.(); shopJobUnmount = null; delete panel.dataset.job; discardCraft(); if (mode === 'talk') { endTalk(); return; } if (mode === 'death') safeUntil = Math.max(safeUntil, clock + DEATH.safeSeconds); mode = null; binding = null; ledger = null; towel = null; cook = null; discard = null; veil.classList.remove('open', 'shop', 'research'); panel.innerHTML = ''; };

  panel.addEventListener('click', (e) => {
    if (justDragged) return;
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') close();
    else if (act === 'quest-track') { trackedExploration=b.dataset.quest; close(); }
    else if (act === 'log-tab') { logTab = b.dataset.tab; render(); }
    else if (act === 'story-track') { story.setTrack(!st.story.track); render(); }
    else if (act === 'buy') buy(b.dataset.id);
    else if (act === 'sell') sell(b.dataset.id);
    else if (act === 'use') useAt(+b.dataset.i);
    else if (act === 'tab') { bagTab = b.dataset.tab; selected = -1; discard = null; render(); }
    else if (act === 'pick') {
      selected = +b.dataset.i; discard = null;
      panel.querySelector('.pc-slot.sel')?.classList.remove('sel');
      b.classList.add('sel');
      panel.querySelector('.pc-detail').innerHTML = detail();
      panel.querySelector('.pc-discard')?.remove();
    }
    else if (act === 'hot') hotAssign(b.dataset.id);
    else if (act === 'discard') { const reason = discardReason(st.bag[+b.dataset.i]); if (reason) toast(reason); else { discard = { i: +b.dataset.i, n: 0 }; reRender(); } }
    else if (act === 'take') takeQuest(b.dataset.q);
    else if (act === 'drop') dropQuest(b.dataset.q);
  });
  // 丟棄視窗的按鈕
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dc]'); if (!b || !['bag', 'gear'].includes(mode) || !discard) return;
    e.stopPropagation();
    const e2 = st.bag[discard.i], k = b.dataset.dc, inp = panel.querySelector('[data-dc-n]');
    if (justDragged) return;
    if (!e2 || (discard.entry && e2 !== discard.entry) || k === 'cancel') { discard = null; reRender(); return; }
    if (discard.entry && k === 'ok' && !inp.reportValidity()) return;
    if (k === 'one') discardPick(1);
    else if (k === 'n') discardPick(+(inp?.value || 1));
    else if (k === 'all') discardPick(e2.n);
    else if (k === 'ok') discardAt(discard.i, discard.entry ? +inp.value : discard.n);
  }, true);
  $('pc-journal-toggle').addEventListener('click', () => { if (mode === 'journal') close(); else if (!mode) open('journal'); });
  $('pc-magic-toggle').addEventListener('click', openResearch);
  function refreshResearchCards() {
    const list = panel.querySelector('[data-r-list]');
    if (list) { list.innerHTML = researchList(); list.scrollTop = 0; }
  }
  panel.addEventListener('input', (e) => {
    if (e.target.matches('[data-r-search]')) { researchQuery = e.target.value; refreshResearchCards(); }
  });
  panel.addEventListener('change', (e) => {
    if (e.target.matches('[data-r-element]')) researchElement = e.target.value;
    else if (e.target.matches('[data-r-source]')) researchSource = e.target.value;
    else return;
    refreshResearchCards();
  });
  const researchAt = (el) => researchDesk.find((card) => card.uid === Number(el?.dataset.rPiece));
  function redrawResearch(focusSelector) {
    const top = panel.querySelector('[data-r-list]')?.scrollTop ?? 0;
    reRender();
    const list = panel.querySelector('[data-r-list]');
    if (list) list.scrollTop = top;
    if (focusSelector && !discovery) panel.querySelector(focusSelector)?.focus({ preventScroll: true });
    for (const card of researchDesk) delete card.anim;
  }
  function dismissResearchDiscovery() {
    const { uid } = discovery;
    discovery = null;
    const result = researchDesk.find((card) => card.uid === uid);
    if (result) result.anim = 'fused';
    redrawResearch(`[data-r-piece="${uid}"]`);
  }
  panel.addEventListener('cancel', (e) => {
    if (e.target.matches('[data-r-discovery]')) {
      e.preventDefault();
      dismissResearchDiscovery();
    }
  }, true);
  function researchPosition(away) {
    const { width, height } = panel.querySelector('.pc-rfield').getBoundingClientRect();
    const cells = [0, .5, 1].flatMap((y) => [0, .5, 1].map((x) => ({ x, y })));
    const overlap = (a, b) => Math.max(0, 88 - Math.abs(a.x - b.x) * width) *
      Math.max(0, 69 - Math.abs(a.y - b.y) * height);
    const candidates = away ? cells.filter((pos) => !overlap(away, pos)) : cells;
    const score = (pos) => researchDesk.reduce((total, card) => total + overlap(card, pos), 0);
    return (candidates.length ? candidates : cells).sort((a, b) => score(a) - score(b))[0];
  }
  function addResearchPiece(key, pos) {
    if (!researchHas(key)) return null;
    if (researchDesk.length >= researchDeskLimit) {
      researchResult = { kind: 'blocked', message: `桌面已滿（${researchDeskLimit} 張）。` };
      return null;
    }
    const card = { key, uid: ++nextResearchCard, ...pos };
    researchDesk.push(card);
    return card;
  }
  function reactOnDesk(target, source, key) {
    if (!source && researchDesk.length === researchDeskLimit && researchPreview(target.key, key).kind === 'failure') {
      researchSelected = null;
      researchResult = { kind: 'blocked', message: '桌面已滿，請移走一張卡再試。' };
      return;
    }
    const result = combineResearch(target.key, key);
    const output = result.id ? SPELLS[result.id].name : result.kind === 'failure' ? '未成形' : '暫停';
    const expense = [
      ...Object.entries(result.materials || {}).filter(([, n]) => n).map(([id, n]) => ITEMS[id].name + ' ×' + n),
      result.fee && moneyText(result.fee),
    ].filter(Boolean).join('、');
    const reaction = [target.key, key].map(researchName).join(' ＋ ') + ' → ' + output;
    if (result.ok) {
      researchRecent = [{ reaction, kind: result.kind }, ...researchRecent].slice(0, 4);
      if (result.id) {
        if (source) researchDesk = researchDesk.filter((card) => card !== source);
        Object.assign(target, { key: 's:' + result.id, anim: 'fused' });
        if (result.kind === 'discovery') discovery = { id: result.id, uid: target.uid };
      } else {
        const position = researchPosition(target);
        const separated = source || addResearchPiece(key, position);
        if (separated) Object.assign(separated, position, { anim: 'repelled' });
        target.anim = 'repelled';
      }
    }
    researchSelected = null;
    researchResult = { kind: result.kind, message: [result.reason, result.kind === 'discovery' && '已登錄圖鑑。',
      result.xp && `熟練度 ＋${result.xp}。`, expense && `已消耗 ${expense}。`].filter(Boolean).join(' ') };
  }
  let researchDrag = null, researchDragged = false;
  function endResearchDrag() {
    researchDrag?.ghost?.remove();
    researchDrag?.el.classList.remove('is-dragging');
    panel.querySelector('[data-r-drop]')?.classList.remove('is-over');
    researchDrag = null;
  }
  panel.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('[data-r-card], [data-r-piece]');
    if (!card || !e.isPrimary || e.button !== 0 || researchDrag) return;
    if (e.pointerType === 'touch' && card.dataset.rCard && !e.target.closest('.pc-rglyph')) return;
    researchDrag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, el: card,
      piece: researchAt(card), key: card.dataset.rCard || card.dataset.rKey };
    card.setPointerCapture?.(e.pointerId);
  });
  panel.addEventListener('pointermove', (e) => {
    const d = researchDrag;
    if (!d || d.pointer !== e.pointerId) return;
    if (!d.ghost && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    if (!d.ghost) {
      d.ghost = document.createElement('div'); d.ghost.className = 'pc-rpiece pc-rghost';
      d.ghost.innerHTML = researchPiece(d.key); d.ghost.setAttribute('aria-hidden', 'true');
      if (d.piece) d.el.classList.add('is-dragging');
      root.append(d.ghost);
    }
    Object.assign(d.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
    panel.querySelector('[data-r-drop]')?.classList.toggle('is-over', !!document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-r-drop]'));
  });
  panel.addEventListener('pointerup', (e) => {
    const d = researchDrag;
    if (!d || d.pointer !== e.pointerId) return;
    const at = d.ghost && document.elementFromPoint(e.clientX, e.clientY);
    endResearchDrag();
    if (!d.ghost) return;
    researchDragged = true;
    setTimeout(() => { researchDragged = false; }, 0);
    researchSelected = null;
    const desk = at?.closest('[data-r-drop]');
    if (desk) {
      const box = desk.querySelector('.pc-rfield').getBoundingClientRect();
      const clamp = (n) => Math.max(0, Math.min(1, n));
      const pos = { x: clamp((e.clientX - box.left) / box.width), y: clamp((e.clientY - box.top) / box.height) };
      let target = researchAt(at.closest('[data-r-piece]'));
      if (!target) {
        let largest = 0;
        for (const card of researchDesk) {
          if (card === d.piece) continue;
          const overlap = Math.max(0, 86 - Math.abs(card.x - pos.x) * box.width) *
            Math.max(0, 66 - Math.abs(card.y - pos.y) * box.height);
          if (overlap > largest) { target = card; largest = overlap; }
        }
      }
      if (target && target !== d.piece) reactOnDesk(target, d.piece, d.key);
      else {
        if (d.piece) Object.assign(d.piece, pos);
        else {
          researchResult = null;
          addResearchPiece(d.key, pos);
        }
      }
    } else if (d.piece) researchDesk = researchDesk.filter((card) => card !== d.piece);
    redrawResearch();
  });
  panel.addEventListener('pointercancel', (e) => { if (researchDrag?.pointer === e.pointerId) endResearchDrag(); });
  panel.addEventListener('lostpointercapture', (e) => { if (researchDrag?.pointer === e.pointerId) endResearchDrag(); });
  addEventListener('blur', endResearchDrag);
  // 魔法配置分頁：點選魔法後點格子、拖曳到格子、格子互相拖曳交換、右鍵解除
  function filterConfig(e) {
    if (e.type === 'input' && e.target.matches('[data-cfg-query]')) cfgQuery = e.target.value;
    else if (e.type === 'change' && e.target.matches('[data-cfg-element]')) cfgElement = e.target.value;
    else if (e.type === 'change' && e.target.matches('[data-cfg-tier]')) cfgTier = e.target.value;
    else return;
    const list = panel.querySelector('.pc-wcfg-list');
    list.innerHTML = configList();
    list.scrollTop = 0;
  }
  panel.addEventListener('input', filterConfig);
  panel.addEventListener('change', filterConfig);
  let cfgDrag = null;
  panel.addEventListener('dragstart', (e) => {
    if (mode !== 'research' || researchTab !== 'config') return;
    const sp = e.target.closest('[data-spell]'), slot = e.target.closest('.pc-wcfg-slot, .pc-wcfg-hslot');
    cfgDrag = sp ? { spell: sp.dataset.spell } : slot ? { from: cfgTarget(slot) } : null;
    if (cfgDrag) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'spell'); } catch { /* 部分瀏覽器 */ } }
  });
  panel.addEventListener('dragover', (e) => { if (cfgDrag && e.target.closest('.pc-wcfg-slot, .pc-wcfg-hslot')) { e.preventDefault(); e.target.closest('.pc-wcfg-slot, .pc-wcfg-hslot').classList.add('over'); } });
  panel.addEventListener('dragleave', (e) => { e.target.closest?.('.pc-wcfg-slot, .pc-wcfg-hslot')?.classList.remove('over'); });
  panel.addEventListener('drop', (e) => {
    const el = e.target.closest('.pc-wcfg-slot, .pc-wcfg-hslot'); if (!cfgDrag || !el) return;
    e.preventDefault(); const to = cfgTarget(el);
    if (cfgDrag.spell) placeSpell(to, cfgDrag.spell); else if (cfgDrag.from) cfgSwap(cfgDrag.from, to);
    cfgDrag = null;
  });
  panel.addEventListener('dragend', () => { cfgDrag = null; });
  panel.addEventListener('contextmenu', (e) => {
    if (mode !== 'research' || researchTab !== 'config') return;
    const el = e.target.closest('.pc-wcfg-slot, .pc-wcfg-hslot'); if (!el) return;
    e.preventDefault(); const t2 = cfgTarget(el); if (t2.hot !== undefined && cfgGet(t2) && !spellOf(cfgGet(t2))) return;
    cfgPut(t2, null); commit();
  });
  panel.addEventListener('click', (e) => {
    if (mode !== 'research' || justDragged) return;
    if (discovery) {
      if (!researchDragged && (e.target.matches('[data-r-discovery]') || e.target.closest('[data-r-dismiss]'))) dismissResearchDiscovery();
      return;
    }
    const pg = e.target.closest('[data-research-page]'); if (pg) { researchTab = pg.dataset.researchPage; pickedSpell = null; reRender(); return; }
    if (researchTab === 'config') {
      const sp = e.target.closest('[data-spell]'), el = e.target.closest('.pc-wcfg-slot, .pc-wcfg-hslot');
      if (sp) { pickedSpell = pickedSpell === sp.dataset.spell ? null : sp.dataset.spell; reRender(); return; }
      if (el && pickedSpell) { placeSpell(cfgTarget(el), pickedSpell); return; }
      return;
    }
    const action = e.target.closest('[data-r-section], [data-r-card], [data-r-piece], [data-r-clear]');
    if (action && !researchDragged) {
      const data = action.dataset;
      if (data.rSection) { researchSection = data.rSection; reRender(); }
      else if (data.rClear !== undefined) {
        researchDesk = []; researchSelected = null; researchResult = null;
        redrawResearch('[data-r-card]');
      } else {
        const piece = researchAt(action);
        const selected = researchDesk.find((card) => card.uid === researchSelected);
        if (selected && selected !== piece) reactOnDesk(selected, piece, piece?.key || data.rCard);
        else if (piece) researchSelected = selected ? null : piece.uid;
        else researchSelected = addResearchPiece(data.rCard, researchPosition())?.uid ?? null;
        redrawResearch(piece || selected ? `[data-r-piece="${(selected || piece).uid}"]` : '[data-r-piece][aria-pressed=true]');
      }
      return;
    }
    if (e.target.closest('[data-talent-confirm]')) {
      const talents = [...panel.querySelectorAll('[data-talent]')].map((el) => el.value);
      if (new Set(talents).size !== MAGIC.defaultTalents.length) toast('請選擇兩種不同的屬性');
      else chooseTalents(talents);
    }
  });
  panel.addEventListener('dblclick', (e) => {
    if (justDragged) return;
    const s = e.target.closest('.pc-slot[data-i]'); if (s) { useAt(+s.dataset.i); return; }
    const g = e.target.closest('.pc-gslot[data-gear]'); if (g) unequip(g.dataset.gear);
  });
  // 拖曳（滑鼠按住移動，觸控也可以）：背包 → 裝備格、裝備格 → 背包、裝備格 → 另一個相容的格子
  let drag = null, justDragged = false;
  const dropAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && (t.closest('.pc-hot[data-hot]') || t.closest('.pc-gslot[data-gear]') || t.closest('[data-drop="bag"]')); };
  const dragId = (from) => (from.bag !== undefined ? st.bag[from.bag]?.id : from.gear ? gid(from.gear) : st.hot[from.hot]);
  const startDrag = (e) => {
    if (e.button !== 0 || drag) return;
    const s = e.target.closest('.pc-slot[data-i]'), g = e.target.closest('.pc-gslot[data-gear]'), hb = e.target.closest('.pc-hot[data-hot]');
    const from = s ? { bag: +s.dataset.i } : g && st.gear[g.dataset.gear] ? { gear: g.dataset.gear } : hb && st.hot[+hb.dataset.hot] ? { hot: +hb.dataset.hot } : null;
    if (from) drag = { from, el: s || g || hb, x0: e.clientX, y0: e.clientY, ghost: null, pointer: e.pointerId, entry: s && st.bag[from.bag] };
  };
  panel.addEventListener('pointerdown', startDrag);
  $('pc-hotbar').addEventListener('pointerdown', (e) => { startDrag(e); e.stopPropagation(); });
  function mayDropItem(d, target, x, y) {
    if (target || !['bag', 'gear'].includes(mode) || d.from.bag === undefined ||
        st.bag[d.from.bag] !== d.entry) return false;
    const frame = panel.getBoundingClientRect();
    return x < frame.left || x > frame.right || y < frame.top || y > frame.bottom;
  }
  function clearItemDrag() {
    const old = drag;
    drag = null;
    old?.ghost?.remove();
    if (old?.el.hasPointerCapture(old.pointer)) old.el.releasePointerCapture(old.pointer);
    root.querySelectorAll('.dragging,.pc-gslot.ok,.over').forEach((el) => el.classList.remove('dragging', 'ok', 'over'));
  }
  addEventListener('blur', clearItemDrag);
  const cancelItemDrag = (e) => { if (drag?.pointer === e.pointerId) clearItemDrag(); };
  addEventListener('pointercancel', cancelItemDrag);
  addEventListener('lostpointercapture', cancelItemDrag);
  addEventListener('pointermove', (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
      const id = dragId(drag.from);
      if (!id) { drag = null; return; }
      drag.ghost = document.createElement('div'); drag.ghost.className = 'pc-ghost'; drag.ghost.innerHTML = hotIcon(id) + '<span class="pc-ghost-hint" hidden></span>'; root.appendChild(drag.ghost);
      drag.el.setPointerCapture(e.pointerId);
      drag.el.classList.add('dragging');
      panel.querySelectorAll('.pc-gslot').forEach((el) => { if (accepts(el.dataset.gear, id)) el.classList.add('ok'); });
    }
    drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    const t = dropAt(e.clientX, e.clientY);
    const hint = drag.ghost.querySelector('.pc-ghost-hint');
    hint.hidden = !mayDropItem(drag, t, e.clientX, e.clientY);
    hint.textContent = hint.hidden ? '' : discardReason(drag.entry) || '放開即丟棄';
    hint.style.left = Math.max(4, Math.min(innerWidth - 130, e.clientX - 63)) - e.clientX + 29 + 'px';
    hint.classList.toggle('above', e.clientY > innerHeight - 80);
    root.querySelectorAll('.over').forEach((el) => el !== t && el.classList.remove('over')); if (t) t.classList.add('over');
  });
  addEventListener('pointerup', (e) => {
    if (drag?.pointer !== e.pointerId) return;
    const d = drag;
    clearItemDrag();
    if (!d.ghost) { if (d.from.hot !== undefined && e.target.closest?.('.pc-hot')) useHot(d.from.hot); return; }   // a click on a hotbar slot uses it
    justDragged = true; setTimeout(() => { justDragged = false; }, 0);
    const t = dropAt(e.clientX, e.clientY), from = d.from;
    if (from.hot !== undefined && (!t || t.dataset.hot === undefined)) { st.hot[from.hot] = null; commit(); return; }   // dragged off the bar: cleared
    if (mayDropItem(d, t, e.clientX, e.clientY)) {
      const reason = discardReason(d.entry);
      if (reason) toast(reason);
      else if (d.entry.n === 1) discardAt(from.bag, 1);
      else {
        discard = { i: from.bag, n: d.entry.n, entry: d.entry };
        reRender();
        panel.querySelector('.pc-discard')?.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    if (!t) return;
    if (t.dataset.hot !== undefined) {                          // onto the hotbar
      const k = +t.dataset.hot, id = dragId(from);
      if (!id) return;
      const it = ITEMS[id], spell = spellOf(id);
      if (!hotAllowed(st.magic, id)) { toast(it?.type === 'stone' ? '魔石是法杖專用的鑲嵌道具，不能放進快捷欄' : '快捷欄只能放已學會的魔法、食品與藥水'); return; }
      if (from.hot !== undefined) [st.hot[k], st.hot[from.hot]] = [st.hot[from.hot], st.hot[k]];
      else { const was = st.hot.indexOf(id); if (was >= 0) st.hot[was] = null; st.hot[k] = id; }
      toast(`「${(spell || it).name}」放到快捷鍵 ${k + 1}`); commit(); return;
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
  const lv = () => TRUST_LV(st.residents.rosanna.points / 10);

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
    
    const L = lv(), ready = innActives().filter(isReady), ch = [];
    ch.push(['我想住宿', stayTalk]);
    if (count('restTicket') && !st.lodging) ch.push([`使用休息券（剩 ${count('restTicket')} 張）`, ticketTalk]);
    // 瑪芮轉送的旅館休息券：主線跳過旅館先去登記的人，之後仍可兌換（休息完成才消耗）
    if (count('innVoucher') && story.isDone('MS01_02')) ch.push(['使用瑪芮給的旅館休息券', () => [RS('是瑪芮阿姨的那張休息券……請、請慢慢休息……'), { ...SYS('在大廳角落的長椅休息 3 小時……'), then: () => { doSleep(180, '休息了 3 小時，精神都回來了！', () => { remove('innVoucher', 1); }); return null; } }]]);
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
    // 閒話家常（lib/resident-chat.js），聊到相關的事才帶出喜惡；已經聊過的日子改說一句依信任度的心裡話
    const firstToday = st.residents.rosanna.chatDay !== st.clock.day;
    const talkPages = firstToday ? residentChatPages('rosanna') : [RS(line)];
    return [...talkPages, { ...RS(L === 0 ? '……（說完這句，她就又縮回櫃台後面了）' : L === 3 ? '……嘿嘿，還想聽的話，明天再來找我聊天吧♪' : '……就、就是這樣。'), then: () => rosannaMenu('還、還有什麼事嗎……？') }];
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
    st.money -= price;
    if (ty.id === 'rest') { save(st); hud(); return [RS(L === 0 ? '好、好的……請、請慢慢休息……' : '好的～鑰匙給你。……睡醒了要跟我說一聲喔。'), { ...SYS(`付了 ${moneyText(price)}。在${tier.name}休息 3 小時……`), then: () => { doSleep(180, '休息了 3 小時，精神都回來了！'); return null; } }]; }
    const untilDay = ty.id === 'month' ? st.clock.day + 30 : st.clock.min < 4 * 60 ? st.clock.day : st.clock.day + 1;
    st.lodging = { tier: tier.id, type: ty.id, untilDay, untilMin: 12 * 60 }; save(st); hud();
    return [SYS(`付了 ${moneyText(price)}。${tier.name}，${ty.id === 'month' ? '月租' : '住宿'}到第 ${untilDay} 天中午 12:00。`),
      RS(ty.id === 'month' ? (L === 0 ? '月、月租……！那、那以後……每天都會見到面了……（耳朵垂下來，又慢慢豎起來）' : `一整個月！……那、那就是說，${nm()}暫時是這裡的住戶了呢。……嘿嘿。`) : (L === 0 ? '鑰、鑰匙……給您……房間在樓上……' : '鑰匙給你。房間在樓上，從那邊的樓梯上去。')),
      { ...RS('要現在……上樓休息嗎？'), choices: [['好，睡到明天早上', () => { world.go('room-' + st.lodging.tier); doSleep(minsToMorning(), null); return null; }], ['等一下再說', () => [RS(L >= 2 ? '那……想睡的時候，走那邊的樓梯就好。' : '好、好的……')]]] }];
  };
  const ticketTalk = () => { remove('restTicket'); save(st); return [RS(lv() === 0 ? '啊……這、這是我寫的休息券……請、請用……' : '是我寫的休息券！……你有好好留著呢。（開心）'), { ...SYS('用了一張綿羊亭休息券，在標準房休息 3 小時……'), then: () => { doSleep(180, '休息了 3 小時，精神都回來了！'); return null; } }]; };
  // 睡覺：畫面暗下來、時間快轉、HP 回滿
  const minsToMorning = () => (st.clock.min < 7 * 60 ? 7 * 60 - st.clock.min : 1440 - st.clock.min + 7 * 60);
  let sleeping = false;
  // onDone：時間推進、HP 回滿之後、同一次存檔之前（劇情在這裡消耗休息券並推進）；onAfter：畫面亮回來、可以操作之後
  const doSleep = (mins, msg, onDone = null, onAfter = null) => {
    if (sleeping || dying) return false;
    endTalk(); if (mode) close();
    sleeping = true; H.blockMove = true;
    dispatchEvent(new Event('blur'));
    const veilS = document.createElement('div'); veilS.className = 'pc-sleep'; veilS.innerHTML = '<div>Zzz……</div>'; root.appendChild(veilS);
    requestAnimationFrame(() => veilS.classList.add('on'));
    setTimeout(() => {
      addClockMinutes(mins, true); world.setTime?.(st.clock.min / 60);
      st.hp = maxHP(); status.slow = status.poison = 0; onDone?.(); save(st); hud();
      veilS.querySelector('div').textContent = `第 ${st.clock.day} 天 ${hhmm(st.clock.min)}`;
      setTimeout(() => { veilS.classList.remove('on'); setTimeout(() => { veilS.remove(); sleeping = false; onAfter?.(); }, 900); toast(msg || `睡得好飽！HP 全滿了。現在是第 ${st.clock.day} 天 ${hhmm(st.clock.min)}`);
        if (!msg && lv() >= 1 && world.inside === 'inn') setTimeout(() => sayTo([RS(pick([`早、早安，${nm()}……睡得好嗎？`, '早安！……你的頭髮翹起來了喔。（偷笑）', '早安……我、我有幫你準備熱牛奶……要喝嗎？'].slice(0, lv() + 1)))]), 900); }, 1400);
    }, 900);
  };
  const sleepMenu = () => [{ ...SYS(`（${ROOM_TIERS.find((t) => t.id === st.lodging.tier).name}，住到第 ${st.lodging.untilDay} 天 12:00）軟綿綿的床……要做什麼呢？`), choices: [['睡到早上 7:00', () => { doSleep(minsToMorning(), null); return null; }], ['小睡 2 小時', () => { doSleep(120, '小睡了 2 小時，HP 全滿了！'); return null; }], ['算了', () => null]] }];
  // 二樓：有住宿，或手上有要上樓的委託（整理客房、清洗床單），才能上去；房門只開得了自己租的那間（委託需要的房間例外）
  const ROOM_NO = { small: '201', std: '202', suite: '203' };
  const upstairsJob = () => innJob('beds') || (innJob('sheets') && !innJob('sheets').found.includes('strip') ? innJob('sheets') : null);
  // 主線「小綿羊的招待」：露珊娜帶你看過 201 號房、休息券還沒用掉之前，可以上二樓進這間房休息
  const voucherCount = () => count('innVoucher') + st.mailbox.reduce((n, item) => n + (item.id === 'innVoucher' ? item.n : 0), 0);
  const storyGuest = () => !!st.story.flags.ms02_room && !st.story.flags.ms02_rested && voucherCount() > 0;
  const canEnterRoom = (tier) => (tier === 'small' && storyGuest()) || (st.lodging && st.lodging.tier === tier) || (innJob('beds') && !innJob('beds').found.includes('b-' + tier)) || (innJob('sheets') && innJob('sheets').def.goal.room === tier && !innJob('sheets').found.includes('strip'));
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
      const d = q.def; grantRewards(d);
      st.quests[d.id] = { def: d, s: 'done' }; save(st);
      const thanks = { 'inn-beds': '床鋪好整齊……比我整理的還好……有、有點不甘心。', 'inn-sheets': '床單有陽光的味道了……今晚的客人一定會睡得很好。', 'inn-towels': '三折……你真的照著我的方法摺了……！（眼睛亮起來）',
        'inn-register': '名冊……全部都對……！我、我每次都要算好久……', 'inn-lost': '那支雨傘的主人是常客……他一定會很開心的。……那本書的主人嘛，裡面好像夾著情書喔。（小聲）', 'inn-breakfast': '早餐準備好了……客人們都說蛋煎得剛剛好。……其實是我的功勞一半喔。' }[d.tpl];
      pages.push(RS(thanks), SYS(`「${d.title}」完成！獲得 ${moneyText(d.reward.money)}${(d.reward.items || []).map((id) => '、' + ITEMS[id].name).join('')}　`));
    }
    save(st); hud(); syncWorld();
    return [...pages, { ...RS(lv() >= 2 ? '謝謝你……有你在，真的幫了好大的忙。' : '謝、謝謝……'), then: () => rosannaMenu('還、還有什麼事嗎……？') }];
  };
  const innStep = (q) => { save(st); hud(); syncWorld(0); if (isReady(q)) toast(`「${q.def.title}」做完了！回櫃台告訴露珊娜吧`); };
  const breakfastTime = () => st.clock.min >= 5 * 60 && st.clock.min < 10 * 60;
  const innAvailable = (it) => {
    const k = it.kind;
    if (k === 'roombed') { const b = innJob('beds'), s = innJob('sheets'); return (it.tier === 'small' && storyGuest()) || (!!b && !b.found.includes('b-' + it.tier)) || (!!s && s.def.goal.room === it.tier && !s.found.includes('strip')) || (!!st.lodging && st.lodging.tier === it.tier); }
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
      else if (st.lodging?.tier === it.tier) sayTo(sleepMenu());
      else if (it.tier === 'small' && storyGuest()) sayTo([{ ...SYS('（曬過太陽的被子鬆鬆軟軟的，枕頭邊還放著一條摺成三折的小毛巾。）'), choices: [
        ['躺下休息（使用休息券，3 小時）', () => { ms02Rest(story.ctx); return null; }],
        ['翻翻枕頭', () => [SYS('（枕頭底下藏著一小撮乾燥的牧草葉，聞起來甜甜的。……大概是誰偷偷放的。）'), SYS('（你把牧草葉放回原處。）')]],
        ['等一下再說', () => null],
      ] }], true, it);
      else toast('要先在櫃台辦理這間房的住宿。');
      return true;
    }
    if (k === 'door2') {
      if (!canEnterRoom(it.tier)) { floatAt(it, '門鎖著', 'item'); toast(`${ROOM_NO[it.tier]} 號房的門鎖著。${st.lodging ? `你的房間是 ${ROOM_NO[st.lodging.tier]} 號房` : '要先在櫃台辦理住宿'}`); return true; }
      world.go('room-' + it.tier); toast(st.lodging && st.lodging.tier === it.tier ? `進入了你的房間（${ROOM_NO[it.tier]} 號房）` : `用露珊娜給的備用鑰匙打開了 ${ROOM_NO[it.tier]} 號房`); return true;
    }
    if (k === 'stairs') {
      if (!st.lodging && !upstairsJob() && !storyGuest()) { sayTo([SYS('（樓梯口掛著「住宿的客人請往上」的小牌子。要先到櫃台跟露珊娜辦理住宿。）')]); return true; }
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

  // ---- 四間店鋪與店員（更新項目 08）---------------------------------------------------------------------------------
  // 進門要在營業時間內；店裡打烊前 30、10 分鐘提醒，打烊時店員送客回到門口。店員：招呼、看看商品、聊天（好感度）
  for (const k of Object.keys(SHOP_NPC)) NAMES['shop_' + k] = () => (SHOP_NPC[k].name ? `${SHOPS[k].name} ${SHOP_NPC[k].name}` : SHOP_NPC[k].title);   // 對話名牌：「武器店 德坎」（同「櫃台 艾琳」）
  const shopHours = (k) => HOURS[SHOPS[k].hours];
  const shopOpen = (k) => { const [a, b] = shopHours(k); return st.clock.min >= a && st.clock.min < b; };
  const insideShop = () => (typeof world.inside === 'string' && world.inside.startsWith('shop-') ? world.inside.slice(5) : null);
  const NP = (k) => (text) => ({ who: 'shop_' + k, text });
  const affTier = (k) => { const a = st.residents[k].points / 50; let t = 0; AFFINITY.tiers.forEach((v, i) => { if (a >= v) t = i; }); return t; };
  const shopBought = (k) => { toast(`${npcName(k)}：「${SHOP_NPC[k].thanks}」`); };
  // 依玩家現在的樣子說的一句話（個性設定：武器店看武器品質、食品店提醒吃飯、魔石店看魔石次數、裁縫店看穿搭）
  const shopRemark = (k) => {
    const g = st.gear, w = g.weapon && ITEMS[g.weapon.id];
    if (k === 'weapon') {
      if (!w) return '……你兩手空空就出城？喂喂，至少帶把木劍吧，史萊姆也是會咬人的。';
      if (g.weapon.q === '瑕疵') return `嘖，你這把${w.name}的刃口歪成這樣……是哪個半吊子做的？下次拿來給我看看。`;
      if (g.weapon.id === 'woodSword') return '木劍啊……練習還行，真要砍東西可是會哭的。錢存夠了，來看看那把鐵劍。';
      if (g.weapon.q === '優良') return `喔？這把${w.name}做得不錯嘛，看得出來你很珍惜它。`;
    } else if (k === 'food') {
      if (st.hp < maxHP() * 0.5) return '哎呀呀，你臉色怎麼這麼差！先吃點東西，身體最重要啦。';
      if (!st.bag.some((e) => ITEMS[e.id].type === 'food')) return '咦，你的包包裡一點吃的都沒有？出門在外一定要帶點麵包！';
    } else if (k === 'stone') {
      const st1 = st.bag.find((e) => ITEMS[e.id].type === 'stone' && e.uses === 1);
      if (st1) return `……你包裡那顆${ITEMS[st1.id].name}只剩最後一次了。用完它就會碎裂，請記得補充。`;
      if (!st.bag.some((e) => ITEMS[e.id].type === 'stone')) return '你身上沒有任何魔石。……冒險時沒有後手，並不是明智的選擇。';
    } else if (k === 'tailor') {
      if (!g.body) return '等等等等！你、你沒穿上衣嗎！？不行不行，快來挑一件！';
      if (GEAR_KEYS.some((s) => g[s] && g[s].q === '瑕疵' && ITEMS[g[s].id].type === 'armor')) return '啊……這件的縫線歪掉了……（耳朵垂下來）好心痛……';
      if (!g.feet) return '鞋子……（盯）你的腳在哭喔！它說它想要一雙軟軟的鞋！';
      if (!g.legs) return '下身空空的會著涼喔～裙子和褲子都有，要看看嗎？';
      if (['head', 'body', 'legs', 'feet', 'cloak'].every((s) => g[s])) return '哇～今天全身都穿得好整齊！給你打一百分！';
    }
    return null;
  };
  const shopMenu = (k, first = false) => {
    const N = NP(k), D = SHOP_NPC[k], s = st.npc[k], pages = [];
    if (first) { pages.push(N(s.met && st.residents[k].points>0 ? rememberedGreeting(k) : pick(D.greet[timeOfDay()]))); const r = shopRemark(k); if (r) pages.push(N(r)); if (!s.met) { s.met = true; save(st); } }
    const [h0, h1] = shopHours(k);
    const menu = { ...N(first ? '要看看什麼嗎？' : '還有什麼事嗎？'), choices: [
      ['看看商品', () => { open('shop', k); return null; }],
      ...(['food', 'weapon', 'stone'].includes(k) ? [['有需要幫忙的事嗎？', () => shopJobTalk(k)]] : []),
      ['聊聊天', () => { const pages=residentChatPages(k), last=pages.length-1; pages[last]={ ...pages[last], then: () => shopMenu(k) }; return pages; }],
      ['營業時間是？', () => [{ ...N(`${SHOPS[k].name}的營業時間是 ${hhmm(h0)} 到 ${hhmm(h1)}。現在是 ${hhmm(st.clock.min)}。`), then: () => shopMenu(k) }]],
      ['再見', () => [N(D.bye)]],
    ] };
    pages.push(menu); return pages;
  };
  // 店門與店員的提示文字、互動
  const shopLabel = (it) => {
    if (it.kind === 'door' && it.shop && it.to.startsWith('shop-') && !shopOpen(it.shop)) return `${SHOPS[it.shop].name}（打烊中・${hhmm(shopHours(it.shop)[0])} 開門）`;
    if (it.kind === 'npc' && it.shop) return `和${npcName(it.shop)}說話`;
    return null;
  };
  const shopInteract = (it) => {
    if (it.kind === 'npc' && it.shop) { if (!shopLeaving && shopOpen(it.shop)) sayTo(withResident(it.shop,shopMenu(it.shop,true),it),false,it); return true; }
    if (it.kind === 'door' && it.shop) {
      const k = it.shop, name = SHOPS[k].name, [h0, h1] = shopHours(k);
      if (it.to.startsWith('shop-')) {
        if (!shopOpen(k)) { toast(`${name}已經打烊了（營業時間 ${hhmm(h0)}～${hhmm(h1)}），現在是 ${hhmm(st.clock.min)}`); return true; }
        world.go(it.to); toast(`進入了 ${name}`); return true;
      }
      world.go(it.to); toast('回到了 風鈴鎮'); return true;
    }
    return false;
  };
  // 每一幀：在店裡時的打烊提醒與送客（由 tick 呼叫）
  const shopTick = () => {
    if (dying || mode === 'death') return;
    const k = insideShop(); if (!k) return;
    const [, h1] = shopHours(k), N = NP(k), D = SHOP_NPC[k];
    if (shopOpen(k)) {
      const left = h1 - st.clock.min;
      for (const wm of CLOSING_WARN) { const key = `${st.clock.day}-shop-${k}-${wm}`; if (left <= wm && !warned.has(key)) { warned.add(key); toast(`${npcName(k)}：「${D.warn(wm)}」`); } }
    } else if (!shopLeaving) {
      shopLeaving = true;
      if (mode === 'craft' && craftGame) toast('打烊了，這次製作已取消，素材與費用已保留。');
      if (mode === 'shop' || mode === 'craft') close();
      sayTo([N(D.close)], true);
      setTimeout(() => { shopLeaving = false; if (!dying && mode !== 'death' && insideShop() === k) { endTalk(); world.go('town-shop-' + k); toast(`${SHOPS[k].name}打烊了，回到了風鈴鎮`); } }, 2600);
    }
  };
  let shopLeaving = false;

  let craftGame = null, craftResult = null;
  function discardCraft() { craftGame = null; craftResult = null; }
  const craftPercent = (v) => `${Math.round(v * 100)}%`;
  const craftRank = (r) => !r.unlock || rankIdx(rankOf(st.guild.pts)) >= rankIdx(r.unlock.rank);
  const craftProto = (r, q) => newEntry(r.product, { q, ...(r.baseUses ? { uses: craftUses(r.baseUses, q) } : {}) });
  const craftOpenHere = (k) => !dying && !shopLeaving && insideShop() === k && shopOpen(k);
  function openCraft(k) {
    if (!SHOPS[k] || !craftOpenHere(k)) return false;
    cancelAim(true);
    open('craft', k);
    return true;
  }
  function craftBagAfter(materials) {
    const remaining = { ...materials }, bag = [];
    for (const entry of st.bag) {
      const used = Math.min(entry.n, remaining[entry.id] || 0);
      if (used) remaining[entry.id] -= used;
      if (entry.n > used) bag.push({ ...entry, n: entry.n - used });
    }
    return bag;
  }
  function craftBlock(r) {
    if (!craftOpenHere(r.shop)) return '工作區目前未開放';
    if (!craftRank(r)) return `需要冒險者 ${r.unlock.rank} 級以上`;
    if (Object.entries(r.materials).some(([id, n]) => count(id) < n)) return '素材不足';
    if (st.money < r.fee) return '金錢不足';
    const bag = craftBagAfter(r.materials);
    const grades = r.qualityRule === 'fixed' ? ['標準'] : CRAFT.grades.filter((g) => g.stat).map((g) => g.q);
    if (grades.some((q) => !canAdd(craftProto(r, q), bag))) return '背包空間不足，請先騰出成品的位置';
    return '';
  }
  function finishCraft(r, accuracy, coverage) {
    if (!r || mode !== 'craft' || r.shop !== shopKey || craftResult) return { ok: false, reason: '請先開啟對應的工作區' };
    const reason = craftBlock(r);
    if (reason) return { ok: false, reason };
    const rule = r.qualityRule;
    const q = rule === 'fixed' ? '標準' : coverage < CRAFT[rule].minCoverage ? '製作失敗' : CRAFT.grades.find((g) => accuracy >= g.min).q;
    const failed = q === '製作失敗';
    const materials = failed ? Object.fromEntries(Object.entries(r.materials).map(([id, n]) => [id, Math.floor(n * CRAFT.failureLoss)]).filter(([, n]) => n)) : r.materials;
    const fee = failed ? 0 : r.fee, bag = craftBagAfter(materials);
    const entry = failed ? null : craftProto(r, q);
    if (entry && !addEntry(entry, 1, bag)) return { ok: false, reason: '背包空間不足' };
    const money = st.money - fee;
    const journal = entry ? { ...st.journal, item: { ...st.journal.item, [entry.id]: true } } : st.journal;
    try { localStorage.setItem(SAVE, JSON.stringify({ ...st, bag, money, journal })); }
    catch { return { ok: false, reason: '存檔寫入失敗，素材與費用已保留' }; }
    st.bag = bag;
    st.money = money;
    st.journal = journal;
    craftGame = null;
    craftResult = { ok: true, recipe: r.id, q, accuracy: rule === 'fixed' ? 1 : accuracy, coverage, materials, fee, entry };
    hud();
    render();
    return craftResult;
  }
  function craftValue(r, q = '標準') {
    const it = ITEMS[r.product], base = r.baseStats;
    if (r.baseUses) {
      const u = base.use;
      const effect = u.dmg ? `傷害 ${u.dmg}＋魔力、半徑 ${u.radius}、射程 ${u.range}`
        : u.heal ? `回復 ${u.heal} 點生命` : `${u.secs} 秒${u.def ? `、防禦 +${u.def}` : `、移速 ×${u.speed}`}`;
      return `${it.elem}・${u.label}（${effect}），可用 ${craftUses(r.baseUses, q)} 次`;
    }
    const stats = Object.fromEntries(Object.keys(base).map((k) => [k, itemStat(r.product, q, k)]));
    return `${statTxt(stats) || (it.effects?.stamina ? `體力 +${it.effects?.stamina}` : it.desc)}${it.range ? `　射程 ${it.range}` : ''}${it.slot ? `　裝備於${SLOT_NAME[it.slot]}` : ''}`;
  }
  const craftMaterials = (mat, stock = false) => Object.entries(mat).map(([id, n]) =>
    `${ITEMS[id].name} ${stock ? `${count(id)}／` : '×'}${n}`).join('、') || '無';
  function renderCraft() {
    if (craftGame && panel.querySelector('[data-craft-canvas]')) return;
    const head = `<div class="pc-head"><h2>${SHOPS[shopKey].name}・製作</h2>${moneyHTML(st.money)}<button class="pc-close" data-act="close">關閉</button></div>`;
    let body;
    if (craftResult) {
      const { recipe: id, q, accuracy, coverage, materials, fee, entry } = craftResult;
      const r = RECIPES.find((x) => x.id === id), it = ITEMS[r.product];
      const reaction = SHOP_NPC[shopKey].craft[q === '標準' || q === '優良' ? 'good' : 'bad'];
      body = `<div class="pc-craft-card"><h3 class="pc-craft-title">${iconSVG(it)}${it.name}・${q}</h3>
        <p>準確度 ${craftPercent(accuracy)}${r.qualityRule === 'fixed' ? '（即時製作）' : '　完成度 ' + craftPercent(coverage)}</p>
        <p>預期數值（標準）${craftValue(r)}</p><p>實際數值 ${entry ? craftValue(r, q) : '無成品'}</p>
        <p>消耗素材 ${craftMaterials(materials)}　費用 ${moneyText(fee)}</p><p>${npcName(shopKey)}：「${reaction}」</p></div>
        <button class="pc-btn" data-craft="back">返回配方</button>`;
    } else if (craftGame) {
      const r = craftGame.recipe, tailor = r.method === 'tailor';
      body = `<h3>${ITEMS[r.product].name}</h3><p>${tailor ? '按住剪刀沿虛線剪完一圈，可以放開後從缺口繼續。' : '在虛線內來回拖曳，磨去粗糙表層。磨到外側會降低準確度。'}</p>
        <canvas data-craft-canvas width="${CRAFT.width}" height="${CRAFT.height}" aria-label="${tailor ? '裁剪紙樣' : '研磨輪廓'}"></canvas>
        <output data-craft-meter></output><div class="pc-craft-actions"><button class="pc-btn" data-craft="finish">完成並結算</button>
        <button class="pc-btn alt" data-craft="back">取消製作</button></div><p>取消會保留素材與費用。製作失敗時，各項素材耗損 ${craftPercent(CRAFT.failureLoss)}（無條件捨去），免付費。</p>`;
    } else {
      body = RECIPES.filter((r) => r.shop === shopKey).map((r) => {
        const it = ITEMS[r.product], reason = craftBlock(r);
        return `<article class="pc-craft-card"><h3 class="pc-craft-title">${iconSVG(it)}${it.name}</h3>
          <p>標準品質 ${craftValue(r)}</p><p>素材（持有／需要） ${craftMaterials(r.materials, true)}</p>
          <p>費用 ${moneyText(r.fee)}　${craftRank(r) ? '已解鎖' : '未解鎖'}</p>
          <div class="pc-craft-actions"><button class="pc-btn" data-craft="start" data-recipe="${r.id}" ${reason ? 'disabled' : ''}>
          ${r.method === 'tailor' ? '開始裁剪' : r.method === 'grind' ? '開始研磨' : '製作'}</button>${reason ? `<small>${reason}</small>` : ''}</div></article>`;
      }).join('');
    }
    panel.innerHTML = `<section class="pc-craft">${head}${body}</section>`;
    if (craftGame) setupCraftCanvas();
  }
  function craftOutline(points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (const p of points.slice(1)) path.lineTo(...p);
    path.closePath();
    return path;
  }
  const craftDistance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // 等距取樣，避免滑鼠事件頻率左右判定。
  function craftWalk(a, b, visit, offset = 0) {
    const length = craftDistance(a, b);
    if (length <= offset) return offset - length;
    for (let d = offset; d < length; d += CRAFT.step) {
      const t = d / length;
      visit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return ((offset - length) % CRAFT.step + CRAFT.step) % CRAFT.step;
  }
  function craftScore(g) {
    const rule = CRAFT[g.recipe.qualityRule];
    if (g.recipe.method === 'tailor') {
      const coverage = g.targets.filter((t) => t.hit).length / g.targets.length;
      const mean = g.samples ? g.deviation / g.samples : rule.far;
      const farShare = g.samples ? g.outside / g.samples : 1;
      const [complete, precise, onCourse] = rule.weights;
      return { coverage, accuracy: complete * coverage + precise * (1 - Math.min(1, mean / rule.far)) + onCourse * (1 - farShare) };
    }
    const coverage = g.targets.reduce((n, t) => n + t.wear, 0) / (g.targets.length * rule.passes);
    const precision = g.samples ? 1 - g.outside / g.samples : 0;
    const [complete, precise] = rule.weights;
    return { coverage, accuracy: complete * coverage + precise * precision };
  }
  function setupCraftCanvas() {
    const g = craftGame, tailor = g.recipe.method === 'tailor', rule = CRAFT[g.recipe.qualityRule];
    const points = tailor ? rule.patterns[ITEMS[g.recipe.product].slot] ?? rule.patterns.body : rule.outline;
    const surface = panel.querySelector('[data-craft-canvas]'), meter = panel.querySelector('[data-craft-meter]');
    const ctx = surface.getContext('2d'), outline = craftOutline(points), cut = new Path2D();
    const { width, height } = surface;
    g.targets = [];
    g.samples = g.outside = g.deviation = 0;
    if (tailor) {
      let offset = 0;
      for (let i = 1; i < points.length; i++) {
        offset = craftWalk(points[i - 1], points[i], (p) => g.targets.push({ p, hit: false }), offset);
      }
    } else {
      for (let y = rule.spacing / 2; y < height; y += rule.spacing) {
        for (let x = rule.spacing / 2; x < width; x += rule.spacing) {
          if (ctx.isPointInPath(outline, x, y)) g.targets.push({ p: [x, y], wear: 0 });
        }
      }
    }
    let pointer = null, previous = null, offset = 0, cursor = null;
    const draw = () => {
      const surfaceInk = ctx.createLinearGradient(0, 0, width, height);
      surfaceInk.addColorStop(0, tailor ? '#bf8c88' : '#635a73');
      surfaceInk.addColorStop(1, tailor ? '#81555f' : '#3d354c');
      ctx.fillStyle = surfaceInk;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#f5dec53d';
      ctx.lineWidth = 1;
      for (let x = 12; x < width; x += 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 12; y < height; y += 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
      ctx.strokeStyle = '#f4dbad';
      ctx.strokeRect(7.5, 7.5, width - 15, height - 15);
      ctx.save();
      ctx.shadowColor = '#23152a99';
      ctx.shadowOffsetY = 5;
      ctx.shadowBlur = 7;
      ctx.fillStyle = '#ead2b1';
      ctx.fill(outline);
      ctx.restore();
      if (tailor) {
        ctx.fillStyle = '#f4e2c8';
        ctx.fill(outline);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#943e52';
        ctx.lineJoin = 'round';
        ctx.stroke(cut);
      } else {
        const gradient = ctx.createLinearGradient(105, 44, 244, 191);
        gradient.addColorStop(0, '#fff9f2');
        gradient.addColorStop(.42, ITEMS[g.recipe.product].icon[1]);
        gradient.addColorStop(1, '#46425c');
        ctx.fillStyle = gradient;
        ctx.fill(outline);
        ctx.save();
        ctx.clip(outline);
        ctx.fillStyle = '#625961';
        for (const { p: [x, y], wear } of g.targets) {
          ctx.globalAlpha = .8 * (1 - wear / rule.passes);
          ctx.fillRect(x - rule.spacing / 2, y - rule.spacing / 2, rule.spacing, rule.spacing);
          ctx.fillStyle = '#9c8d82';
          ctx.fillRect(x - 2, y - 2, 4, 2);
          ctx.fillStyle = '#625961';
        }
        ctx.restore();
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#493647';
      ctx.setLineDash([6, 5]);
      ctx.stroke(outline);
      ctx.setLineDash([]);
      if (cursor) {
        const [x, y] = cursor;
        if (tailor) { ctx.font = '21px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; ctx.fillStyle = '#493647'; ctx.fillText('✂', x, y); }
        else { ctx.beginPath(); ctx.arc(x, y, rule.radius, 0, Math.PI * 2); ctx.stroke(); }
      }
      const { coverage, accuracy } = craftScore(g);
      meter.value = `完成度 ${craftPercent(coverage)}　準確度 ${craftPercent(accuracy)}`;
    };
    const point = (e) => {
      const rect = surface.getBoundingClientRect();
      return [(e.clientX - rect.left) * width / rect.width, (e.clientY - rect.top) * height / rect.height];
    };
    const sample = (p) => {
      g.samples++;
      if (tailor) {
        let nearest = Infinity;
        for (const t of g.targets) {
          const d = craftDistance(t.p, p);
          if (d <= rule.coverRadius) t.hit = true;
          nearest = Math.min(nearest, d);
        }
        g.deviation += nearest;
        if (nearest > rule.far) g.outside++;
      } else {
        ctx.lineWidth = rule.edge * 2;
        if (!ctx.isPointInPath(outline, ...p) && !ctx.isPointInStroke(outline, ...p)) g.outside++;
        for (const t of g.targets) {
          if (t.wear < rule.passes && craftDistance(t.p, p) <= rule.radius) t.wear++;
        }
      }
    };
    surface.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || pointer !== null) return;
      pointer = e.pointerId;
      surface.setPointerCapture(pointer);
      previous = cursor = point(e);
      offset = CRAFT.step;
      if (tailor) cut.moveTo(...previous);
      draw();
    });
    surface.addEventListener('pointermove', (e) => {
      if (pointer === e.pointerId) {
        cursor = point(e);
        offset = craftWalk(previous, cursor, sample, offset);
        if (tailor) cut.lineTo(...cursor);
        previous = cursor;
      } else if (pointer === null && e.pointerType === 'mouse') cursor = point(e);
      else return;
      draw();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      surface.addEventListener(type, (e) => {
        if (e.pointerId === pointer) { pointer = null; cursor = null; draw(); }
      });
    }
    surface.addEventListener('pointerleave', () => { if (pointer === null) { cursor = null; draw(); } });
    draw();
  }
  panel.addEventListener('click', (e) => {
    if (mode !== 'craft') return;
    const button = e.target.closest('[data-craft]');
    if (!button) return;
    let result;
    if (button.dataset.craft === 'back') { discardCraft(); render(); return; }
    if (button.dataset.craft === 'finish' && craftGame) {
      const { accuracy, coverage } = craftScore(craftGame);
      result = finishCraft(craftGame.recipe, accuracy, coverage);
    } else if (button.dataset.craft === 'start') {
      const r = RECIPES.find((r) => r.id === button.dataset.recipe && r.shop === shopKey);
      if (!r) return;
      const reason = craftBlock(r);
      if (reason) result = { ok: false, reason };
      else if (r.qualityRule === 'fixed') result = finishCraft(r, 1, 1);
      else { craftGame = { recipe: r }; render(); }
    }
    if (result && !result.ok) toast(result.reason);
  });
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
    if (!towel || towel.step >= towel.seq.length) return;
    const work = towel, q = work.q;
    if (k !== towel.seq[towel.step]) { toast(lv() >= 3 ? '啊，摺歪了～（露珊娜在旁邊偷笑）重來這一條吧' : '啊……摺歪了，重來這一條吧'); Object.assign(towel, { step: 0, w: 220, h: 150, rolled: false }); drawTowel(true); return; }
    if (k === 'lr') towel.w = Math.round(towel.w / 2); else if (k === 'ud') towel.h = Math.round(towel.h / 2); else { towel.rolled = true; towel.w = Math.max(towel.w, towel.h) * 0.7; towel.h = towel.w; }
    towel.step++;
    if (towel.step >= towel.seq.length) {
      q.n = (q.n || 0) + 1; save(st); hud(); drawTowel();
      if (isReady(q)) { toast('毛巾全部摺好了！回櫃台告訴露珊娜吧'); setTimeout(() => { if (towel === work) close(); }, 1100); return; }
      setTimeout(() => { if (towel === work) { newTowel(); drawTowel(); } }, 650); return;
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
    const pe = panel.querySelector('.pc-cook .plates'); setMarkup(pe, ph);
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
      if (isReady(c.q)) { cookMsg('三份早餐都做好了！'); toast(c.burnt ? `早餐做好了！（焦掉了 ${c.burnt} 個……）回櫃台告訴露珊娜吧` : '早餐做好了，一個都沒焦！回櫃台告訴露珊娜吧'); setTimeout(() => { if (cook === c) close(); }, 1400); }
      else cookMsg(`第 ${c.q.n} 份早餐完成！端到餐桌上了`);
    } else cookMsg(it.kind === 'toast' ? '吐司放到盤子上了' : '荷包蛋盛到盤子上了');
    drawCook();
  }
  panel.addEventListener('click', (e) => { if (mode !== 'cook') return; const b = e.target.closest('[data-cook]'); if (b) cookClick(b.dataset.cook); });

  // ---- 互動（E） ---------------------------------------------------------------------------------------------------
  const herbOK = world.herbs.map(() => true), herbBack = world.herbs.map(() => 0);   // 採過的月露薄荷：在世界時間 herbBack 長回來
  const investQ = () => activeWhere((g) => g.clues)[0];
  const deskQ = () => guildActives().find((q) => q.def.goal.docs && q.checkin && !isReady(q));
  const bookQ = () => innActives().find((q) => q.def.goal.docs && !isReady(q));
  const available = (it) => {
    const ia = innAvailable(it); if (ia !== undefined) return ia;
    if (it.kind === 'exploration') return !world.inside && st.side[it.id]==='active';
    if (it.kind === 'roomlook') return world.inside === 'room-small';
    if (it.kind === 'craft') return craftOpenHere(it.shop);
    if (it.kind === 'dust') return activeWhere((g) => g.clean).some((q) => q.def.goal.piles.includes(it.i) && !q.found.includes(it.i));
    if (it.kind === 'herb') return herbOK[it.i];
    if (it.kind === 'clue') return it.always || (!!investQ() && !investQ().found.includes(it.id));
    if (it.kind === 'desk') return !!deskQ();
    return true;
  };
  const interactionAt = (hp) => {
    let best = null, bd = Infinity;
    for (const it of inter) {
      const d = Math.hypot(hp.x-it.x,hp.z-it.z);
      if (d < it.r && d < bd && available(it) && (it.kind !== 'npc' || world.staffCounterReady?.(it) !== false)) { bd = d; best = it; }
    }
    for (const it of world.staffTargets || []) {
      const d = Math.hypot(hp.x-it.x,hp.z-it.z);
      if (d < it.r && d < bd && world.canReachStaff?.(it,hp)) { bd = d; best = it; }
    }
    return best;
  };
  const labelOf = (it) => innLabel(it) || shopLabel(it) || (it.kind === 'shop' ? SHOPS[it.type].name : it.kind === 'door' && it.to === 'room' && !guildOpen() ? '冒險者公會（打烊中・9:00 開門）' : it.label);
  const herbEntry = () => {
    const { nightStart, nightEnd, nightQuality } = MINT_HARVEST;
    const { min, day } = st.clock;
    const phaseQuality = world.moonPhase?.(day)?.harvestQuality;
    const quality = phaseQuality || (min >= nightStart || min < nightEnd ? nightQuality : null);
    return newEntry('moonHerb', quality ? { q: quality } : {});
  };
  const collectHerb = (it) => {
    const entry = herbEntry();
    if (!herbOK[it.i] || !addEntry(entry)) return false;
    herbOK[it.i] = false;
    herbBack[it.i] = worldMin() + RESPAWN_GM.herb;
    world.show(world.herbs[it.i], false);
    floatAt(it, `+ 月露薄荷${entry.q ? `（${entry.q}）` : ''}`, 'item');
    return true;
  };
  let giftMenu = null;
  const residentLine = (id,text,extra={}) => ({who:RESIDENTS[id]?.job && SHOP_NPC[id] ? 'shop_'+id : id,text,...extra});
  const preferencePage = (id, item) => {
    const value = preference(id,item,ITEMS[item].type);
    const speech = { love:'最喜歡', like:'很喜歡', dislike:'不太喜歡', hate:'真的很討厭' };
    const line = t(`我${speech[value]}「{item}」。`).replace('{item}',()=>t(ITEMS[item].name));
    return residentLine(id,line, { onRead:()=>{
      st.residents[id].known[item] = value;
      save(st);
    }});
  };
  const rememberedGreeting = id => {
    const r = st.residents[id];
    if (r.workDay === st.clock.day) return '今天多虧你幫忙，工作比平常順利。';
    if (r.giftDay === st.clock.day) return r.lastGift < 0 ? '今天的禮物我先收著。下次來聊聊天就好。' : '今天收到你的禮物，看到你又來了真高興。';
    if (r.chatDay === st.clock.day) return '你回來啦，今天還有什麼想聊的？';
    if (r.jobDone && st.clock.day-r.jobDone===1) return '昨天你交來的材料已經用上了。';
    if (r.giftDay && st.clock.day-r.giftDay===1 && r.lastGift>0) return '昨天的禮物我還記得。謝謝你。';
    if (r.points >= 100) return '是你啊！忙完手上的工作，我就有空陪你聊聊。';
    return '想聊聊嗎？';
  };
  // 探索支線的世界道具（lib/quest-art.js，由 Codex 提供）：互動提示用道具本身的名字；pickup＝撿起後道具消失，其餘留在原地可再看
  const PROP_LABELS = { chimes:'調查 · 鐘塔前的風鈴掛繩', ribbon:'拾取 · 淡紫色緞帶', tracks:'調查 · 木頭上的刻痕', wheat:'調查 · 預訂的麥袋', runes:'調查 · 風之祠的凹槽', stitches:'調查 · 池邊的布料試樣' };
  const PROP_OFFSET = { ribbon:[-1.4,1.3] };
  const PROP_PICKUP = { ribbon:'你把緞帶小心地捲好收進口袋，回去交給露珊娜吧。' };
  const explorationMarkers = Object.entries(EXPLORATIONS).flatMap(([id, def]) => {
    const point = H.spots[def.spot];
    if (!point) return [];
    const [x,z] = point;
    for (const [dx,dz] of [[0,3],[3,0],[0,-3],[-3,0],[0,5],[5,0],[0,-5],[-5,0],[0,0]]) {
      const surf = H.walk.surface(x+dx,z+dz);
      if (surf && surf.y < 0.8) return [{kind:'exploration', id, x:x+dx, z:z+dz, ground:surf.y, r:2.7, label:PROP_LABELS[id] ? t(PROP_LABELS[id]) : t('調查')+' · '+t(def.title)}];
    }
    return [];
  });
  inter.push(...explorationMarkers);
  const residentsAt = {erin:'冒險者公會櫃台',rosanna:'綿羊亭旅館櫃台',weapon:'武器店',food:'食品店',stone:'魔石店',tailor:'裁縫店'};
  const routes = {
    chimes:'到鎮上的鐘塔，繞到塔前找任務標記。',
    ribbon:'從中央噴水池往東穿過住宅區，再往北進入有史萊姆與月露薄荷的開闊草地。',
    tracks:'從中央廣場沿路往西進入迷夢森林，在迷夢熊附近的空地找刻痕。',
    wheat:'從中央噴水池往東穿過住宅區，再往北走到月光草原。找草原東側有紅屋頂和旋轉葉片的風車，調查風車外的標記。',
    runes:'從中央廣場沿路往西，在進入迷夢森林前找路旁的石造風之祠。',
    stitches:'到鎮中心的水晶噴水池，沿池邊找試樣標記。',
  };
  const jobRoutes = {
    food:'從中央噴水池往東穿過住宅區，再往北到月光草原。靠近月露薄荷按互動採集。',
    weapon:'到風鈴鎮周邊草地，打倒藍色史萊姆，再靠近掉落物按互動拾取。',
    tailor:'到鎮中心的噴水池旁，擊退小型風精靈，再靠近掉落物按互動拾取。',
  };
  const jobReward = id => st.residents[id].jobDone ? 6 : 12;
  const rewardLine = (affinity, money) => `${t('獎勵')} ${t('好感度')} +${affinity} · ${money} ${t('銅幣')}`;
  const returnLine = id => `${t('回報地點')} · ${t(residentsAt[id])} · ${t(npcProfiles[id].name)}`;
  let trackedExploration = null;
  const questMarker = document.createElement('div');
  questMarker.className = 'pc-quest-marker';
  questMarker.hidden = true;
  root.appendChild(questMarker);
  const explorationChoices = id => Object.entries(EXPLORATIONS).filter(([,d])=>d.npc===id).flatMap(([key,d])=>{
    const state = st.side[key];
    if (state === 'done' || !explorationMarkers.some(m=>m.id===key)) return [];
    if (state === 'ready') return [[`${t('回報')} · ${t(d.title)}`,()=>[residentLine(id,d.reply,{choices:[
      ['確認回報',()=>{
        if (st.side[key] !== 'ready') return null;
        st.side[key]='done'; if(trackedExploration===key) trackedExploration=null; affinityReward(id,20); st.money+=800; commit(); syncQuestProps();
        return [SYS(`${t('任務完成')} · ${t(d.title)}
${rewardLine(20,800)}`)];
      }],['稍後再說',()=>null],
    ]})]]];
    return [[d.title,()=>{
      if (state === 'active') { trackedExploration=key; return [SYS(routes[key])]; }
      return [residentLine(id,d.request),SYS(`${t(routes[key])}
${rewardLine(20,800)}`,{choices:[
        ['接受委託',()=>{st.side[key]='active'; trackedExploration=key; save(st); syncQuestProps(); return [SYS(routes[key])];}],
        ['稍後再說',()=>null],
      ]})];
    }]];
  });
  const affinityChoices = id => {
    const key = 'affinity_'+id, [title, first, last] = AFFINITY_SCENES[id];
    if (st.side[key] || st.residents[id].points < 100) return [];
    return [[title,()=>[residentLine(id,first),residentLine(id,last,{then:()=>{
      if (!st.side[key]) { st.side[key]='done'; affinityReward(id,15); commit(); }
      return null;
    }})]]];
  };
  const workChoices = id => {
    const job=SHOP_JOBS[id], r=st.residents[id];
    if (!job || (r.jobDone && st.clock.day-r.jobDone<3)) return [];
    const held = count(job.item);
    const pending = r.jobDay>r.jobDone;
    const material = `${t(ITEMS[job.item].name)} ${Math.min(held,job.amount)}/${job.amount}`;
    const label = pending && held>=job.amount ? `${t('交付')} · ${t(job.title)}` : job.title;
    return [[`${jobText('素材收購|Material purchases|素材の買い取り')} · ${t(label)}`,()=>{
      const affinity=jobReward(id);
      const details=`${material}
${t(jobRoutes[id])}
${returnLine(id)}
${rewardLine(affinity,job.reward)}`;
      if (!pending) return [residentLine(id,job.briefing),SYS(details,{choices:[
        ['接受委託',()=>{r.jobDay=st.clock.day; save(st); return [SYS(details)];}],['稍後再說',()=>null],
      ]})];
      if (held<job.amount) return [SYS(details)];
      return [SYS(details,{choices:[[`${t('確認交付')} · ${t(ITEMS[job.item].name)} ×${job.amount}`,()=>{
        if (r.jobDay<=r.jobDone || count(job.item)<job.amount) return null;
        remove(job.item,job.amount); r.jobDone=st.clock.day;
        if (r.workDay!==st.clock.day) {r.workDay=st.clock.day; r.work=0;}
        affinityReward(id,affinity); st.money+=job.reward; commit();
        return [SYS(`${t('任務完成')} · ${t(job.title)}
${rewardLine(affinity,job.reward)}`)];
      }],['稍後再說',()=>null]]})];
    }]];
  };
  const residentChoices = (id,marker) => [
    ...explorationChoices(id), ...affinityChoices(id), ...workChoices(id),
    ['贈送禮物',()=>{ giftMenu={id,marker,selected:null};open('gift');return null; }],
    ['查看委託',()=>{logTab='side';open('log');return null;}],
    ['居民資料',()=>{journalTab='npc';journalIndex=Object.keys(npcProfiles).indexOf(id);open('journal');return null;}],
  ];
  // 聊天：先閒話家常（每天換一個話題：居民開頭 → 你回應 → 居民接話），聊到相關的事才自然帶出一項喜好或厭惡（lib/resident-chat.js）
  const residentChatPages = id => {
    const firstToday=st.residents[id].chatDay!==st.clock.day, clue=residentChat(id);
    const topics=CHAT_TOPICS[id]||[], topic=topics.length ? topics[(st.clock.day*7+Object.keys(RESIDENTS).indexOf(id))%topics.length] : null;
    if (!topic) return [clue ? preferencePage(id,clue) : residentLine(id,rememberedGreeting(id))];
    if (!firstToday) return [residentLine(id,rememberedGreeting(id)),residentLine(id,topics[(st.clock.day+3)%topics.length][2])];
    const pages=[residentLine(id,topic[0]),{who:'hero',text:t(topic[1])},residentLine(id,topic[2])];
    if (clue) pages.push(CHAT_LEADS[id]?.[clue] ? residentLine(id,t(CHAT_LEADS[id][clue]),{onRead:()=>{ st.residents[id].known[clue]=preference(id,clue,ITEMS[clue].type); save(st); }}) : preferencePage(id,clue));
    return pages;
  };
  const residentMenu = (id,marker) => [residentLine(id,rememberedGreeting(id),{choices:[
    ['聊天',()=>residentChatPages(id)],
    ...residentChoices(id,marker),['離開',()=>null],
  ]})];
  const withResident = (id,pages,marker) => {
    const first=pages.find(page=>page.choices);
    if(!first||!RESIDENTS[id])return pages;
    return pages.map(page=>page===first?{...page,choices:[...page.choices,...residentChoices(id,marker)]}:page);
  };
  const giftAllowed = (entry) => {
    const item=entry&&ITEMS[entry.id];
    return item && item.price>0 && !['ticket','quest'].includes(item.type) && !['innVoucher','restTicket','practicePinwheel','storyCloak'].includes(entry.id)
      && !activeWhere(goal=>goal.item===entry.id).length;
  };
  function giftView() {
    const g=giftMenu,r=st.residents[g.id], chosen=g.selected;
    const options=st.bag.map((entry,i)=>giftAllowed(entry)?`<button class="pc-btn alt" data-gift="${i}">${iconSVG(ITEMS[entry.id])} ${ITEMS[entry.id].name} ×${entry.n}</button>`:'').join('');
    return `<div class="pc-head"><h2>送禮・${npcProfiles[g.id].name}</h2><button class="pc-close" data-act="close">取消</button></div>${
      r.giftDay===st.clock.day ? '<p>今天已送過禮物。</p>' : chosen ? `<p>要送出一份「${ITEMS[chosen.entry.id].name}」嗎？</p><button class="pc-btn" data-gift-confirm>確定送出</button> <button class="pc-btn alt" data-gift-back>重新選擇</button>` : `<div class="pc-gift-list">${options||'<p>背包裡沒有可贈送的物品。</p>'}</div>`}`;
  }
  panel.addEventListener('click',e=>{
    if(mode!=='gift'||!giftMenu)return;
    const g=giftMenu,r=st.residents[g.id], choice=e.target.closest('[data-gift]');
    if(choice){const i=Number(choice.dataset.gift),entry=st.bag[i];if(giftAllowed(entry)){g.selected={i,entry};render();}return;}
    if(e.target.closest('[data-gift-back]')){g.selected=null;render();return;}
    if(!e.target.closest('[data-gift-confirm]')||r.giftDay===st.clock.day||!g.selected||H.cinematic)return;
    const {i,entry}=g.selected;
    if(st.bag[i]!==entry||!giftAllowed(entry))return;
    const kind=preference(g.id,entry.id,ITEMS[entry.id].type),[,value,emote]=GIFT[kind];
    const bag=st.bag.slice(),next={...r,giftDay:st.clock.day,lastGift:value,
      known:{...r.known,[entry.id]:kind},points:Math.min(1000,Math.max(0,r.points+value))};
    if(entry.n===1)bag.splice(i,1);else bag[i]={...entry,n:entry.n-1};
    const residents={...st.residents,[g.id]:next};
    try{localStorage.setItem(SAVE,JSON.stringify({...st,bag,residents}));}
    catch{return toast('送禮未儲存，物品仍在背包。');}
    st.bag=bag;st.residents=residents;
    commit();close();
    world.emote?.(g.id,emote);
    const delight={erin:'這正是我喜歡的！我會留到忙完公會的工作再享用。',rosanna:'是、是我最喜歡的！……尾巴沒有在搖喔。',weapon:'這材料挑得好！你果然有眼光。',food:'這個太棒啦，正好能做成好吃的料理！',stone:'這是很難得的素材。多謝，我會好好研究。',tailor:'這質感真漂亮！我已經想好要搭哪一塊布了。'};
    const awkward={erin:'這份心意我收到了，這件東西就先放這裡。',rosanna:'啊……那個……我有點不習慣這個。',weapon:'心意我懂，不過這東西我實在用不上。',food:'哎呀，這個我恐怕不知道怎麼處理。',stone:'這份材料和我現在研究的方向不太合。',tailor:'嗯……這個好像和我的布料搭不起來呢。'};
    sayTo([residentLine(g.id,value<0?awkward[g.id]:kind==='love'?delight[g.id]:RESIDENTS[g.id].line)],true,g.marker);
  });
  // 閣樓小單人房（201）裡可以看看的東西
  let lanternLow = false;
  const roomLook = (id) => id === 'window' ? [
    SYS('（圓窗外是早晨的風鈴鎮。廣場中央的水晶噴泉閃著光，屋頂一片接一片。）'),
    SYS('（噴泉右上方有一棟紅色屋頂的房子，門口掛著交叉雙劍的招牌——那是冒險者公會。）'),
  ] : id === 'crate' ? [
    SYS('（木箱裡疊著幾條摺成三折的毛巾，摺角對得整整齊齊。）'),
    SYS('（最上面壓著一張手寫小卡：「祝您好眠。——綿羊亭」字寫得小小的，旁邊還畫了一隻有點歪的小綿羊。）'),
  ] : (lanternLow = !lanternLow) ? [SYS('（你把油燈的火調小了。房間暗了下來，窗外的風鈴聲聽起來更清楚了。）')]
    : [SYS('（你把油燈調亮了一點。木頭牆面映著暖暖的光。）')];
  const saidHello = new Set();
  let helloDay = st.clock.day;
  const interact = (it) => {
    if (!it || H.cinematic || dying || sleeping || mode === 'talk' || mode === 'chapter') return;
    if (it.kind==='exploration') {
      if (!available(it)) return;
      // 調查完成：追蹤改指向回報的居民；緞帶這類「拾取」道具撿起後就從地上消失
      st.side[it.id]='ready'; trackedExploration=it.id; save(st); syncQuestProps();
      sayTo([SYS(EXPLORATIONS[it.id].clue),...(PROP_PICKUP[it.id]?[SYS(PROP_PICKUP[it.id])]:[]),SYS(returnLine(EXPLORATIONS[it.id].npc))],true,it);
      return;
    }
    stopCharge();                                                 // 互動：中斷詠唱，保留選擇的魔法
    // 主線劇情優先：這位 NPC 有可觸發的劇情就播劇情（店內櫃台、巡查中的店員、街上的副本都算同一位）
    const npcKey = it.street || it.staffKey ? (it.shop || it.staffKey) : it.kind === 'npc' ? (it.shop || it.id) : null;
    if (npcKey && !(it.kind === 'npc' && it.shop && (shopLeaving || !shopOpen(it.shop)))) {
      const pages = story.talk(npcKey);
      if (pages) { storySay(pages, null, it.staffKey ? it : undefined); return; }
    }
    if (npcKey && !it.street && (it.shop ? craftOpenHere(it.shop) : npcKey === 'rosanna' ? world.inside === 'inn' : npcKey === 'erin' && world.inside === 'guild' && guildOpen())) {
      const thanks = shopJobs.deliver(npcKey);
      if (thanks) { sayTo([residentLine(npcKey, thanks)], false, it); return; }
    }
    if (helloDay!==st.clock.day) { saidHello.clear(); helloDay=st.clock.day; }
    if (npcKey && st.residents[npcKey] && !saidHello.has(npcKey)) {
      saidHello.add(npcKey);
      const r=st.residents[npcKey];
      if (r.giftDay===st.clock.day || r.workDay===st.clock.day) world.emote?.(npcKey,r.workDay===st.clock.day || r.lastGift>=0 ? 'note' : 'sweat');
    }
    if (it.street) {
      const id=it.staffKey;
      sayTo(residentMenu(id,it),true,it);
      return;
    }
    if (innInteract(it) || shopInteract(it)) {
      if (talk && it.staffKey) talk.staff = it;
      return;
    }
    if (it.kind === 'craft') {
      const active = shopJobs.list(it.shop).filter(id => id !== 'bread' && st.shopJobs[id].stage === 'active' && shopJobs.canPlay(it.shop, id));
      if (active.length) sayTo([residentLine(it.shop, jobText('今天要做什麼？|What are you working on?|何を作業しますか？'), { choices: [
        ...active.map(id => [shopJobs.title(id), () => { openShopJob(it.shop, id); return null; }]),
        [jobText('製作物品|Craft items|品物を作る'), () => { openCraft(it.shop); return null; }],
      ] })], true);                                               // sticky：站在工作區旁邊時，選單不會被「靠近其他互動點就關閉」的規則收掉
      else openCraft(it.shop);
    }
    else if (it.kind === 'shop') open('shop', it.type);
    else if (it.kind === 'board') open('board');
    else if (it.kind === 'npc') {
      sayTo(withResident(it.id,it.id === 'rosanna' ? rosannaMenu() : erinMenu(),it),false,it.staffKey ? it : undefined);
    }
    else if (it.kind === 'desk') openLedger(deskQ());
    else if (it.kind === 'roomlook') sayTo(roomLook(it.id), true, it);
    else if (it.kind === 'door') {
      if (it.to === 'room' && !guildOpen()) { toast(`冒險者公會已經打烊了（營業時間 ${hhmm(GUILD_OPEN)}～${hhmm(GUILD_CLOSE)}），現在是 ${hhmm(st.clock.min)}`); return; }
      world.go(it.to); toast(it.to === 'room' ? '進入了 冒險者公會' : it.to === 'inn' ? '進入了 旅館「綿羊亭」' : it.to === 'inn-up' ? '下樓回到了旅館大廳' : it.to.startsWith('inn2-') ? '回到了二樓走廊' : '回到了 風鈴鎮');
    }
    else if (it.kind === 'dust') { bump('clean', it.i); syncWorld(0); floatAt(it, '打掃乾淨！', 'item'); }
    else if (it.kind === 'herb') {
      if (!collectHerb(it)) return toast('現在無法採集月露薄荷');
      save(st); hud();
    } else if (it.kind === 'clue') {
      const pages = [SYS(CLUES[it.id])];
      const iq = investQ();
      if (iq && !it.always) { const had = iq.found.includes(it.id); bump('clue', it.id); if (!had) pages.push(SYS(`（調查進度 ${progress(iq)[0]}/3）`)); }
      sayTo(pages);
    }
  };
  // ---- 主線劇情（劇情系統.txt）：引擎在 lib/story.js，第一章事件在 lib/story-ch1.js -----------------------------------------
  // 劇情對話：沿用既有對話框；onEnd 在整段對話結束時呼叫一次
  const sceneFade=document.createElement('div');
  sceneFade.className='pc-scene-fade';root.appendChild(sceneFade);
  const emotes=new Map();
  const artMarks={alert:'！',shock:'！！',question:'？',heart:'♥',note:'♪',sweat:'◕',angry:'✦',quiet:'…',sleep:'Zz',idea:'✧',star:'★',tear:'◆'};
  world.emote=(id,icon,time=1.15)=>{
    const old=emotes.get(id);old?.el.remove();emotes.delete(id);
    if(icon==='affinity'){                                         // 好感增加：quest-art.js 的動畫愛心（模組還沒載入時用文字愛心）
      const el=document.createElement('span');el.className='pc-act-emote';el.dataset.icon='affinity';el.setAttribute('aria-hidden','true');
      if(questArt?.createAffinityHeart){try{el.append(questArt.createAffinityHeart());}catch{el.textContent='♥';}}else el.textContent='♥';
      root.appendChild(el);emotes.set(id,{el,time});return;
    }
    if(!artMarks[icon])return;
    const el=document.createElement('span');el.className='pc-act-emote';el.dataset.icon=icon;el.textContent=artMarks[icon];
    el.setAttribute('aria-hidden','true');root.appendChild(el);
    emotes.set(id,{el,time});
  };
  const tickEmotes=(dt)=>{
    for(const [id,e] of emotes){
      e.time-=dt;
      const actor=world.stageActor?.(id);
      if(e.time<=0){e.el.remove();emotes.delete(id);continue;}
      e.el.hidden=!actor||!actor.visible;
      if(!e.el.hidden){
        const p=actor.position;
        const [x,y]=toScreen(p.x,p.y+(id==='bear'?6.6:id==='rosanna'?4.8:5.7),p.z);
        e.el.style.left=x+'px';e.el.style.top=y+'px';
      }
    }
  };
  // 探索支線的世界道具：lib/quest-art.js（Codex 提供）載入後，在每個調查點放一個道具；載入失敗時只是沒有道具，任務照常進行
  let questArt=null;
  const questProps={};
  // 進行中（active）：道具立著等人調查；已調查（ready）：拾取類消失、調查類留在原地；完成或未接：收起
  function syncQuestProps(){
    for(const [id,obj] of Object.entries(questProps)){
      const state=st.side[id];
      obj.visible=state==='active'||(state==='ready'&&!PROP_PICKUP[id]);
    }
  }
  import('./lib/quest-art.js').then((mod)=>{
    questArt=mod;
    for(const m of explorationMarkers){
      try{
        // 道具放在調查點旁（仍在 2.7 的互動半徑內）：站在調查點時不會被角色擋住；個別道具避開附近的布景（緞帶旁有水晶）
        const [ox,oz]=PROP_OFFSET[m.id]||[1.5,0];
        const obj=mod.createQuestPropArt?.(THREE,H.scene,{id:m.id,x:m.x+ox,z:m.z+oz,y:(m.ground||0)+0.12});
        if(obj){if(!obj.parent)H.scene.add(obj);obj.visible=false;questProps[m.id]=obj;}
      }catch(err){console.warn('quest prop',m.id,err);}
    }
    syncQuestProps();
  }).catch((err)=>console.warn('quest-art.js 未載入，探索道具不顯示',err));
  const resolveStagePoint=(value)=>typeof value==='function'?value():typeof value==='string'?world.stageAnchor?.(value):value;
  const director=createDirector({
    lock(on){H.cinematic=on;if(on){window.__papercraft?.steer(null);dispatchEvent(new Event('blur'));}},
    reset(){H.cinematic=false;world.stageFocus=null;world.stageZoom=1;sceneFade.style.opacity=0;},
    move:(id,to,dt)=>world.stageMove(id,resolveStagePoint(to),dt),
    face:(id,target,angle)=>world.stageFace(id,target,angle),
    go:to=>world.go(to),spawn:(id,at)=>world.stageSpawn(id,resolveStagePoint(at)),remove:id=>world.stageRemove(id),
    camera:target=>{world.stageFocus=world.stageAnchor?.(target)||target;},zoom:value=>{world.stageZoom=value||1;},
    emote:(id,icon,time)=>world.emote(id,icon,time),
    pose:(id,state)=>{const b=bosses.find(x=>x.kind===id);if(b?.parts?.calm){b.parts.calm.visible=state!=='awake';b.parts.rage.visible=state==='awake';}},
    fade(on,time){sceneFade.style.transitionDuration=time+'s';sceneFade.style.opacity=on?1:0;},
    dialogue:pages=>new Promise(resolve=>storySay(pages,resolve)),
    sound:()=>FX().ready('風',castPoint()),
    follow(actor,target,dt){
      const p=world.stagePosition(target),q=world.stagePosition(actor);
      if(!p||!q||Math.hypot(p.x-q.x,p.z-q.z)<1.9)return;
      const point=[p.x,p.z];
      const previous=world.followTarget;
      if(!previous||Math.hypot(previous[0]-p.x,previous[1]-p.z)>.9)world.followTarget=point;
      world.stageMove(actor,world.followTarget,dt);
    },
    give:(id,n,key)=>story.ctx.grant(key,()=>storyApi.give(id,n)),
    take:(id,n,key)=>story.ctx.grant(key,()=>count(id)>=n&&remove(id,n)),
    quest:(id,value)=>{st.side[id]=value;save(st);},
    affection:(id,n,key)=>story.ctx.grant(key,()=>residentGain(id,n)),
    flag:(id,value)=>story.ctx.set(id,value),
  });
  const storySay = (pages, onEnd = null, staff = undefined) => {
    const prev = talkDone;
    talkDone = () => { prev?.(); onEnd?.(); };
    sayTo(pages, true, staff);                                      // 劇情對話不因靠近門或其他互動點而自動關閉
  };
  // 不擋畫面的教學提示（不強制、不停止移動；點一下或幾秒後自動收起）
  const hintEl = document.createElement('div'); hintEl.className = 'pc-hint'; hintEl.dataset.caption = t('小提示'); hintEl.hidden = true; root.appendChild(hintEl);
  let hintTimer = 0;
  const showHint = (text, secs = 9) => { hintEl.textContent = t(text); hintEl.hidden = false; clearTimeout(hintTimer); hintTimer = setTimeout(() => { hintEl.hidden = true; }, secs * 1000); };
  hintEl.addEventListener('click', () => { hintEl.hidden = true; });
  // 冒險者登記表：姓名＋兩種天生屬性（確認前不保存；所有數值直接讀魔法資料庫）
  let reg = null;                                                   // { name, picks: [屬性], confirm, done(name, talents) }
  const REG_EFFECT = { bind: '命中的一般魔物會被束縛', wet: '命中後目標濕潤、移動變慢', para: '命中後目標短暫麻痺', burn: '命中後目標持續燃燒', knock: '命中後把目標吹退', break: '命中後降低目標防禦', pierce: '命中時穿透部分防禦' };
  function registerView() {
    const card = (el) => {
      const id = START_SPELLS[el], s = SPELLS[id], type = spellType(s), on = reg.picks.includes(el);
      const power = type === 'heal' ? `治療 ${s.power}` : type === 'gather' ? '無傷害' : `基礎傷害 ${s.damage}`;
      const use = type === 'gather' ? '把落點附近的月露薄荷與掉落物捲進背包，適合採集與撿拾。' : type === 'heal' ? '對自己施放，回復生命。' : `${REG_EFFECT[s.effect] || '對落點範圍造成傷害'}。`;
      return `<button type="button" class="pc-reg-card ${on ? 'on' : ''}" data-reg-el="${el}" aria-pressed="${on}" style="--element:${ELEMENTS[el].color}">
        <span class="el"><i>${ELEMENT_ICONS[el] || ELEMENTS[el].rune}</i><b>${el}屬性</b></span>
        <span class="sp">${spellIcon(id)}<b>${s.name}</b><small>${TYPE_LABEL[type]}</small></span>
        <span class="nums">${t(power)} · ${t('魔力')} ${s.cost}${s.range ? ` · ${t('射程')} ${s.range}` : ''}</span>
        <span class="use">${use}${s.research?.note ? `<br><i>${escHTML(t(s.research.note))}</i>` : ''}</span></button>`;
    };
    const names = reg.picks.map((el) => t(SPELLS[START_SPELLS[el]].name));
    const elements = reg.picks.map(t).join('、');
    const waterWind = reg.picks.length === 2 && reg.picks.every((el) => spellType(SPELLS[START_SPELLS[el]]) !== 'attack');
    const ready = reg.name.trim() && reg.picks.length === 2;
    if (reg.confirm) return `<div class="pc-reg"><div class="pc-head"><h2>冒險者登記表・確認</h2><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">Esc</span></button></div>
      <div class="pc-reg-sheet"><p>姓名：<b data-no-i18n>${escHTML(reg.name.trim())}</b></p><p>天生魔法屬性：<b>${elements}</b></p><p>登記後立即習得：<b>${names.join('、')}</b></p>
      <p class="pc-reg-note">確認後就會蓋上公會印章，姓名與天生屬性之後不能再更改。</p>
      <div class="pc-reg-actions"><button class="pc-btn alt" data-reg-back>返回修改</button><button class="pc-btn" data-reg-ok>確定登記</button></div></div></div>`;
    return `<div class="pc-reg"><div class="pc-head"><h2>冒險者登記表</h2><div class="pc-say">寫下名字，再選兩種你天生擅長的魔法屬性。</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">Esc</span></button></div>
      <label class="pc-reg-name">冒險者姓名 <input data-reg-name maxlength="12" placeholder="你的名字" value="${escHTML(reg.name)}"></label>
      ${reg.locked ? `<p class="pc-reg-warn">你之前已經確定天生屬性為「${elements}」，登記時直接沿用，不需要重新選擇。</p>` : ''}
      <p class="pc-reg-note">天生屬性只代表你擅長的魔法屬性（研究素材與費用較省、熟練較快）。其他屬性的魔法，日後仍可透過魔法研究習得。</p>
      <div class="pc-reg-grid">${Object.keys(START_SPELLS).map(card).join('')}</div>
      ${waterWind ? '<p class="pc-reg-warn">您目前選擇的兩種初始魔法皆不具備攻擊能力，建議購買武器進行戰鬥。</p>' : ''}
      <div class="pc-reg-foot"><span>${t(`已選 ${reg.picks.length}／2`)}${names.length ? `　${t('即將獲得：')} ${names.join('、')}` : ''}</span><button class="pc-btn" data-reg-next ${ready ? '' : 'disabled'}>確認登記資料</button></div></div>`;
  }
  panel.addEventListener('input', (e) => { if (mode === 'register' && e.target.matches('[data-reg-name]')) { reg.name = e.target.value; const b = panel.querySelector('[data-reg-next]'); if (b) b.disabled = !(reg.name.trim() && reg.picks.length === 2); } });
  panel.addEventListener('keydown', (e) => { if (mode === 'register' && e.target.matches('[data-reg-name]')) e.stopPropagation(); });
  panel.addEventListener('click', (e) => {
    if (mode !== 'register' || !reg) return;
    const card = e.target.closest('[data-reg-el]');
    if (card) {
      if (reg.locked) return toast('你的天生屬性之前已經確定了，登記時沿用原本的屬性');
      const el = card.dataset.regEl, i = reg.picks.indexOf(el);
      if (i >= 0) reg.picks.splice(i, 1); else if (reg.picks.length < 2) reg.picks.push(el); else return toast('最多選擇兩種屬性；先點一張已選的卡片取消');
      render(); return;
    }
    if (e.target.closest('[data-reg-next]')) { if (reg.name.trim() && reg.picks.length === 2) { reg.confirm = true; render(); } return; }
    if (e.target.closest('[data-reg-back]')) { reg.confirm = false; render(); return; }
    if (e.target.closest('[data-reg-ok]')) {
      const name = reg.name.trim().slice(0, 12), talents = [...reg.picks], done = reg.done;
      if (!name || talents.length !== 2 || new Set(talents).size !== 2 || !talents.every((el) => Object.hasOwn(START_SPELLS, el))) return;
      reg = null; close(); done(name, talents);
    }
  });
  // 劇情可用的遊戲功能（lib/story-ch1.js 透過 ctx.api 呼叫）
  const storyApi = {
    st, spells: SPELLS, items: ITEMS, guildHours: [GUILD_OPEN, GUILD_CLOSE], hhmm,
    save: () => save(st), changed: () => hud(), toast, hint: showHint, key: keyText,
    count: (id) => id === 'innVoucher' ? voucherCount() : count(id),
    learned: (id) => learned(st.magic, id),
    rank: () => rankOf(st.guild.pts), kills: (tpl) => st.done[tpl] || 0,
    affinity: (npc) => st.residents[npc]?.points ?? null,
    stage: world.stageAnchor,
    point: (id) => world.stagePosition(id),
    idle: () => !H.cinematic && !mode && !talk && !sleeping && !dying && !!H.hero && !shopLeaving,
    say: (pages, onEnd) => storySay(pages, onEnd),
    inside: () => world.inside, go: (place) => world.go(place),
    shopOpen, guildOpen,
    // 劇情獎勵：背包放不下就進暫存區，不會遺失
    give(id, n = 1) {
      if (!ITEMS[id]) return false;
      const proto = newEntry(id);
      if (!addEntry(proto, n)) { st.mailbox.push({ ...proto, n }); st.journal.item[id] = true; toast(`背包滿了，${ITEMS[id].name} 先放進暫存區（整理背包後會自動放回）`); }
      commit(); return true;
    },
    // 休息完成時與劇情旗標一起儲存，以免券先扣而進度尚未存下。
    take(id, n = 1) {
      if (id !== 'innVoucher' || count(id) >= n) return remove(id, n);
      const index = st.mailbox.findIndex(item => item.id === id && item.n >= n);
      if (index < 0) return false;
      const item = st.mailbox[index];
      item.n -= n;
      if (!item.n) st.mailbox.splice(index, 1);
      return true;
    },
    sleep: (mins, msg, onDone, onAfter) => doSleep(mins, msg, onDone, onAfter),
    // 既有存檔已在魔法研究選過天生屬性：沿用原本的屬性，登記只補姓名（不讓玩家重複設定）
    openRegister(done) { if (mode) close(); const locked = st.magic.talentsChosen === true; reg = { name: '', picks: locked ? [...st.magic.talents] : [], locked, confirm: false, done }; open('register'); setTimeout(() => panel.querySelector('[data-reg-name]')?.focus(), 60); },
    register(name, talents, spells) {
      st.guild = { ...st.guild, reg: true, name, pts: st.guild.pts || 0 };
      st.magic.talents = [...talents]; st.magic.talentsChosen = true;
      for (const id of spells) {
        const init = Math.round(capXP() * talentOf(SPELLS[id].element).initXP);
        st.magic.records[id] = { trials: 0, ...(st.magic.records[id] || {}), xp: Math.max(st.magic.records[id]?.xp || 0, init), mastered: true };
        if (!st.hot.includes(id)) { const slot = st.hot.indexOf(null); if (slot >= 0) st.hot[slot] = id; }
        const page = st.magic.wheel.pages[0], wslot = page.indexOf(null);
        if (!page.includes(id) && wslot >= 0) page[wslot] = id;
      }
      commit();
    },
    dummyAt: () => (world.dummy ? { x: world.dummy.x, z: world.dummy.z, room: world.dummy.room || 'outdoor' } : null),
    slimeQuest,
    weaponShop: () => open('shop', 'weapon'),
    grantResearchMaterials(ctx) {
      for (const r of teachingRecipes) {
        if (learned(st.magic, r.id)) continue;
        for (const [id, n] of Object.entries(recipeCosts(r).materials)) {
          // 舊研究紀錄可能把消耗折到零，但放卡仍須持有一份素材。
          if (n > 0 || count(id) === 0) ctx.grant('ms08_' + id, () => storyApi.give(id, Math.max(1, n)));
        }
      }
    },
    hasStoryCloak: () => ['storyCloak', 'travelCloak'].some((id) =>
      count(id) > 0 || gid('cloak') === id || st.mailbox.some((e) => e.id === id)),
    grantStoryCloak: (ctx) => ctx.grant('ms09_cloak', () => storyApi.give('storyCloak')),
    chapterBanner: () => {
      open('chapter');
      setTimeout(() => { if (mode === 'chapter') close(); }, 3200);
    },
  };
  story = createStory({ api: storyApi, chapters: [CHAPTER1] });
  // 訓練木樁與練習用紙風車：只在「魔法的第一課」進行中出現；紙風車被撿走或過期就再放一個（沒有價值，不會變成可刷的資源）
  let storyT = 0, storyPlace = world.inside;
  const finishSide = (id) => {
    const def=SIDE_QUESTS[id];
    if(st.side[id]==='done')return;
    if(def.reward) story.ctx.grant('side_'+id,()=>storyApi.give(def.reward));
    residentGain(def.npc,def.award);
    st.side[id]='done';save(st);hud();
  };
  const sideReady = (def) => story.isDone(def.main) && st.residents[def.npc].points>=def.min
    && (!def.prior||st.side[def.prior]==='done');
  const sceneOp = (op,opts={})=>({op,...opts});
  const sideStep = (dt) => {
    if(!H.hero||mode||sleeping||dying||H.cinematic)return;
    const p=H.hero.group.position, bear=bosses.find(b=>b.kind==='bear');
    if(!st.side.drawer&&world.inside==='inn'&&sideReady(SIDE_QUESTS.drawer)){
      storySay([residentLine('rosanna','♪……這片好嫩。',{scene:[
        sceneOp('cameraFocus',{target:'rosanna'}),sceneOp('faceTo',{actor:'rosanna',angle:3.14}),
        sceneOp('emote',{actor:'rosanna',icon:'note'}),sceneOp('wait',{time:.65}),
        sceneOp('faceTo',{actor:'rosanna',target:'hero'}),sceneOp('emote',{actor:'rosanna',icon:'alert'}),
        sceneOp('wait',{time:.35}),
      ]}),residentLine('rosanna','呀！你、你看到抽屜裡的嫩草了嗎？',{choices:[
        ['我會替妳保密。',()=>drawerEnd('謝謝……新鮮的月露薄荷也很合我的口味。')],
        ['原來妳喜歡嫩草呀。',()=>drawerEnd('嗯……新鮮的月露薄荷，我也很喜歡。')],
      ]})]);
      return;
    }
    // 賽洛斐爾好感 2 心：分享今天從艾爾維亞城進貨的次元道具箱（之後才在魔石店上架），順便讓玩家對王都產生好奇
    if(!st.side.imports&&world.inside==='shop-stone'&&shopOpen('stone')&&!shopLeaving&&sideReady(SIDE_QUESTS.imports)){
      const SE=(text,extra)=>residentLine('stone',t(text),extra), ME=(text)=>({who:'hero',text:t(text)});
      const tail=[
        SE('……說太多了。'),
        SE('等你的冒險者等級再高一些，公會會發給你前往王都的通行證。到時候，你就能親眼看看。'),
        SE('至於這個箱子……價格不便宜，要二十萬金幣。我只替你保留。',{scene:[sceneOp('emote',{actor:'stone',icon:'quiet'})]}),
        SE('哪天你存夠了，再來找我。……我會把它擦得一塵不染，等你。',{then:()=>{finishSide('imports');toast(t('魔石店的商品多了「次元道具箱」'));return null;}}),
      ];
      storySay([
        SE('……你來了。正好。',{scene:[
          sceneOp('faceTo',{actor:'stone',target:'hero'}),sceneOp('emote',{actor:'stone',icon:'idea'}),
          sceneOp('moveTo',{actor:'stone',to:()=>[p.x,p.z-2.2],timeout:4}),sceneOp('faceTo',{actor:'stone',target:'hero'}),sceneOp('faceTo',{actor:'hero',target:'stone'}),
        ]}),
        SE('今天早上，商隊從艾爾維亞城回來了。我託他們帶了一批貨。'),
        SE('這些東西，我平常不會拿給客人看。……不過，你不一樣。'),
        {who:'sys',text:t('（賽洛斐爾從櫃台下搬出一只刻著銀色紋路的木箱，小心地掀開蓋子。箱子裡什麼都沒有——卻深得看不見底。）')},
        SE('王都魔導工坊的新作，「次元道具箱」。箱子裡摺疊著一個小小的空間。'),
        SE('綁定之後，不論放進多少東西，背包都不會再被塞滿。'),
        ME('裡面……真的有另一個空間？'),
        SE('王都的空間魔法師說，那是「把一張紙摺到無限小」的術式。……我研究了三個晚上，也只看懂一半。'),
        SE('艾爾維亞城就是這樣的地方。街上的魔導燈整夜不熄，魔導學院的鐘塔，比風鈴鎮的鐘塔還要高上三倍。'),
        SE('市集裡賣的魔石，有些連我都叫不出名字。聽說還有人和魔物訂下契約，牽著牠們在大街上散步。'),
        SE('城外的牧場養著綿鈴獸——走起路來，身上的毛會像風鈴一樣叮噹作響。露珊娜要是看見了，大概會高興得說不出話。',{choices:[
          ['好想去艾爾維亞城看看。',()=>[SE('……我就知道你會這麼說。'),...tail]],
          ['王都的魔石，比你磨的還好嗎？',()=>[SE('……切面還差得遠。',{scene:[sceneOp('emote',{actor:'stone',icon:'note'})]}),SE('不過，那裡的原石確實是好東西。哪天你進城，替我挑幾顆回來。'),...tail]],
        ]}),
      ]);
      return;
    }
    if(!bear)return;
    const grass=world.stageAnchor('bearGrass');
    const nearGrass=!world.inside&&grass&&Math.hypot(p.x-grass[0],p.z-grass[1])<10;
    if(!st.side.rescue&&nearGrass&&!bear.dead&&sideReady(SIDE_QUESTS.rescue)&&stats().hp>=100){
      const home=bear.h.group.position;
      storySay([residentLine('rosanna','這一帶的嫩草……呀！救、救命！',{scene:[
        sceneOp('spawnActor',{actor:'rosanna',at:grass}),sceneOp('cameraFocus',{target:'rosanna'}),
        sceneOp('emote',{actor:'rosanna',icon:'note'}),sceneOp('wait',{time:.55}),
        sceneOp('cameraMove',{target:'bear'}),sceneOp('emote',{actor:'bear',icon:'sleep',time:2}),
        sceneOp('moveTo',{actor:'rosanna',to:[home.x+3,home.z+1],timeout:3}),
        sceneOp('emote',{actor:'bear',icon:'question'}),sceneOp('actorState',{actor:'bear',state:'awake'}),sceneOp('emote',{actor:'rosanna',icon:'shock'}),
        sceneOp('parallel',{steps:[
          sceneOp('moveTo',{actor:'rosanna',to:grass,timeout:3}),
          sceneOp('moveTo',{actor:'bear',to:[grass[0]-3,grass[1]-1],timeout:3})
        ]}),sceneOp('cameraFocus',{target:'hero'}),
      ],then:()=>{st.side.rescue='battle';save(st);wakeBear(bear);toast('救援目標・擊退迷夢熊');return null;}})]);
      return;
    }
    if(st.side.rescue==='battle'){
      if(bear.dead){
        st.side.rescue='escort';save(st);hud();
        world.stageSpawn('rosanna',grass);
        storySay([residentLine('rosanna','嗚……謝謝你。我、我可以跟著你回綿羊亭嗎？',{scene:[
          sceneOp('cameraFocus',{target:'rosanna'}),sceneOp('emote',{actor:'rosanna',icon:'tear'}),sceneOp('wait',{time:.7}),
        ]})]);
      }else if(nearGrass&&bear.state==='calm')wakeBear(bear);
    } else if(st.side.rescue==='escort'){
      if(world.inside==='inn'){
        storySay([residentLine('rosanna','終於回來了……這張綿羊亭休息券，請你收下！',{scene:[
          sceneOp('faceTo',{actor:'rosanna',target:'hero'}),sceneOp('emote',{actor:'rosanna',icon:'heart'}),
          sceneOp('playSound')
        ],then:()=>{finishSide('rescue');toast('獲得綿羊亭休息券');return null;}})]);
      } else if(!world.inside){
        if(!world.stagePosition('rosanna')||nearGrass)world.stageSpawn('rosanna',nearGrass?grass:[p.x,p.z+2]);
        const actor=world.stagePosition('rosanna');
        if(actor&&Math.hypot(actor.x-p.x,actor.z-p.z)>2.6){
          const old=world.escortTo;
          if(!old||Math.hypot(old[0]-p.x,old[1]-p.z)>.9)world.escortTo=[p.x,p.z];
          world.stageMove('rosanna',world.escortTo,dt);
        }
      }
    }
  };
  const drawerEnd=(line)=>{
    st.residents.rosanna.known.moonHerb=preference('rosanna','moonHerb',ITEMS.moonHerb.type);
    finishSide('drawer');
    return [residentLine('rosanna',line)];
  };
  const storyStep = (dt) => {
    if (storyPlace !== world.inside) {
      if (storyPlace === 'guild' && (mode === 'talk' || mode === 'register')) close();
      if (storyPlace === 'shop-weapon' && mode === 'talk') endTalk();
      storyPlace = world.inside;
      if(storyPlace==='guild'&&!mode&&!st.story.flags.ms03_intro&&story.main()?.id==='MS01_03'){
        const pages=story.talk('erin');if(pages)storySay(pages);
      }
    }
    story.tick();
    sideStep(dt);
    if ((storyT -= dt) > 0) return; storyT = 0.5;
    if (story.main()?.id === 'MS01_07') refreshBoard();
    const lesson = story.main()?.wantsDummy === true, d = world.dummy;
    if (d && lesson !== !!d.h._shown) { d.h._shown = lesson; world.show(d.h, lesson, 0.1); }
    // 練習用紙風車不留在背包（任務道具不能丟）：用手撿起來的放回練習點，教學結束後收回
    if (count('practicePinwheel') && !mode) { remove('practicePinwheel', count('practicePinwheel')); commit(); if (lesson && String(st.story.flags.startSpells || '').split(',').some((id) => SPELLS[id]?.kind === 'gather' && !st.story.flags['prac_' + id])) toast('艾琳把紙風車放回木樁旁了——用「微風採集」把它捲過來吧'); }
    const room = d?.room || 'outdoor';
    if (!lesson || !d || mapKey() !== room) return;
    const ids = String(st.story.flags.startSpells || '').split(',');
    const need = ids.some((id) => SPELLS[id] && spellType(SPELLS[id]) === 'gather' && st.story.flags['prac_' + id] !== true);
    if (need && !st.ground.some((g) => g.id === 'practicePinwheel' && g.map === room && g.expires > Date.now())) {
      spawnGround(newEntry('practicePinwheel'), 1, d.x + 2.4, d.z + 1.2, 'drop', 0.6);
    }
  };
  // 練習用紙風車的標籤：教學進行中浮在紙風車上方，一眼就知道微風採集要捲的是哪個
  const pinTag = document.createElement('div'); pinTag.className = 'pc-quest-marker pc-pin-tag'; pinTag.hidden = true; root.appendChild(pinTag);
  const renderPinTag = () => {
    const g = !mode && story.main()?.wantsDummy && st.ground.find((x) => x.id === 'practicePinwheel' && x.map === mapKey() && x.expires > Date.now());
    pinTag.hidden = !g;
    if (!g) return;
    const [x, y] = toScreen(g.x, 1.6, g.z);
    pinTag.style.transform = `translate(${x}px,${y}px)`;
    const label = '▼ ' + t('練習用紙風車');
    if (pinTag.textContent !== label) pinTag.textContent = label;
  };
  // 全新角色：開場站在食品店門口（第一次載入時放一次）
  if (!st.story.legacy && !story.isDone('MS01_01') && !st.story.flags.placed) {
    if(!world.inside){const p=world.stageAnchor?.('foodApproach');if(p)window.__papercraft?.place(...p);else world.go('town-shop-food');}
    st.story.flags.placed=true;save(st);
  }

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
      if (L.typed && !L.cells.some((c) => c.length)) { g.fillStyle = '#3a2a4a'; g.font = 'bold 38px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...L.typed].slice(0, CELLS).forEach((ch, k) => g.fillText(ch, k * CW + CW / 2, CH / 2 + 2)); }
    };
    L.redraw = redraw; redraw();
    let cur = null, erasing = false, timer = null;
    L.dirty = new Set();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (CELLS * CW / r.width), y: (e.clientY - r.top) * (CH / r.height) }; };
    const recognizeSoon = () => { clearTimeout(timer); timer = setTimeout(() => { if (!cv.isConnected) return; for (const k of L.dirty) L.digits[k] = recognizeDigit(L.cells[k]); L.dirty.clear(); showReading(li); }, 300); };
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
      g.fillStyle = '#2a1a30'; g.font = 'bold 40px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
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
    if (isReady(q)) { toast(q.def.inn ? '住宿名冊全部核對完成！回綿羊亭櫃台告訴露珊娜吧' : '帳簿全部核對完成！回櫃台向艾琳回報吧'); syncWorld(); const submitted = ledger; setTimeout(() => { if (ledger === submitted) close(); }, 1400); }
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
    spirit: '小型風精靈在廣場的噴泉附近飄來飄去。', herb: '到東邊的月光草原，找銀綠色葉片與淡紫色花穗，靠近按 E 採集。', feather: '擊退廣場上的小型風精靈，有機會掉落風靈羽。',
    gel: '擊倒史萊姆有機會掉落史萊姆凝膠。', acid: '擊倒藍綠色史萊姆有機會掉落酸性膠液。', clean: '冒險者公會大廳地板上的灰塵堆，靠近按 E 打掃。',
    invest: '廣場的魔法陣、攤位的遮棚、路燈，靠近按 E 調查。', beetles: '村子西邊的甲蟲平原，霸甲蟲王的周圍。',
    boss_bear: '沿著西邊的土路走，過了「迷夢森林」的路牌，森林深處的空地上。牠在睡覺——一被吵醒就會爆走！',
    boss_king: '再往西走到「甲蟲平原」，焦黑的田地中央。注意地上的紅圈，那是炮彈的落點！',
    boss_spider: '最西邊的「紫晶礦坑」。被電網打中會被束縛、麻痺；風屬性法術可打出弱點傷害，風之加護或風之結晶也能讓武器攻擊帶有風屬性。',
    mat_pelt: '擊倒迷夢熊必定掉落迷夢熊毛皮。', mat_silk: '擊倒紫霆蛛后必定掉落帶電蛛絲。', mat_armor: '擊倒霸甲蟲王必定掉落霸甲蟲硬甲。', mat_shell: '擊倒甲蟲平原的糞甲蟲寶有機會掉落。',
    'inn-beds': '走綿羊亭的樓梯上二樓，201、202、203 三間客房的床都要整理（靠近按 E）。', 'inn-sheets': '上二樓到指定的客房拆床單 → 旅館外面西邊院子的洗衣桶洗 → 旁邊的曬衣架晾。', 'inn-towels': '綿羊亭左前方的毛巾籃，按 E 開始摺。',
    'inn-register': '綿羊亭中間的小書桌上有住宿名冊，按 E 開始登記。', 'inn-lost': '撿起大廳各處的遺失物，再放進櫃台旁的失物招領箱。', 'inn-breakfast': '早上 5:00～10:00 到綿羊亭左後方的爐灶按 E：烤吐司、煎荷包蛋，做好三份早餐。' };
  const hintOf = (q) => q.def.tpl === 'docs' ? (q.checkin ? '到公會大廳左邊的桌子（帳簿和計算機），靠近按 E 開始核對。' : '先到廣場東北方紅屋頂的公會櫃台找艾琳報到。') : HINTS[q.def.tpl];
  let logTab = 'main';
  function logView() {
    const act = actives(), done = Object.entries(st.done);
    const reward = (d) => `${moneyHTML(d.reward.money)}${(d.reward.items || []).map((id) => `＋${ITEMS[id].name}`).join('')}`;
    const status = story.status(1), current = status.current;
    const main = `<div class="q"><h3>${t(status.number)}　${t(status.chapter)}</h3>
      <p>${status.done ? '已完成' : '進行中'}</p>
      ${current ? `<h3>${t(current.title)}</h3><p>${t(current.objective)}</p><p>${t('目標 NPC')} · ${t(current.npc)}<br>${t('位置')} · ${t(current.where)}</p>` : ''}
      <button class="pc-btn alt" data-act="story-track" aria-pressed="${st.story.track}">${t('追蹤主線')} · ${t(st.story.track ? '開啟' : '關閉')}</button>
      <ul>${status.steps.map((step) => `<li>${t(step.done ? '已完成' : step.current ? '進行中' : '未完成')} · ${t(step.title)}</li>`).join('')}</ul>
      ${status.optional.map((step) => `<p>${t('選擇性教學')} · ${t(step.title)}<br>${t(step.objective)} (${t(step.where)})</p>`).join('')}</div>`;
    const shopWork = shopJobs.list().map(id => `<div class="pc-card"><b>${shopJobs.title(id)}</b><span data-shop-job="${id}">${shopJobs.status(id)}</span></div>`).join('')
      || `<p class="pc-empty">${jobText('目前沒有店家委託。|No active shop jobs.|受注中の店の依頼はありません。')}</p>`;
    const guild = `
      ${act.length ? act.map((q) => { const d = q.def, [a, b] = progress(q), r = a >= b; return `<div class="q"><span class="pc-tag" style="background:${QTYPE[d.type]}">${d.type}</span><span class="pc-tag" style="background:#8a7a6a">第 ${d.day} 天的委託</span>
        <h3>${d.title}${r ? '　✔' : ''}</h3><div class="pc-desc">委託人：${d.client}</div><p>${d.desc}</p><div class="prog"><i style="width:${Math.round(a / b * 100)}%"></i></div>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13px;font-weight:700"><span>進度 ${a} / ${b}</span><span>報酬：${reward(d)}</span></div>
        <div class="hint">${r ? (d.inn ? '✔ 條件達成！回綿羊亭櫃台找露珊娜回報（24 小時營業）' : '✔ 條件達成！回廣場東北方紅屋頂的冒險者公會找艾琳回報（營業 9:00～22:00）') : '提示：' + hintOf(q)}</div></div>`; }).join('')
        : `<div class="pc-empty">目前沒有接取的任務。到冒險者公會的任務公佈欄看看吧！（營業 9:00～22:00）</div>`}
      ${done.length ? `<p class="pc-sub" style="margin-top:14px">完成紀錄</p><div class="pc-desc">${done.map(([tpl, n]) => `${QUEST_TPL[tpl] ? QUEST_TPL[tpl](qrng(1)).title : tpl}（${n} 次）`).join('、')}</div>` : ''}`;
    return `<div class="pc-log"><div class="pc-head"><h2>任務清單</h2><div class="pc-say">${t(`第 ${st.clock.day} 天 ${hhmm(st.clock.min)}`)} · ${t('公會委託')} ${guildSlotCount()}/${BOARD.maxActive} · ${st.guild.reg ? `<span>${t('冒險者')}</span> <span data-no-i18n>${researchEscape(st.guild.name)}</span> · ${t('等級')} ${rankOf(st.guild.pts)}` : t('尚未登記冒險者')}</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd" data-key-label="log">${keyText('log')}</span></button></div>
      <nav class="pc-tabs" aria-label="任務分類">${[['main', '主線劇情'], ['side', '支線劇情'], ['guild', '公會委託'], ['shop', jobText('店家委託|Shop jobs|店の依頼')]].map(([id, name]) => `<button class="pc-tab ${id === logTab ? 'on' : ''}" data-act="log-tab" data-tab="${id}" aria-pressed="${id === logTab}">${name}</button>`).join('')}</nav>
      ${logTab === 'main' ? main : logTab === 'guild' ? guild : logTab === 'shop' ? shopWork : ([ ...Object.entries(EXPLORATIONS).filter(([id])=>st.side[id]).map(([id,d])=>`<div class="pc-card"><b>${d.title}</b><span>${st.side[id]==='done'?t('已完成'):st.side[id]==='ready'?returnLine(d.npc):t(routes[id])}</span>${st.side[id]!=='done'?`<span>${rewardLine(20,800)}</span>`:''}${st.side[id]==='active'?`<button class="pc-btn" data-act="quest-track" data-quest="${id}">追蹤調查點</button>`:''}</div>`),
        ...Object.entries(SHOP_JOBS).filter(([id])=>st.residents[id].jobDay>st.residents[id].jobDone||st.residents[id].jobDone===st.clock.day).map(([id,d])=>`<div class="pc-card"><b>${d.title}</b>${st.residents[id].jobDay<=st.residents[id].jobDone?'<span>已完成</span>':`<span>${t(ITEMS[d.item].name)} ${Math.min(count(d.item),d.amount)}/${d.amount}</span><span>${count(d.item)>=d.amount?returnLine(id):t(jobRoutes[id])}</span><span>${rewardLine(jobReward(id),d.reward)}</span>`}</div>`),
        ...Object.entries(SIDE_QUESTS).filter(([id])=>st.side[id]).map(([id,d])=>`<div class="pc-card"><b>${d.title}</b><span>${st.side[id]==='done'?'已完成':st.side[id]==='battle'?'擊退迷夢熊':'陪露珊娜返回綿羊亭'}</span></div>`)].join('')||'<p class="pc-empty">目前沒有支線劇情。</p>')}</div>`;
  }

  // ---- 鍵盤 -------------------------------------------------------------------------------------------------------
  const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  let shiftDown = false, touchRun = false;
  // Shift: read from every key event's modifier state too (an input method can swallow the Shift key's own event)
  addEventListener('keyup', (e) => { shiftDown = e.code === 'ShiftLeft' || e.code === 'ShiftRight' ? false : e.shiftKey; }, true);
  addEventListener('blur', () => { shiftDown = false; });
  addEventListener('pointermove', (e) => { if (!e.shiftKey) shiftDown = false; });   // Shift let go while the window had no key events
  addEventListener('keydown', (e) => {
    if (mode === 'settings' && binding) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') binding = null;
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && setKey(binding, e.code)) binding = null;
      else toast('請選擇尚未使用的英文字母鍵');
      render(); return;
    }
    shiftDown = e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift' ? true : e.shiftKey;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if(H.cinematic&&mode!=='talk'){e.preventDefault();return;}
    if (mode === 'research' && (discovery || (e.code === 'Escape' && e.repeat))) {
      if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && discovery) dismissResearchDiscovery(); }
      return;
    }
    if (e.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
      if (mode === 'research' && e.code === 'Escape') { e.preventDefault(); e.target.blur(); }
      return;
    }
    if (dying || sleeping) { if (MOVE.has(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); } return; }
    if (mode === 'death' || mode === 'chapter') {
      if (e.code === 'Escape') { e.preventDefault(); close(); }
      else if (MOVE.has(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    if (wheel) {                                                  // 羅盤開著：Esc 取消、可以 WASD 移動，其他按鍵不動作
      if (e.code === 'Escape') { e.preventDefault(); closeWheel(false); return; }
      if (!MOVE.has(e.code)) e.preventDefault();
      return;
    }
    if (preparing && !mode && e.code === 'Escape') { e.preventDefault(); if (preparing.charging) stopCharge('取消詠唱（沒有消耗）'); else cancelSpell(); return; }   // 有介面開著時 Esc 先關介面
    if (aiming && !mode && e.code === 'Escape') { e.preventDefault(); cancelAim(); return; }   // 取消魔石瞄準（不消耗）
    if (mode === 'talk') {
      if (e.code === 'Escape') { e.preventDefault(); endTalk(); return; }
      if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code) && !e.repeat && !e.target.closest?.('button')) { e.preventDefault(); advance(); return; }   // choices: click one or press its number
      const d = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (d) { e.preventDefault(); if (!typing) choose(+d[2] - 1); return; }
      if (MOVE.has(e.code) || Object.values(st.settings.keys).includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    if (mode === 'towel') {                                       // 摺毛巾：方向鍵摺、R 捲
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      const f = { ArrowLeft: 'lr', ArrowRight: 'lr', ArrowUp: 'ud', ArrowDown: 'ud', KeyR: 'roll', Digit1: 'lr', Digit2: 'ud', Digit3: 'roll' }[e.code];
      e.stopImmediatePropagation(); e.preventDefault(); if (f && !e.repeat) doFold(f); return;
    }
    if (mode === 'cook') {                                        // 做早餐：只用滑鼠，鍵盤不讓她走動
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      if (e.code !== 'Tab') { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    if (mode === 'ledger') {                                      // 帳簿：鍵盤給計算機用
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      const k = calcKeyOf(e); if (k) { e.preventDefault(); calcPress(k); return; }
      if (MOVE.has(e.code) || e.code === 'KeyE' || Object.values(st.settings.keys).includes(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    if (e.code === 'Tab' && !mode) { e.preventDefault(); if (!e.repeat) openWheel(); return; }   // 長按 Tab：魔法羅盤（只開一次）
    const d = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (d && !e.repeat && (!mode || mode === 'bag' || mode === 'gear')) { e.preventDefault(); useHot(+d[2] - 1); return; }
    if (e.code === st.settings.keys.research && !e.repeat) { if (openResearch()) e.preventDefault(); return; }
    if (['shop', 'craft', 'research'].includes(mode) && Object.values(st.settings.keys).includes(e.code)) { e.preventDefault(); return; }
    if (e.code === st.settings.keys.bag && !e.repeat) { e.preventDefault(); if (mode === 'bag') close(); else open('bag'); return; }
    if (e.code === st.settings.keys.abilities && !e.repeat) { e.preventDefault(); if (mode === 'abilities') close(); else open('abilities'); return; }
    if (e.code === st.settings.keys.gear && !e.repeat) { e.preventDefault(); if (mode === 'gear') close(); else open('gear'); return; }
    if (e.code === st.settings.keys.journal && !e.repeat) { e.preventDefault(); if (mode === 'journal') close(); else open('journal'); return; }
    if (e.code === st.settings.keys.log && !e.repeat) { e.preventDefault(); if (mode === 'log') close(); else open('log'); return; }
    if (e.code === 'KeyE' && preparing?.charging && !mode) { e.preventDefault(); return; }   // 蓄力中不觸發 NPC／物件互動
    if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); if (mode === 'shop' || mode === 'board' || mode === 'craft') close(); else if (!mode && H.hero) { const target = interactionAt(H.hero.group.position); if (target) interact(target); else pickup(); } return; }
    if (e.code === 'Escape' && mode) { e.preventDefault(); close(); return; }
    if (mode && MOVE.has(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Tab' && wheel) { e.preventDefault(); closeWheel(true); } }, true);   // 放開 Tab：確認選擇並關閉羅盤
  $('pc-hotbar').addEventListener('contextmenu', (e) => { const hb = e.target.closest('.pc-hot[data-hot]'); if (!hb) return; e.preventDefault(); if (st.hot[+hb.dataset.hot]) { st.hot[+hb.dataset.hot] = null; commit(); } });

  // ---- 戰鬥 -----------------------------------------------------------------------------------------------------------
  // 主角：滑鼠左鍵往游標方向攻擊。弓：箭朝點擊方向飛；法杖：在點擊處展開魔法陣；劍、匕首：只砍左右兩側，要靠近並與魔物平行才打得到
  // 魔物：受到威脅（靠近、被打）會蓄力（頭上出現「！」）後射出彈幕；被打中才扣血，走開或衝刺就能閃躲
  const scene = H.scene, v = new THREE.Vector3(), canvas = H.renderer.domElement;
  const staffBubble = document.createElement('div');
  staffBubble.className = 'pc-staff-bubble';
  staffBubble.textContent = '請稍等一下！';
  staffBubble.hidden = true;
  root.appendChild(staffBubble);
  let staffWaiting = null;
  const toScreen = (x, y, z) => { v.set(x, y, z).project(H.camera); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, v.z]; };
  const floatText = (x, y, z, text, cls = '') => { const [sx, sy] = toScreen(x, y, z); const d = document.createElement('div'); d.className = 'pc-float ' + cls; d.textContent = text; d.style.left = sx + 'px'; d.style.top = sy + 'px'; root.appendChild(d); setTimeout(() => d.remove(), 950); };
  const floatAt = (it, text, cls) => floatText(it.x, it.y || 2, it.z, text, cls);
  const paperMat = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const arcShape = new THREE.Shape(); arcShape.absarc(0, 0, 1.6, -1.1, 1.1, false); arcShape.absarc(0.35, 0, 1.15, 1.0, -1.0, true);
  const slash = new THREE.Group(), slashFill = new THREE.Mesh(new THREE.ShapeGeometry(arcShape, 24), paperMat('#fff6e0')), slashEdge = new THREE.Mesh(new THREE.ShapeGeometry(arcShape, 24), paperMat('#3a2412'));
  slashEdge.scale.setScalar(1.06); slashEdge.position.z = -0.02; slash.add(slashEdge, slashFill); slash.visible = false; scene.add(slash);
  const ringShape = new THREE.Shape(); ringShape.absarc(0, 0, 1, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 0.8, 0, Math.PI * 2, true); ringShape.holes.push(hole);
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(ringShape, 48), paperMat('#c9b8f0')); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  const aimGuide = (width) => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 96),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const castRangeGuide = aimGuide(.017), castAreaGuide = aimGuide(.045);
  const castLineGuide = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ transparent:true, opacity:.17, depthWrite:false, side:THREE.DoubleSide }));
  castLineGuide.rotation.order = 'YXZ';
  castLineGuide.rotation.x = -Math.PI / 2;
  castLineGuide.visible = false;
  scene.add(castLineGuide);
  const updateCastGuides = () => {
    const spell = preparing?.charging && !mode && !dying && SPELLS[preparing.id];
    castRangeGuide.visible = Boolean(spell?.range);
    castAreaGuide.visible = castLineGuide.visible = false;
    if (!spell?.range) return;
    const hp = H.hero.group.position, aim = preparing.aim;
    const tint = ELEMENTS[spell.element].color;
    castRangeGuide.position.set(hp.x, hp.y + .045, hp.z);
    castRangeGuide.scale.setScalar(spell.range);
    castRangeGuide.material.color.set(tint);
    if (!aim || !spell.radius) return;
    const dx = aim.x-hp.x, dz = aim.z-hp.z, length = Math.hypot(dx,dz);
    const inRange = length <= spell.range;
    if (spell.kind === 'line' && length > .01) {
      castLineGuide.visible = true;
      castLineGuide.material.color.set(inRange ? tint : '#b44043');
      castLineGuide.position.set((hp.x+aim.x)/2, hp.y+.06, (hp.z+aim.z)/2);
      castLineGuide.rotation.y = Math.atan2(dx,dz);
      castLineGuide.scale.set(2*spell.radius,length,1);
      return;
    }
    castAreaGuide.visible = true;
    castAreaGuide.material.color.set(inRange ? tint : '#b44043');
    castAreaGuide.material.opacity = inRange ? .55 : .72;
    castAreaGuide.position.set(aim.x, (H.walk?.surface(aim.x, aim.z)?.y || 0) + .075, aim.z);
    castAreaGuide.scale.setScalar(spell.radius);
  };
  // 魔法特效與音效（magic-fx.js）：動態載入；載入失敗時遊戲照常運作，只是沒有魔法特效
  import('./magic-fx.js').then((m) => { mfx = m.createMagicFx({ THREE, scene, camera: H.camera, sharp: H.sharpFx, volume: () => st.settings.magicVol ?? 0.6 }); })
    .catch((err) => console.warn('魔法特效載入失敗：', err));
  // 介面美術（技能／狀態圖示、羅盤、拾取提示、丟棄視窗的樣式）與地面物品特效；載入失敗時用簡單的備用樣式
  import('./ui-art.js').then((m) => {
    UIART = m; if (m.UI_CSS) { const s2 = document.createElement('style'); s2.textContent = m.UI_CSS; document.head.appendChild(s2); }
    renderHot(); renderSpellChip();
  }).catch((err) => console.warn('介面美術載入失敗：', err));
  import('./ground-fx.js').then((m) => {
    gfx = m.createGroundFx({ THREE, scene, camera: H.camera, volume: () => st.settings.magicVol ?? 0.6 });
    for (const g of st.ground) groundShow(g, null);              // 讀檔後：未過期的地面物品放回原地（到期時間不變）
    groundMap = null;
  }).catch((err) => console.warn('地面物品特效載入失敗：', err));
  const arrowT = new THREE.Group(); { const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.12), paperMat('#8a5a34')); const head = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0.7, -0.18), new THREE.Vector2(1.05, 0), new THREE.Vector2(0.7, 0.18)])), paperMat('#e8edf0')); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), paperMat('#e0603f')); fl.position.x = -0.6; arrowT.add(shaft, head, fl); }
  const shotGeo = new THREE.CircleGeometry(0.34, 20), shotEdge = new THREE.CircleGeometry(0.42, 20);
  const makeShot = (color) => { const g = new THREE.Group(); const e = new THREE.Mesh(shotEdge, paperMat('#3a2412')); const f = new THREE.Mesh(shotGeo, paperMat(color)); const hl = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), paperMat('#ffffff')); e.position.z = -0.01; hl.position.set(-0.1, 0.1, 0.01); g.add(e, f, hl); return g; };
  const fxList = [], shots = [];
  const status = { slow: 0, poison: 0, poisonTick: 0, stink: 0, bind: 0, stun: 0 };
  let cool = 0, flipUntil = 0, flipSide = 1, aimHeading;
  const lvMul = (lv) => 1 + 0.15 * (lv - 1);
  const foes = foeList.map((f) => {
    const key = f.kind === 'spirit' ? 'spirit' : (FOES[f.variant] ? f.variant : 'blue'), D = FOES[key];
    const lv = D.lv[0] + Math.floor(Math.random() * (D.lv[1] - D.lv[0] + 1)), max = Math.round(D.hp * lvMul(lv));
    return { ...f, key, D, lv, max, hp: max, dead: false, home: f.h.group.position.clone(), respawn: 0, aggro: 0, cd: 1 + Math.random() * 2, wind: 0, hurtAt: -9 };
  });
  const facing = () => H.heroTurn === 'directional' ? (H.heroFacing ?? 1) : (H.hero && H.hero.pivot.scale.x < 0 ? -1 : 1);
  const camRight = () => new THREE.Vector3(1, 0, 0).applyQuaternion(H.camera.quaternion).setY(0).normalize();
  const combatStoryHint = () => {
    if (world.inside || st.story.flags.ms07_combat || !story.isDone('MS01_03') || st.story.legacy ||
        Object.hasOwn(st.story.chapters, 1)) return;
    story.ctx.set('ms07_combat');
    showHint(`裝備武器後短按左鍵普攻，選擇魔法後長按左鍵詠唱。WASD 移動、Shift 衝刺。留意生命與魔力，可從快捷欄吃食物，靠近掉落物按 E 拾取。`, 16);
  };
  const hurt = (d, why, killer) => {
    if (dying || sleeping || clock < safeUntil) return;                        // 倒下中、復活保護中不再受傷
    if (killer) combatStoryHint();
    if (ward.until > clock && ward.hp > 0) {
      const absorbed = Math.min(d, ward.hp), pos = H.hero.group.position;
      ward.hp -= absorbed; d -= absorbed;
      FX().wardFlash(!ward.hp);
      floatText(pos.x, 4.7, pos.z, `護衣吸收 ${absorbed}`, 'item');
      renderStatus();
      if (!d) return;
    }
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
    ward = { hp: 0, until: 0 };
    FX().wardEnd();
    stopCharge();
    cancelAim(true);
    dispatchEvent(new Event('blur'));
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
  const weaponElement = () => (buffs.haste > clock && buffs.wind) ||
    GEAR_KEYS.some((k) => gid(k) === 'windCrystal') ? '風' : null;
  // 魔物有效防禦（第 11、12 節）：破甲降低防禦數值、穿透只對這一次忽略一部分，最低 0
  const effDef = (f, pierce = 0) => { const b = f.sts?.break; const pct = b && b.until > clock ? b.pct : 0; return Math.max(0, (f.D.def || 0) * (1 - pct) * (1 - pierce)); };
  // 命中：回傳實際造成的傷害。opts.raw＝衍生傷害（燃燒）：不再套屬性、防禦與命中效果
  const hit = (f, dmg, dir, element = weaponElement(), opts = {}) => {
    if (f.dead) return 0;
    const p = f.h.group.position, D = f.D;
    if (opts.raw) dmg = Math.max(1, Math.round(dmg));
    else {
      const weak = f.D.weakTo && (Array.isArray(element) ? element.includes(f.D.weakTo) : element === f.D.weakTo);
      dmg = dmg * elementMul(element, f.D.element) * (weak ? MAGIC.namedWeakness : MAGIC.neutral);
      dmg = Math.max(1, Math.round(dmg - effDef(f, opts.pierce || 0) * STATUS.defFactor));
      if (weak) floatText(p.x, f.D.y + 1.4, p.z, `弱點！${f.D.weakTo}屬性`, 'gold');
      else if (element && !Array.isArray(element) && f.D.element) {   // 屬性克制提示（五行相剋）
        const em = elementMul(element, f.D.element);
        if (em > 1) floatText(p.x, f.D.y + 1.4, p.z, `${element}剋${f.D.element}！`, 'gold');
        else if (em < 1) floatText(p.x, f.D.y + 1.4, p.z, `${f.D.element}屬性抵抗`, 'resist');
      }
    }
    combatStoryHint();
    if (f.boss) { hitBoss(f, dmg, dir, opts); return dmg; }
    f.hp -= dmg; f.hurtAt = clock; f.aggro = clock + 10; floatText(p.x, D.y, p.z, dmg, opts.raw ? 'burn' : '');
    if (!opts.raw && !opts.knock && (f.kind === 'slime' || f.kind === 'beetle') && moveMulOf(f) > 0) { p.x += dir.x * 0.8; p.z += dir.z * 0.8; }
    if (fx && !opts.raw) fx.spawn([p.x, D.y * 0.6, p.z], { count: f.kind === 'spirit' ? 20 : 14, scale: 1 });
    if (f.hp <= 0) foeDown(f);
    commit();
    return dmg;
  };
  // 一般魔物倒下：只結算一次；掉落物變成地面物品（第 14.1 節），討伐任務在死亡時更新
  const foeDown = (f) => {
    if (f.dead) return;
    const p = f.h.group.position, D = f.D;
    f.dead = true; f.wind = 0; f.h.pivot.rotation.z = 0; f.respawnGM = worldMin() + (RESPAWN_GM[f.kind] || 5); st.kills++; addXP(25 + 5 * f.lv); st.journal.monster[f.key] = true;
    clearStatuses(f);
    world.show(f.h, false, 0.05);
    const m = D.money[0] + Math.floor(Math.random() * (D.money[1] - D.money[0])); st.money += m; floatText(p.x, D.y + 0.8, p.z, `+${moneyText(m)}`, 'gold');
    const got = dropLoot(D.drops, p, 'foe');
    toast(`擊退了${D.name} Lv${f.lv}！+${moneyText(m)}${got.length ? `，掉落了「${got.join('」「')}」（靠近後按 E 拾取）` : ''}`);
    bump('kill', f.kind, f.key);
  };
  // ---- 異常狀態（第 11、12 節）：f.sts = { bind, para, knock, wet, burn, break, protectUntil } --------------------------
  const ZERO_DIR = new THREE.Vector3();
  const stsOf = (f) => (f.sts ??= {});
  const active = (s) => !!s && s.until > clock;
  const controlled = (f) => !!f.sts && (active(f.sts.bind) || active(f.sts.para) || active(f.sts.knock));
  const moveMulOf = (f) => { const s = f.sts; if (!s) return 1; if (active(s.bind) || active(s.para)) return 0; return active(s.wet) ? 1 - s.wet.slow : 1; };
  const paralysed = (f) => !!f.sts && active(f.sts.para);
  let heroW = 0;
  const heroWidth = () => {
    if (!heroW && H.hero) { const b = new THREE.Box3().setFromObject(H.hero.group); heroW = b.max.x - b.min.x; }
    return heroW > 0.5 && heroW < 6 ? heroW : GROUND.heroWidth;
  };
  const stText = (f, text, cls = 'item') => { const p = f.h.group.position; floatText(p.x, f.D.y + 0.9, p.z, text, cls); };
  const fxStatus = { bind: 'bind', para: 'shock', wet: 'wet', burn: 'burn', break: 'break' };
  const endStatus = (f, kind, natural = false) => {
    if (f.sts) delete f.sts[kind];
    if (fxStatus[kind]) FX().statusEnd({ kind: fxStatus[kind], target: f.h.group, natural });
  };
  const clearStatuses = (f) => { for (const k of Object.keys(f.sts || {})) if (k !== 'protectUntil') endStatus(f, k); f.sts = {}; f.lastPos = null; };
  const applyEffect = (f, kind, dealt, dir) => {
    const s = stsOf(f), boss = !!f.boss, g = f.h.group, protect = STATUS.protect[boss ? 'boss' : 'normal'];
    if (kind === 'bind' || kind === 'para') {
      const secs = STATUS[kind][boss ? 'boss' : 'normal'];
      if (!secs) { stText(f, '抵抗', 'resist'); return; }                       // 頭目免疫初階麻痺
      if (controlled(f) || s.protectUntil > clock) { stText(f, '抵抗', 'resist'); return; }   // 控制中或保護期：不接受新控制
      s[kind] = { until: clock + secs }; s.protectUntil = clock + secs + protect;
      if (kind === 'para') { f.wind = 0; f.h.pivot.rotation.z = 0; }            // 中斷一般攻擊前搖
      stText(f, STATUS.label[kind]); FX().status({ kind: fxStatus[kind], target: g, size: f.D.y, seconds: secs });
    } else if (kind === 'knock') {
      if (boss) { stText(f, '抵抗', 'resist'); return; }                       // 頭目不產生擊退位移
      if (controlled(f) || s.protectUntil > clock) { stText(f, '抵抗', 'resist'); return; }
      const dist = STATUS.knock.heroWidths * heroWidth(), v = dist / STATUS.knock.secs;
      if (f.lastPos) f.lastPos.copy(g.position);
      else f.lastPos = g.position.clone();
      s.knock = { started: clock, until: clock + STATUS.knock.secs, vx: dir.x * v, vz: dir.z * v };
      s.protectUntil = s.knock.until + protect;                                   // 保護期從位移結束後開始
      stText(f, STATUS.label.knock);
    } else if (kind === 'wet' || kind === 'break') {
      const c = STATUS[kind][boss ? 'boss' : 'normal'], key = kind === 'wet' ? 'slow' : 'pct', cur = s[kind];
      if (active(cur) && cur[key] > c[key]) return;                               // 較弱效果不覆蓋仍有效的較強效果
      s[kind] = { until: clock + c.secs, [key]: c[key] };                         // 同強度：刷新持續時間、不累加
      stText(f, STATUS.label[kind]); FX().status({ kind, target: g, size: f.D.y, seconds: c.secs });
    } else if (kind === 'burn') {
      const per = Math.max(1, Math.round(dealt * STATUS.burn.pct)), cur = s.burn;
      if (active(cur)) { cur.until = clock + STATUS.burn.secs; cur.per = Math.max(cur.per, per); }   // 刷新時間，不重置跳動計時
      else s.burn = { until: clock + STATUS.burn.secs, next: clock + STATUS.burn.every, per };
      stText(f, STATUS.label.burn); FX().status({ kind: 'burn', target: g, size: f.D.y, seconds: STATUS.burn.secs });
    }
  };
  // 每幀：燃燒跳動、到期清除、移動限制（束縛／麻痺不能移動、濕潤減速、擊退位移遵守地形）
  const walkable = (x, z) => { const s = H.walk?.surface?.(x, z); return !!s && s.y < 10; };
  const statusStep = (dt) => {
    for (const f of [...foes, ...bosses]) {
      if (f.dead || !f.h.group.visible) { if (f.sts && Object.keys(f.sts).length) clearStatuses(f); f.lastPos = null; continue; }
      const s = f.sts, p = f.h.group.position;
      if (s) {
        if (s.burn) {
          while (s.burn && clock >= s.burn.next && s.burn.next <= s.burn.until + 1e-6) { s.burn.next += STATUS.burn.every; FX().burnFlash(f.h.group); hit(f, s.burn.per, ZERO_DIR, null, { raw: true }); if (f.dead) break; }
          if (f.dead) continue;
          if (s.burn && clock > s.burn.until) endStatus(f, 'burn', true);
        }
        for (const k of ['bind', 'para', 'wet', 'break']) if (s[k] && !active(s[k])) endStatus(f, k, true);
      }
      if (!f.lastPos) { f.lastPos = p.clone(); continue; }
      const kb = s?.knock;
      if (kb) {
        const step = Math.max(0, Math.min(clock, kb.until) - Math.max(clock - dt, kb.started));
        const nx = f.lastPos.x + kb.vx * step, nz = f.lastPos.z + kb.vz * step;
        if (walkable(nx, nz)) { p.x = nx; p.z = nz; }
        else { p.x = f.lastPos.x; p.z = f.lastPos.z; kb.until = clock; }
        if (!active(kb)) endStatus(f, 'knock', true);
      }
      else { const m = moveMulOf(f); if (m < 1) { p.x = f.lastPos.x + (p.x - f.lastPos.x) * m; p.z = f.lastPos.z + (p.z - f.lastPos.z) * m; } }
      f.lastPos.copy(p);
    }
  };
  const stIcons = (f) => {
    const s = f.sts; if (!s) return '';
    return ['bind', 'wet', 'burn', 'break', 'para'].filter((k) => active(s[k])).map((k) => `<span class="pc-stico" data-st="${k}" title="${STATUS.label[k]}">${UIART?.STATUS_ICONS?.[k === 'para' ? 'shock' : k] || STATUS.label[k][0]}</span>`).join('');
  };  // ---- 地面物品（第 14 節）：魔物掉落與玩家丟棄共用；到期時間是現實時間（毫秒時間戳），存進存檔、讀檔不延長 ----------
  const mapKey = () => (typeof world.inside === 'string' ? world.inside : 'outdoor');
  let groundSeq = 0;
  const newUid = () => `g${Date.now().toString(36)}${(groundSeq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const findSpot = (x, z, spread) => {                          // 不生成在牆壁、障礙物或走不到的地方
    for (let k = 0; k < 16; k++) { const a = Math.random() * Math.PI * 2, r = spread * (0.35 + Math.random() * 0.65), nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (walkable(nx, nz)) return { x: nx, z: nz }; }
    return walkable(x, z) ? { x, z } : null;
  };
  const groundShow = (g, from) => { if (!gfx) return; gfx.add({ uid: g.uid, icon: iconSVG(ITEMS[g.id]), x: g.x, z: g.z, n: g.n, from }); if (g.map !== mapKey()) gfx.setVisible(g.uid, false); };
  const protoOf = (g) => { const { uid, n, map, x, z, src, expires, ...proto } = g; void uid; void n; void map; void x; void z; void src; void expires; return proto; };
  const spawnGround = (proto, n, x, z, src, spread = GROUND.scatter) => {
    let spot = findSpot(x, z, spread);
    if (!spot && H.hero) { const hp = H.hero.group.position; spot = findSpot(hp.x, hp.z, 1.2); }   // 死亡點附近都走不到：改放在主角腳邊
    if (!spot && H.hero && (src === 'foe' || src === 'boss')) {
      // Surface probes can reject the edge of the platform the hero is already standing on.
      const { x, z } = H.hero.group.position;
      spot = { x, z };
    }
    if (!spot) return null;
    const { n: _n, ...item } = proto; void _n;
    const g = { uid: newUid(), ...item, n, map: mapKey(), x: spot.x, z: spot.z, src, expires: Date.now() + GROUND.life[src] * 1000 };
    st.ground.push(g); groundShow(g, { x, z }); return g;
  };
  // 魔物掉落：沿用既有掉落表與機率，同一隻只結算一次（呼叫端保證）
  const dropLoot = (drops, pos, src) => {
    const names = [];
    for (const [id, pr] of drops) if (Math.random() < pr && spawnGround(newEntry(id), 1, pos.x, pos.z, src)) names.push(ITEMS[id].name);
    if (names.length) save(st);
    return names;
  };
  const pickRange = () => heroWidth() * GROUND.pickWidths;
  const nearGround = (center, radius = pickRange()) => {
    if (!H.hero) return [];
    const hp = center ?? H.hero.group.position, mk = mapKey(), now = Date.now();
    return st.ground.filter((g) => g.map === mk && g.expires > now && Math.hypot(g.x - hp.x, g.z - hp.z) <= radius)
      .sort((a, b) => Math.hypot(a.x - hp.x, a.z - hp.z) - Math.hypot(b.x - hp.x, b.z - hp.z));
  };
  // 手動與法術共用地面結算，只有確實放進背包的數量才從原掉落扣除。
  const pickup = () => mode ? 0 : collectDrops();
  const collectDrops = (center, radius) => {
    if (!H.hero || dying || sleeping) return 0;
    const list = nearGround(center, radius); if (!list.length) return 0;
    let took = 0; const got = new Map();
    for (const g of list) {
      const proto = protoOf(g), k = Math.min(g.n, bagRoom(st.bag, proto, bagLimit()));
      if (!k || !addEntry(proto, k)) continue;
      g.n -= k; took += k; got.set(ITEMS[g.id].name, (got.get(ITEMS[g.id].name) || 0) + k);
      if (g.n <= 0) { st.ground.splice(st.ground.indexOf(g), 1); gfx?.pickup(g.uid, castPoint()); } else gfx?.setCount(g.uid, g.n);
    }
    if (!took) { toast('背包空間不足'); return 0; }
    const left = list.some((g) => g.n > 0 && st.ground.includes(g));
    toast(`獲得 ${[...got].map(([nm, c]) => `${nm} ×${c}`).join('、')}${left ? '（背包空間不足，其餘留在地上）' : ''}`);
    commit(); return took;
  };
  // 背包丟棄（第 14.5 節）：放到腳邊地上（與掉落物相同的漂浮與拾取），保留品質、魔石剩餘次數等個別資料
  let discard = null;                                           // { i, n, confirm }
  const discardReason = (e) => (!e ? '沒有選擇物品' : ITEMS[e.id].type === 'quest' ? '任務關鍵道具不能丟棄' : '');
  const discardNeedsConfirm = (e, n) => n >= e.n || ITEMS[e.id].price * n >= GROUND.highValue || e.q === '優良';
  const discardAt = (i, n) => {
    const e = st.bag[i], reason = discardReason(e);
    if (reason) { toast(reason); return false; }
    n = Math.max(1, Math.min(e.n, Math.floor(n) || 1));
    const hp = H.hero.group.position;
    const spot = walkable(hp.x, hp.z) ? { x: hp.x, z: hp.z } : findSpot(hp.x, hp.z, 0.9);
    if (!spot) { toast('這裡無法放置物品，已取消丟棄'); return false; }   // 場景放不下：不扣背包
    const { n: _have, ...proto } = e; void _have;
    e.n -= n; if (e.n <= 0) st.bag.splice(i, 1);
    const g = { uid: newUid(), ...proto, n, map: mapKey(), x: spot.x, z: spot.z, src: 'drop', expires: Date.now() + GROUND.life.drop * 1000 };
    st.ground.push(g); groundShow(g, { x: hp.x, z: hp.z });
    selected = -1; discard = null;
    toast(`丟棄了 ${ITEMS[proto.id].name} ×${n}（${GROUND.life.drop} 秒內靠近按 E 可以撿回來）`);
    commit(); return true;
  };
  const discardHTML = () => {
    const e = st.bag[discard.i]; if (!e) return '';
    const it = ITEMS[e.id], need = discard.n && discardNeedsConfirm(e, discard.n);
    const quantity = `<label>數量 <input type="number" data-dc-n required min="1" max="${e.n}" value="${discard.n || 1}"></label>`;
    const cancel = '<button class="pc-btn alt" data-dc="cancel">取消</button>';
    const confirm = '<button class="pc-btn" data-dc="ok">確認丟棄</button>';
    const title = `<div class="t">丟棄 ${it.name}（持有 ${e.n}）</div>`;
    if (discard.entry) return `<div class="pc-discard">${title}
      <div class="row">${quantity}${confirm}${cancel}</div>
      <div class="warn">物品會留在地上 ${GROUND.life.drop} 秒。</div></div>`;
    return `<div class="pc-discard">${title}
      <div class="row"><button class="pc-btn alt" data-dc="one">丟一個</button>${quantity}<button class="pc-btn alt" data-dc="n">丟指定數量</button><button class="pc-btn alt" data-dc="all">全部丟棄</button></div>
      ${need ? `<div class="warn">確定要丟棄 ${it.name} ×${discard.n}${discard.n >= e.n ? '（全部）' : ''}嗎？${ITEMS[e.id].price * discard.n >= GROUND.highValue || e.q === '優良' ? '這是價值較高的物品。' : ''}物品會留在地上 ${GROUND.life.drop} 秒。</div>` : ''}
      <div class="row">${need ? confirm : ''}${cancel}</div></div>`;
  };
  const discardPick = (n) => { const e = st.bag[discard.i]; if (!e) { discard = null; render(); return; } n = Math.max(1, Math.min(e.n, Math.floor(n) || 1)); if (discardNeedsConfirm(e, n)) { discard.n = n; reRender(); } else discardAt(discard.i, n); };
  // 每 0.25 秒：到期移除、最後 10 秒閃爍、只顯示目前地圖的物品；拾取提示
  const pickupEl = document.createElement('div'); pickupEl.className = 'pc-pickup'; pickupEl.style.display = 'none'; root.appendChild(pickupEl);
  let groundT = 0, groundMap = null;
  const groundStep = (dt) => {
    if ((groundT -= dt) > 0) return; groundT = 0.25;
    const now = Date.now(), mk = mapKey();
    for (let i = st.ground.length - 1; i >= 0; i--) {
      const g = st.ground[i], left = g.expires - now;
      if (left <= 0) { st.ground.splice(i, 1); gfx?.fadeOut(g.uid); continue; }
      gfx?.setBlink(g.uid, left <= GROUND.blink * 1000);
    }
    if (mk !== groundMap) { groundMap = mk; for (const g of st.ground) gfx?.setVisible(g.uid, g.map === mk); }
    const near = H.hero && !mode && !dying && !sleeping && !wheel && !preparing?.charging && !interactionAt(H.hero.group.position) ? nearGround() : [];
    if (!near.length) { pickupEl.style.display = 'none'; return; }
    const g = near[0], it = ITEMS[g.id], [sx, sy] = toScreen(g.x, 2.2, g.z), total = near.length > 1 ? `（範圍內 ${near.length} 堆）` : '';
    const html = `<span class="ico">${iconSVG(it)}</span><b>${it.name}${g.q && g.q !== '標準' ? `（${g.q}）` : ''}</b><span class="n">×${g.n}${total}</span><span class="key">E 拾取</span>`;
    setMarkup(pickupEl, html);
    pickupEl.style.display = ''; pickupEl.style.left = sx + 'px'; pickupEl.style.top = sy + 'px';
  };


  // ---- 魔法羅盤（第 06、07 節）：長按 Tab 開啟，滑鼠方向選擇，放開 Tab 確認；按住 Tab 時點中央切換 Ⅰ／Ⅱ／Ⅲ ----------
  let wheel = null, mouseX = innerWidth / 2, mouseY = innerHeight / 2;
  const wheelHost = document.createElement('div'); wheelHost.className = 'pc-wheel-host'; root.appendChild(wheelHost);
  const WG = () => UIART?.WHEEL || { outer: 150, inner: 56, center: 40 };
  const wheelState = () => {
    const page = st.magic.wheel.pages[wheel.page];
    return { slots: page.map((id, i) => ({ id, name: id ? SPELLS[id].name : '', icon: id ? spellIcon(id) : '', cooldown: id ? Math.max(0, (spellCooldowns[id] || 0) - clock) : 0, selected: i === wheel.sel })),
      page: wheel.page, pageLabel: ['Ⅰ', 'Ⅱ', 'Ⅲ'][wheel.page] };
  };
  const fallbackWheel = (s) => `<div class="pc-wheel"><div class="pc-wheel-fallback">${s.slots.map((x, i) => `<span class="pc-wheel-slot ${x.selected ? 'sel' : ''} ${x.id ? '' : 'empty'}" data-slot="${i}">${x.id ? x.name : '＋'}${x.cooldown ? ` ${x.cooldown.toFixed(1)}` : ''}</span>`).join('')}<button class="pc-wheel-center" data-wheel-center>${s.pageLabel}</button></div></div>`;
  const renderWheel = () => {
    if (!wheel) return;
    const s = wheelState(), html = UIART?.wheelHTML ? UIART.wheelHTML(s) : fallbackWheel(s);
    if (wheelHost.dataset.html !== html) { wheelHost.innerHTML = html; wheelHost.dataset.html = html; }
    const w = wheelHost.firstElementChild; if (w) { w.style.position = 'fixed'; w.style.left = wheel.cx + 'px'; w.style.top = wheel.cy + 'px'; w.style.display = ''; }
  };
  const wheelPoint = () => {
    if (!wheel) return;
    const g = WG(), dx = mouseX - wheel.cx, dy = mouseY - wheel.cy;
    let sel = -1;
    if (Math.hypot(dx, dy) >= g.center) { const a = ((Math.atan2(dy, dx) * 180 / Math.PI) + 90 + 360) % 360; sel = Math.round(a / (360 / WHEEL_SLOTS)) % WHEEL_SLOTS; }   // 超出外圈也照方向選
    if (sel !== wheel.sel) { wheel.sel = sel; renderWheel(); }
  };
  const openWheel = () => {
    if (wheel || mode || dying || sleeping || !H.hero) return false;
    stopCharge(); press = null;                                 // 開羅盤：取消詠唱；之後要重新按下左鍵才會攻擊
    const g = WG(), m = g.outer + 14;
    wheel = { cx: Math.min(Math.max(mouseX, m), innerWidth - m), cy: Math.min(Math.max(mouseY, m), innerHeight - m), page: st.magic.wheel.page, sel: -1 };
    renderWheel(); wheelPoint(); return true;
  };
  const closeWheel = (confirm) => {
    if (!wheel) return null;
    const id = confirm && wheel.sel >= 0 ? st.magic.wheel.pages[wheel.page][wheel.sel] : null;   // 指向中央或空白格：保留原本的選擇
    wheelHost.innerHTML = ''; wheelHost.dataset.html = ''; wheel = null;
    if (id) prepareSpell(id, { toggle: false, quiet: true });
    save(st); return id;
  };
  addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; if (wheel) wheelPoint(); }, true);
  wheelHost.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();                    // 點羅盤不會觸發背景攻擊
    if (!wheel || !e.target.closest('[data-wheel-center]')) return;
    wheel.page = (wheel.page + 1) % WHEEL_PAGES; st.magic.wheel.page = wheel.page; wheel.sel = -1; renderWheel(); wheelPoint();
  });
  addEventListener('blur', () => closeWheel(false));
  // 滑鼠位置 → 地面上的瞄準點
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2);
  const aimAt = (cx, cy) => { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, H.camera); const p = new THREE.Vector3(); return ray.ray.intersectPlane(aimPlane, p) ? p : null; };
  const screenAngle = (from, dir) => { const [x0, y0] = toScreen(from.x, 2, from.z), [x1, y1] = toScreen(from.x + dir.x * 3, 2, from.z + dir.z * 3); return Math.atan2(-(y1 - y0), x1 - x0); };
  const attack = (cx, cy) => {
    if (sleeping) return;
    if (!H.hero || mode || cool > 0 || dying) return;
    const w = gid('weapon') && ITEMS[gid('weapon')], s = stats();
    if (!w) { if (clock > (attack.warned || 0)) { attack.warned = clock + 4; toast('空手沒有普通攻擊（仍可施放魔法）'); } return; }   // 空手：暫定無普攻
    attack.count = (attack.count || 0) + 1;                      // 測試用：成功出手次數
    cool = (w && w.speed) || (w && w.ranged ? 0.55 : 0.45);
    const R = camRight(), hp = H.hero.group.position;
    const T = (cx !== undefined && aimAt(cx, cy)) || hp.clone().addScaledVector(R, facing() * 3);
    const dx = T.x - hp.x, dz = T.z - hp.z, dl = Math.hypot(dx, dz) || 1, dir = new THREE.Vector3(dx / dl, 0, dz / dl);
    const side = Math.sign(dir.x * R.x + dir.z * R.z) || facing();
    aimHeading = Math.atan2(dir.x, dir.z);
    flipSide = side; flipUntil = clock + 0.4;                   // she turns toward the click for the swing
    const base = s.atk;                                           // 普攻都是物理攻擊（法杖的魔力加成只用在魔法上）
    const roll = () => Math.max(1, Math.round(base * (0.8 + Math.random() * 0.4) * (s.crit && Math.random() < s.crit ? 1.5 : 1)));
    const reach = (w && w.range) || 2.6;
    const alive = targets();
    if (swing) fxList.push({ t: 0, dur: 0.3, update: (k) => { swing.rotation.z = -Math.sin(Math.min(1, k) * Math.PI) * 0.35; } });
    if (w && w.ranged) {                                          // 弓：箭往點擊方向飛，命中路徑上第一隻
      const a = arrowT.clone(); a.position.set(hp.x + dir.x * 0.6, 2.0, hp.z + dir.z * 0.6); a.quaternion.copy(H.camera.quaternion); a.rotateZ(screenAngle(hp, dir)); scene.add(a);
      shots.push({ mine: true, mesh: a, dir, speed: 24, left: reach, dmg: roll(), r: 1.0 });
      FX().weapon({ kind: 'shoot', from: castPoint(), at: { x: hp.x + dir.x * 2, z: hp.z + dir.z * 2 }, dir: { x: dir.x, z: dir.z }, side, color: '#f3e6c8' });
      return;
    }
    if (w && w.magic) {                                           // 法杖：近身敲擊（取消原本無限制的魔法彈普攻）
      const bashReach = WEAPON_ATTACK.staffReach, hand = castPoint();
      const at = { x: hp.x + dir.x * bashReach * 0.7, z: hp.z + dir.z * bashReach * 0.7 };
      FX().weapon({ kind: 'bash', from: hand, at, dir: { x: dir.x, z: dir.z }, side, color: (w.icon && w.icon[2]) || '#c9b8f0' });
      for (const f of alive) { const p = f.h.group.position, ex = p.x - hp.x, ez = p.z - hp.z, along = ex * dir.x + ez * dir.z, perp = Math.abs(-ex * dir.z + ez * dir.x);
        if (along > -0.4 && along < bashReach && perp < 1.5) { hit(f, roll(), dir); FX().weaponHit({ kind: 'bash', at: { x: p.x, y: 1.4, z: p.z } }); } }
      return;
    }
    // 近戰：往點擊的那一側（左或右）揮砍，只打得到身邊、與她大致平行的魔物
    const md = R.clone().multiplyScalar(side);
    slash.visible = true; slash.position.set(hp.x + md.x * 1.3, 2.0, hp.z + md.z * 1.3); slash.quaternion.copy(H.camera.quaternion);
    slashFill.material.color.set(w ? (w.icon[1] || '#fff6e0') : '#fff6e0');
    fxList.push({ t: 0, dur: 0.22, update: (k) => { slash.scale.set(side * (0.6 + k * 0.6), 1, 1); slash.children.forEach((m) => { m.rotation.z = side * (0.9 - k * 1.8); }); slashFill.material.opacity = slashEdge.material.opacity = 1 - Math.max(0, k - 0.7) / 0.3; }, end: () => { slash.visible = false; } });
    if (mfx) { slash.visible = false; FX().weapon({ kind: 'slash', from: castPoint(), at: { x: hp.x + md.x * 1.3, z: hp.z + md.z * 1.3 }, dir: { x: md.x, z: md.z }, side, color: w.icon[1] || '#fff6e0' }); }
    for (const f of alive) { const p = f.h.group.position, ex = p.x - hp.x, ez = p.z - hp.z, along = ex * md.x + ez * md.z, perp = Math.abs(-ex * md.z + ez * md.x); if (along > -0.4 && along < reach && perp < 1.4) { hit(f, roll(), md); FX().weaponHit({ kind: 'slash', at: { x: p.x, y: 1.4, z: p.z } }); } }
  };
  // 左鍵（第 03、17 節）：按下時不攻擊；放開時依按壓長度決定普攻或施法。羅盤開著、點在介面上都不會觸發背景攻擊
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (!e.isPrimary && e.pointerType !== 'touch') || press || wheel || mode || dying || sleeping || H.cinematic) return;
    press = { id: e.pointerId, t: clock, x: e.clientX, y: e.clientY, phase: 'wait' };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 觸控筆等不支援 */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    press.x = e.clientX; press.y = e.clientY;
    if (preparing?.charging) { const a = aimAt(e.clientX, e.clientY); if (a) preparing.aim = a; }
  });
  const endPress = (e, cancel) => {
    if (!press || e.pointerId !== press.id) return;
    const ph = press.phase; press = null;
    if (cancel) { stopCharge(); return; }
    if (ph === 'wait' || ph === 'plain') {
      const candidate=interactionAt(H.hero.group.position), target=candidate?.kind==='npc'&&world.staffMesh?.(candidate);
      const rect=canvas.getBoundingClientRect();
      ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
      if(target&&(ray.setFromCamera(ndc,H.camera),ray.intersectObject(target,true).length))interact(candidate);
      else attack(e.clientX,e.clientY);
    }   // 短按（或沒選魔法）＝武器普攻
    else if (ph === 'chant') releaseCharge(aimAt(e.clientX, e.clientY));
    // 'blocked'（冷卻中、魔力不足）：只提示，不轉普攻
  };
  canvas.addEventListener('pointerup', (e) => endPress(e, false));
  canvas.addEventListener('pointercancel', (e) => endPress(e, true));
  addEventListener('blur', () => { press = null; stopCharge(); });      // 視窗失去焦點：清除按壓狀態
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());   // 戰鬥不使用右鍵  // 魔物出手：從自己的位置朝主角「當下」的位置射出彈幕（她移動就能閃開）
  const fire = (f) => {
    const p = f.h.group.position, hp = H.hero.group.position, D = f.D, y = f.kind === 'spirit' ? 2.4 : 0.9;
    const dx = hp.x - p.x, dz = hp.z - p.z, dl = Math.hypot(dx, dz) || 1;
    const m = makeShot(D.color); m.position.set(p.x, y, p.z); scene.add(m);
    shots.push({ mine: false, f, mesh: m, dir: new THREE.Vector3(dx / dl, 0, dz / dl), speed: D.speed, left: D.range + 3, r: 0.85, y });
  };
  const struck = (f) => {
    const D = f.D, def = stats().magicDef;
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
  const bossHurt = (b, raw, why, extra, element = b.D.element) => {
    if (b.dead || !b.engaged || world.inside) return;
    const s = stats(), resist = element === '火' ? s.fireResist : 0;
    hurt(Math.max(1, Math.round((raw - (element ? s.magicDef : s.def) * 0.5) * (1 - resist))), why, b.D.name);
    if (!dying) extra?.();
  };
  const faceTo = (b, x, z) => {
    const group = b.h.group;
    const dx = x - group.position.x, dz = z - group.position.z;
    if (group.userData.directional) {
      if (Math.hypot(dx, dz) > 0.001) group.userData.facingHeading = Math.atan2(dx, dz);
    } else if (b.kind === 'king') {
      group.scale.x = -(Math.sign(dx * camRight().x) || 1);
    }
  };
  const moveToward = (b, tx, tz, speed, dt, steer = true) => {
    if (controlled(b)) return;
    const p = b.h.group.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    // 起步加速（約 0.2 秒到全速）：停了一陣子再走時不會瞬間全速衝出去
    const vmax = speed * moveMulOf(b);
    if (clock - (b.moveAt ?? -9) > 0.15) b.moveV = 0;
    b.moveAt = clock;
    b.moveV = Math.min(vmax, (b.moveV || 0) + vmax * 5 * dt);
    const step = Math.min(d, Math.max(b.moveV, vmax * 0.2) * dt);
    if (step < .001) return;
    const heading = Math.atan2(dz, dx), ai = b.D.ai;
    const offsets = steer && b.routeOffset
      ? [0, b.routeOffset, ...ai.angles.filter((a) => a !== 0 && a !== b.routeOffset)] : steer ? ai.angles : [0];
    for (const offset of offsets) {
      const a = heading + offset, x = p.x + Math.cos(a) * step, z = p.z + Math.sin(a) * step;
      if (b.engaged && Math.hypot(x - b.homeV.x, z - b.homeV.z) > ai.leash) continue;
      // 轉向時先查看前方地面，避免每一幀在障礙邊緣來回。
      const probe = steer ? Math.max(step, Math.min(d, ai.probe)) : step;
      if (!walkable(x, z) || !walkable(p.x + Math.cos(a) * probe, p.z + Math.sin(a) * probe)) continue;
      // 八面向角色走路時的面向交給平滑後的移動方向（不吃每一幀繞障礙的小偏移）；站定出手時才用 faceTo 直接轉向
      if (b.h.group.userData.directional) delete b.h.group.userData.facingHeading; else faceTo(b, x, z);
      p.x = x; p.z = z; if (steer) b.routeOffset = offset; return;
    }
  };
  const setBearForm = (b, rage) => {
    b.state = rage ? 'rage' : 'calm'; b.parts.calm.visible = !rage; b.parts.rage.visible = rage;
    if (rage) { const c = b.parts.rage; fxList.push({ t: 0, dur: 0.5, update: (k) => { c.rotation.x = -1.4 * (1 - Math.min(1, k)) ** 2; } }); }   // it rears up like a card unfolding
  };
  const wakeBear = (b) => { if (b.state === 'rage') return; setBearForm(b, true); b.engaged = true; b.cd = b.D.ai.wake.delay; b.rangedAt = clock + b.D.ai.ranged.interval; toast('迷夢熊被吵醒了……爆走了！！'); if (fx) fx.spawn([b.h.group.position.x, 3, b.h.group.position.z], { count: 30, scale: 1.4 }); };
  const hitBoss = (b, dmg, dir, opts = {}) => {
    const p = b.h.group.position;
    if (b.D.states) dmg = Math.round(dmg * (b.D.states[b.state]?.takenMul ?? 1));   // 迷夢熊：熟睡時偷襲傷害較高
    b.hp -= dmg; b.engaged = true; b.returning = false; b.rangedAt ??= clock + b.D.ai.ranged.interval; floatText(p.x, b.D.y, p.z, dmg, opts.raw ? 'burn' : '');
    if (b.kind === 'bear' && b.state === 'calm') wakeBear(b);
    if (fx && !opts.raw) fx.spawn([p.x, b.D.y * 0.5, p.z], { count: 18, scale: 1.2 });
    if (b.hp <= 0) bossDown(b); else hud();
  };
  const bossDown = (b) => {
    if (b.dead) return;
    const p = b.h.group.position, D = b.D;
    clearStatuses(b);
    b.dead = true; b.act = null; b.lunge = null; b.returning = false; b.engaged = false; b.h.pivot.rotation.z = 0; b.respawnGM = worldMin() + D.respawnGM; st.kills++; addXP(400); st.journal.monster[b.key] = true;
    world.show(b.h, false, 0.1);
    const m = D.money[0] + Math.floor(Math.random() * (D.money[1] - D.money[0])); st.money += m;
    const got = dropLoot(D.drops, p, 'boss');
    floatText(p.x, D.y + 1, p.z, `+${moneyText(m)}`, 'gold');
    if (fx) fx.spawn([p.x, 3, p.z], { count: 60, scale: 1.8 });
    toast(`★ 擊倒了頭目「${D.name}」！ +${moneyText(m)}${got.length ? `　掉落了「${got.join('」「')}」（E 拾取）` : ''}`);
    bump('kill', b.kind, b.kind); commit();
  };
  const respawnBoss = (b) => { clearStatuses(b); b.dead = false; b.hp = b.max; b.engaged = false; b.act = null; b.lunge = null; b.nearT = 0; b.routeOffset = 0; b.lastMelee = null; b.rangedIndex = 0; b.cd = 2; b.h.group.position.copy(b.homeV); if (b.kind === 'bear') setBearForm(b, false); world.show(b.h, true, 0); };
  // the attacks
  const throwAt = (b, from, dir, { color, speed, dmg, why, y = 2.5, r = 0.95, size = 1.3, extra }) => {
    const m = makeShot(color); m.scale.setScalar(size); m.position.set(from.x, y, from.z); scene.add(m);
    shots.push({ mine: false, mesh: m, dir, speed, left: 18, r, y, onHit: () => bossHurt(b, dmg, why, extra) });
  };
  const ACTS = {
    dirt: (b, cfg) => ({ dur: cfg.windup, go: () => {
      const p = b.h.group.position, hp = H.hero.group.position, a0 = Math.atan2(hp.z - p.z, hp.x - p.x);
      for (const da of [-cfg.spread, 0, cfg.spread]) throwAt(b, p, new THREE.Vector3(Math.cos(a0+da),0,Math.sin(a0+da)),
        { color: '#7a5a3a', speed: cfg.speed, dmg: cfg.damage, why: '迷夢熊丟來了土彈！' });
    } }),
    barrage: (b, cfg) => ({ dur: cfg.windup, go: () => {
      const p = b.h.group.position, hp = H.hero.group.position, n = intIn(Math.random, ...cfg.count);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 2 * Math.PI, rr = i ? cfg.spread[0] + Math.random() * (cfg.spread[1] - cfg.spread[0]) : 0;
        const tx = hp.x + Math.cos(a)*rr, tz = hp.z + Math.sin(a)*rr;
        setTimeout(() => {
          if (b.dead || !b.engaged || world.inside) return;
          tele(tx, tz, cfg.radius, cfg.travel, '#e07a30');
          const s = makeShot('#8a5a2a'), sx = p.x, sz = p.z;
          s.scale.setScalar(1.7); scene.add(s);
          fxList.push({ t: 0, dur: cfg.travel, update: (k) => {
            k = Math.min(1,k); s.position.set(sx+(tx-sx)*k,4+Math.sin(k*Math.PI)*6-k*3.9,sz+(tz-sz)*k); s.quaternion.copy(H.camera.quaternion);
          }, end: () => {
            scene.remove(s);
            fx?.spawn([tx,.8,tz], { count: 22, scale: 1.3 });
            const q = H.hero.group.position;
            if (Math.hypot(q.x-tx,q.z-tz) < cfg.radius) bossHurt(b,cfg.damage,'火土糞彈爆炸！好臭……',() => { status.stink = clock + cfg.stink; });
          } });
        }, i * cfg.spacing * 1000);
      }
    } }),
    spit: (b, cfg) => ({ dur: cfg.windup, go: () => {
      const p = b.h.group.position, hp = H.hero.group.position;
      const dir = new THREE.Vector3(hp.x-p.x,0,hp.z-p.z).normalize();
      throwAt(b, p, dir, { color: '#e8e0ff', speed: cfg.speed, dmg: cfg.damage, why: '被電網纏住了！', size: 1.7, extra: () => {
        status.bind = clock + cfg.bind;
        if (Math.random() < cfg.stunChance) { status.stun = clock + cfg.stun; toast('麻痺了……動不了！'); }
      } });
    } }),
    field: (b, cfg) => {
      const hp = H.hero.group.position, x = hp.x, z = hp.z;
      tele(x,z,cfg.radius,cfg.windup,'#9a6ad8');
      return { dur: cfg.windup, go: () => {
        tele(x,z,cfg.radius,cfg.duration,'#c8a0ff');
        let next = 0, first = true;
        fxList.push({ t: 0, dur: cfg.duration, update: () => {
          if (clock <= next || Math.hypot(H.hero.group.position.x-x,H.hero.group.position.z-z) >= cfg.radius) return;
          next = clock + cfg.interval;
          bossHurt(b,cfg.damage,first ? '雷網領域！' : null,() => { status.bind = Math.max(status.bind,clock+cfg.bind); });
          first = false;
        } });
      } };
    },
  };
  const meleeAct = (b, m, hp) => {
    const p = b.h.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z) || 1, reach = Math.min(d, m.reach);
    const x = p.x + (hp.x-p.x)/d * reach, z = p.z + (hp.z-p.z)/d * reach;
    tele(x, z, m.radius, m.windup + (m.duration || 0));
    const strike = () => {
      const q = H.hero.group.position;
      if (Math.hypot(q.x-x,q.z-z) < m.radius) bossHurt(b, m.damage, `${b.D.name}的${m.name}！`);
      fx?.spawn([x, 1, z], { count: 16, scale: 1 });
    };
    return { type: m.name, label: m.name, t: 0, dur: m.windup, go: () => {
      if (!m.speed) { if (walkable(x,z)) strike(); }
      else if (!controlled(b)) b.lunge = { m, x, z, strike, left: m.duration };
    } };
  };
  const chooseAct = (b, hp, d) => {
    const { melee, ranged } = b.D.ai;
    const [close, gap] = melee;
    const canRush = !controlled(b) && d <= gap.range;
    const useRanged = d <= ranged.range && (clock >= (b.rangedAt ?? 0) || (!canRush && d > close.range && controlled(b)));
    const m = useRanged ? null : d <= close.range ? (canRush && b.lastMelee === close.name ? gap : close) : canRush ? gap : null;
    if (m) {
      b.act = meleeAct(b, m, hp); b.cd = m.cooldown; b.lastMelee = m.name;
    } else if (useRanged) {
      const type = ranged.attacks[b.rangedIndex || 0];
      b.rangedIndex = ((b.rangedIndex || 0) + 1) % ranged.attacks.length;
      b.act = { ...ACTS[type](b, ranged[type]), t: 0, type }; b.cd = ranged.cooldown; b.rangedAt = clock + ranged.interval;
    }
  };
  // the boss HP bar at the top of the screen while one is close
  const bossBar = document.createElement('div'); bossBar.className = 'pc-bossbar'; root.appendChild(bossBar);
  const bossTick = (dt, hp, running) => {
    let shown = null, sd = Infinity;
    for (const b of bosses) {
      if (b.dead) { if (worldMin() >= b.respawnGM) respawnBoss(b); continue; }
      if (!b.h.group.visible) continue;
      const p = b.h.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z);
      if (d < b.D.ai.disengage && d < sd) { sd = d; shown = b; }
      if (world.inside) { b.engaged = false; b.act = null; b.lunge = null; b.h.pivot.rotation.z = 0; continue; }
      if (b.kind === 'bear' && b.state === 'calm') {            // asleep: lingering close, or running past, wakes it
        const w = b.D.ai.wake;
        if (d < w.near) b.nearT += dt; else b.nearT = Math.max(0, b.nearT - dt);
        if (b.nearT > w.seconds || (running && d < w.run)) wakeBear(b);
        continue;
      }
      const ai = b.D.ai, heroHome = distanceTo(hp, b.homeV);
      if (!b.engaged && !b.returning && d < ai.engage && heroHome <= ai.leash) {
        b.engaged = true; b.cd = ai.alertDelay; b.rangedAt = clock + ai.ranged.interval;
        toast(`${b.D.name}發現你了！小心地上的紅圈！`);
      }
      if (b.engaged && (d > ai.disengage || heroHome > ai.leash || distanceTo(p, b.homeV) > ai.leash + ai.probe)) {
        b.engaged = false; b.act = null; b.lunge = null; b.returning = true; b.h.pivot.rotation.z = 0;
      }
      if (!b.engaged) {
        b.hp = Math.min(b.max, b.hp + dt * ai.healRate);
        moveToward(b, b.homeV.x, b.homeV.z, ai.returnSpeed, dt);
        if (distanceTo(p, b.homeV) < ai.arrive) {
          b.returning = false;
          if (b.kind === 'bear' && b.hp >= b.max) setBearForm(b, false);
        }
        continue;
      }
      if (paralysed(b)) { b.act = null; b.lunge = null; b.h.pivot.rotation.z = 0; continue; }
      if (b.lunge) {
        const l = b.lunge;
        if (controlled(b)) { b.lunge = null; continue; }
        moveToward(b, l.x, l.z, l.m.speed, dt, false);
        l.left -= dt;
        if (distanceTo(p, l) <= ai.strikeTolerance) { l.strike(); b.lunge = null; }
        else if (l.left <= 0) b.lunge = null;
        continue;
      }
      if (b.act) {
        b.act.t += dt; b.h.pivot.rotation.z = Math.sin(clock * 34) * 0.06;
        if (b.act.t >= b.act.dur) { b.h.pivot.rotation.z = 0; const a = b.act; b.act = null; a.go(); }
        continue;
      }
      faceTo(b, hp.x, hp.z);
      b.cd -= dt; if (b.cd <= 0 && !mode) chooseAct(b, hp, d);
      if (!b.act && d > ai.stop) moveToward(b, hp.x, hp.z, ai.speed, dt);
    }
    if (shown && (shown.engaged || shown.state === 'calm') && !world.inside) {
      const b = shown, sleeping = b.state === 'calm';
      const html = `<div class="bn"><span class="rk">${b.D.rank}</span>${b.D.name}${stIcons(b)}${sleeping ? '<small>（熟睡中…… 不要吵醒牠）</small>' : b.act ? `<small class="warn">${b.act.label ? b.act.label + '準備中！' : '蓄力中！'}</small>` : ''}</div><div class="hb"><i style="width:${Math.max(0, b.hp / b.max * 100)}%"></i></div><div class="hn">${Math.max(0, Math.ceil(b.hp))} / ${b.max}　·　${b.D.area}</div>`;
      setMarkup(bossBar, html); bossBar.classList.add('on');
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
  const setKey = (action, code) => {
    if (!Object.hasOwn(KEYS, action) || !keyAllowed(code) ||
        Object.entries(st.settings.keys).some(([k,v]) => k !== action && v === code)) return false;
    st.settings.keys[action] = code; save(st); updateKeyHints(); return true;
  };
  function settingsView() {
    const v = Math.round(st.settings.stepVol * 100);
    return `<div class="pc-settings"><div class="pc-head"><h2>設定</h2><div class="pc-say">設定會存在這個瀏覽器裡。</div><button class="pc-close" data-act="close">關閉 <span class="pc-kbd">Esc</span></button></div>
      <div class="row">${languageSelect()}<button class="pc-btn alt" data-set="language">套用語言（返回標題）</button></div>
      <div class="row"><span>腳步聲音量</span><input type="range" min="0" max="100" step="5" value="${v}" data-set="stepVol"><span class="val" id="pc-stepval">${v ? v + '%' : '關閉'}</span>
        <span class="note">拖到最左邊就是關閉腳步聲。</span></div>
      <div class="row"><span>試聽</span><span style="display:flex;gap:8px"><button class="pc-btn" data-set="tryWalk">走路</button><button class="pc-btn" data-set="tryRun">奔跑</button></span><span></span></div>
      <div class="row"><span>魔法音效音量</span><input type="range" min="0" max="100" step="5" value="${Math.round((st.settings.magicVol ?? 0.6) * 100)}" data-set="magicVol"><span class="val" id="pc-magicval">${Math.round((st.settings.magicVol ?? 0.6) * 100) || '關閉'}${Math.round((st.settings.magicVol ?? 0.6) * 100) ? '%' : ''}</span>
        <span class="note">蓄力完成、施法與命中的聲音。</span></div>
      <div class="row"><span>按鍵設定</span><div class="pc-key-settings">${Object.entries(KEY_LABELS).map(([k,label]) =>
        `<button class="pc-btn alt" data-bind-key="${k}">${label}　${binding === k ? '請按新鍵' : keyText(k)}</button>`).join('')}</div><button class="pc-btn alt" data-set="resetKeys">恢復預設</button><div class="note">WASD、方向鍵、Shift、滑鼠左鍵、Esc、Tab、數字鍵、E 與摺毛巾用的 R 為固定操作。</div></div>
      <div class="row"><span>畫質</span><button class="pc-btn alt" data-set="quality">${H.lite?'流暢模式・切換至精緻':'精緻模式・切換至流暢'}（重新載入）</button></div>
      <div class="row"><span>鏡頭</span><button class="pc-btn alt" data-set="zoomReset">恢復預設縮放</button></div>
      <div class="row"><span>文書工作</span><span style="display:flex;gap:8px"><button class="pc-btn ${st.settings.docMode !== 'keys' ? '' : 'alt'}" data-set="docHand">✏️ 手作模式</button><button class="pc-btn ${st.settings.docMode === 'keys' ? '' : 'alt'}" data-set="docKeys">⌨️ 鍵盤輸入</button></span><span></span>
        <span class="note">文書工作畫面裡也可以隨時切換。</span></div></div>`;
  }
  $('pc-gearbtn').addEventListener('click', () => { if (mode === 'settings') close(); else if (!mode) open('settings'); });
  panel.addEventListener('input', (e) => { if (mode !== 'settings') return;
    const mv = e.target.closest('[data-set="magicVol"]'); if (mv) { st.settings.magicVol = +mv.value / 100; const el = $('pc-magicval'); if (el) el.textContent = +mv.value ? mv.value + '%' : '關閉'; save(st); return; }
    const r = e.target.closest('[data-set="stepVol"]'); if (!r) return; st.settings.stepVol = +r.value / 100; const el = $('pc-stepval'); if (el) el.textContent = +r.value ? r.value + '%' : '關閉'; save(st); });
  panel.addEventListener('click', (e) => {
    if (mode !== 'settings') return;
    const key = e.target.closest('[data-bind-key]');
    if (key) { binding = key.dataset.bindKey; render(); return; }
    const b = e.target.closest('[data-set]'); if (!b) return; const k = b.dataset.set;
    if (k === 'tryWalk' || k === 'tryRun') { const run = k === 'tryRun'; for (let i = 0; i < 4; i++) setTimeout(() => footsteps.play({ foot: i & 1, run, force: true }), i * (run ? 260 : 420)); }
    else if (k === 'language') {
      const selected = panel.querySelector('[data-language]').value;
      if (selected === getLanguage()) return;
      save(st);
      setLanguage(selected);
      location.reload();
    }
    else if(k==='quality'){
      const value=H.lite?'high':'low',url=new URL(location.href);
      try{localStorage.setItem('paper-quality',value);url.searchParams.delete('quality');}
      catch{url.searchParams.set('quality',value);}
      save(st);location.assign(url);
    }
    else if (k === 'zoomReset') { world.zoom?.reset(); toast('已恢復預設鏡頭縮放'); }
    else if (k === 'resetKeys') { binding = null; st.settings.keys = { ...KEYS }; updateKeyHints(); commit(); toast('已恢復預設按鍵'); }
    else if (k === 'docHand' || k === 'docKeys') { st.settings.docMode = k === 'docKeys' ? 'keys' : 'hand'; save(st); render(); }
  });
  // ---- 體力（Shift 奔跑） ---------------------------------------------------------------------------------------------
  let stamina = 100, tired = false, lastRun = -9;
  const stamEl = $('pc-stam');

  // ---- 魔物名牌 -------------------------------------------------------------------------------------------------------
  const plates = foes.map(() => { const d = document.createElement('div'); d.className = 'pc-plate'; d.style.opacity = 0; $('pc-plates').appendChild(d); return { el: d, html: '' }; });

  // ---- 每幀 -----------------------------------------------------------------------------------------------------------
  let statusT = 0, clockT = 0, saveT = 6, lastInside = world.inside, chipT = 0;
  function renderClock() {
    const m = st.clock.min, day = m >= 6 * 60 && m < 18.5 * 60, el = $('pc-clock');
    const html = `<span style="font-size:16px">${day ? '☀' : '☾'}</span>第 ${st.clock.day} 天 ${hhmm(m)}`;
    setMarkup(el, html);
  }
  const renderFocus = () => {
    const el = $('pc-focus'), value = `${t('專注')} ${Math.floor(focus)}/${maxFocus()}`;
    if (el.textContent !== value) el.textContent = value;
  };
  // 即時播放與測試逐幀推進都走這裡，命中、狀態與特效在同一畫面結算。
  // 回報的居民在哪：街上看得到就指向本人，在店裡就指向那間店的門（公會、旅館、四間店）
  const RETURN_DOORS = { erin:'guildDoor', rosanna:'innDoor', food:'shopDoor_food', weapon:'shopDoor_weapon', stone:'shopDoor_stone', tailor:'shopDoor_tailor' };
  const returnTarget = (npc) => {
    const actor = world.stageActor?.(npc);
    if (actor?.visible && !world.inside) return { x:actor.position.x, z:actor.position.z };
    const door = H.spots[RETURN_DOORS[npc]];
    return door ? { x:door[0], z:door[1] } : null;
  };
  function renderQuestMarker() {
    syncQuestProps(); renderPinTag();
    const valid = (k) => k && (st.side[k]==='active' || st.side[k]==='ready') && explorationMarkers.some(m=>m.id===k);
    if (trackedExploration && !valid(trackedExploration)) trackedExploration = null;
    const key=trackedExploration ?? explorationMarkers.find(m=>st.side[m.id]==='active')?.id ?? explorationMarkers.find(m=>st.side[m.id]==='ready')?.id;
    const ready = key && st.side[key]==='ready';
    const m=key && (ready ? returnTarget(EXPLORATIONS[key].npc) : st.side[key]==='active' && explorationMarkers.find(m=>m.id===key));
    questMarker.hidden=!m || !!world.inside || !!mode;
    if (questMarker.hidden) return;
    const [x,y]=toScreen(m.x,2.8,m.z), bounds=canvas.getBoundingClientRect();
    const left=Math.max(bounds.left+72,Math.min(bounds.right-72,x));
    const top=Math.max(bounds.top+56,Math.min(bounds.bottom-65,y));
    questMarker.style.transform=`translate(${left}px,${top}px)`;
    const heading=Math.abs(x-left)>Math.abs(y-top) ? (x<left?'←':'→') : (y<top?'↑':'↓');
    const label=(left===x&&top===y?'◆':heading)+' '+(ready ? `${t('回報')} · ${t(npcProfiles[EXPLORATIONS[key].npc].name)}` : t(EXPLORATIONS[key].destination));
    if (questMarker.textContent!==label) questMarker.textContent=label;
  }
  const tick = (_time, dt, elapsed) => {
    if(H.mobile&&innerHeight>innerWidth&&mode!=='shopjob'){H.blockMove=true;return;}
    tickEmotes(dt);director.tick(dt);
    if(H.cinematic||(talk?.sticky&&talk.staged)){H.blockMove=true;return;}
    clock += dt; cool = Math.max(0, cool - dt);
    if (!dying && clock >= focusRegenAt && focus < maxFocus()) {
      focus = Math.min(maxFocus(), focus + MAGIC.focusRegen * dt);
      renderFocus();
    }
    if (preparing?.charging && (mode || dying || status.stun > clock)) stopCharge();   // 開介面、倒下等：只中斷詠唱，保留目前選擇的魔法（第 17 節存檔）
    if (world.inside !== lastInside) {
      lastInside = world.inside;
      FX().clear();
      if (ward.hp && ward.until > clock) FX().ward({ ...ward, target: H.hero.group, seconds: ward.until - clock });
    }   // 換場景（進出建築）：清掉殘留特效
    spellStep(); gfx?.update(dt);               // 飛行中的法術到達就判定；魔法特效、地面物品特效
    statusStep(dt);                                                // 異常狀態：燃燒跳動、到期、移動限制（上一幀到這一幀的移動量）
    pressStep();                                                   // 左鍵按住滿 0.2 秒：進入詠唱
    groundStep(dt);                                                // 地面物品：到期、閃爍、地圖切換、拾取提示
    if ((chipT -= dt) <= 0) { chipT = 0.1; renderSpellChip(); if (wheel) renderWheel(); }
    H.blockMove = !!mode || dying || sleeping || status.stun > clock;         // any panel or talk open, down, or paralysed: she stands still
    for (let i = fxList.length - 1; i >= 0; i--) { const f = fxList[i]; f.t += dt; f.update(f.t / f.dur); if (f.t >= f.dur) { f.update(1); f.end?.(); fxList.splice(i, 1); } }
    const nowGM = worldMin();
    for (const f of foes) if (f.dead && nowGM >= f.respawnGM) { clearStatuses(f); f.dead = false; f.hp = f.max; f.aggro = 0; f.h.group.position.copy(f.home); world.show(f.h, true, 0); }
    for (const [i, t] of herbBack.entries()) if (t && nowGM >= t) { herbBack[i] = 0; herbOK[i] = true; world.show(world.herbs[i], true); }
    // 遊戲時間（全域時鐘）：天亮天黑、換日（每日刷新）、營業時間
    const beforeDay = st.clock.day, wasOpen = guildOpen();
    if (mode === 'cook') cookStep();                              // 做早餐：火候用真實時間走，世界時間照常推進（開發指令 06）
    advanceWorldTime(elapsed);
    shopJobs.tick();
    if (mode === 'shopjob' && (!craftOpenHere(shopKey) || panel.dataset.job === 'market' && !shopJobs.hours(shopKey, 'market'))) close();
    if (world.inside === 'guild' && guildOpen()) {                // 打烊前 30、10 分鐘提醒
      const left = GUILD_CLOSE - st.clock.min;
      for (const wm of CLOSING_WARN) { const k = `${st.clock.day}-guild-${wm}`; if (left <= wm && !warned.has(k)) { warned.add(k); toast(`艾琳：「再 ${wm} 分鐘公會就要打烊囉（${hhmm(GUILD_CLOSE)}）～」`); } }
    }
    if (!dying && mode !== 'death' && wasOpen && (!guildOpen() || beforeDay !== st.clock.day) && world.inside === 'guild') {
      if (mode) close();
      sayTo([E(`啊，已經 ${hhmm(GUILD_CLOSE)} 了！公會要打烊囉～明天早上 ${hhmm(GUILD_OPEN)} 再來吧！`)], true);
      setTimeout(() => { if (!dying && mode !== 'death' && world.inside === 'guild') { endTalk(); world.go('town'); toast('公會打烊了，回到了風鈴鎮'); } }, 2600);
    }
    shopTick();                                                   // 店鋪：打烊前提醒、打烊送客
    storyStep(dt);                                                // 主線劇情：自動觸發的事件、教學道具
    if ((clockT -= dt) <= 0) {
      clockT = 0.5; renderClock(); world.setTime?.(st.clock.min / 60);
      if (mode === 'log' && logTab === 'shop') {
        const route = panel.querySelector('[data-shop-job="bread"]');
        if (route) {
          const label = shopJobs.status('bread');
          if (route.textContent !== label) route.textContent = label;
        }
      }
    }
    if ((saveT -= dt) <= 0) { saveT = 6; deliverMailbox(); save(st); }
    if (aiming && (mode || dying)) cancelAim(true);                // 開了介面或倒下：取消瞄準（不消耗）
    const hp = H.hero && H.hero.group.position; if (!hp) return;
    staffWaiting = world.stepStaff?.(st.clock.min, dt, Boolean(mode || talk || dying), hp, talk?.staff);
    staffBubble.hidden = !staffWaiting;
    if (staffWaiting) {
      const [x,y] = toScreen(staffWaiting.x,staffWaiting.y,staffWaiting.z);
      staffBubble.style.left = x + 'px';
      staffBubble.style.top = y + 'px';
    }
    if (!dying && hp.x > TOWN_EDGE_X) st.lastTown = DEFAULT_TOWN;   // 記錄最後到訪的城鎮（目前只有風鈴鎮；它的範圍在 x > -50）
    if (mode === 'ledger' && (!near || (near.kind !== 'desk' && near.kind !== 'innbook'))) close();
    if (mode === 'towel' && (!near || near.kind !== 'towels')) close();
    // the lodging runs out at its check-out time
    if (st.lodging && (st.clock.day > st.lodging.untilDay || (st.clock.day === st.lodging.untilDay && st.clock.min >= st.lodging.untilMin))) { st.lodging = null; toast('綿羊亭的房間到退房時間了'); save(st); }
    // 攻擊時轉向游標那一側
    if (H.heroTurn === 'directional') H.hero.group.userData.aimHeading = flipUntil > clock ? aimHeading : undefined;
    else if (swing) swing.scale.x = flipUntil > clock ? flipSide * Math.sign(H.hero.pivot.scale.x || 1) : 1;
    // 奔跑與體力
    const running = (shiftDown || touchRun) && H.heroMoving && !tired && !mode && stamina > 0;
    H.heroRunning = running;                                       // 腳步聲依走路／奔跑換音色
    if (running) { stamina = Math.max(0, stamina - (30 / (1 + st.progress.alloc.END * .03)) * dt); lastRun = clock; if (stamina <= 0) { tired = true; toast('跑不動了…喘口氣'); } }
    else if (clock - lastRun > 0.6) stamina = Math.min(100, stamina + (22 + st.progress.alloc.END * .35) * dt);
    if (tired && stamina >= 35) tired = false;
    chargeStep(dt, running);                                       // 長按蓄力（奔跑會取消）
    H.speedMul = (running ? 1.75 : 1) * (preparing?.charging ? MAGIC.chargeMoveMul : 1) * (buffs.haste > clock ? buffs.hasteMul : 1) * (status.slow > clock ? 0.55 : 1) * (status.bind > clock ? 0.4 : 1) * (status.stink > clock ? 0.8 : 1);
    if (stamina < 100 || running) {
      const [sx, sy] = toScreen(hp.x, hp.y + 5.4, hp.z);
      stamEl.style.left = sx + 'px'; stamEl.style.top = sy + 'px'; stamEl.firstChild.style.width = stamina + '%'; stamEl.classList.toggle('tired', tired); stamEl.style.opacity = 1;
    } else stamEl.style.opacity = 0;
    // 中毒：每秒 1 點
    if (status.poison > clock && clock > status.poisonTick) { status.poisonTick = clock + 1; hurt(1, null, '中毒'); }
    renderQuestMarker();
    if ((statusT -= dt) <= 0) { statusT = 0.4; renderStatus(); }
    // 魔物的反應與出手
    for (const [i, f] of foes.entries()) {
      const pl = plates[i];
      if (f.dead || !f.h.group.visible) { pl.el.style.opacity = 0; if (f.wind) { f.wind = 0; f.h.pivot.rotation.z = 0; } continue; }
      const p = f.h.group.position, d = Math.hypot(hp.x - p.x, hp.z - p.z);
      if ((f.kind === 'slime' || f.kind === 'beetle') && d < 3.2) f.aggro = Math.max(f.aggro, clock + 6);   // 史萊姆、糞甲蟲寶受到威脅會主動攻擊
      if (f.aggro > clock && d > 16) f.aggro = 0;                                   // 跑遠就放棄
      f.cd -= dt;
      if (paralysed(f)) { f.wind = 0; f.h.pivot.rotation.z = 0; }   // 麻痺：停止普通攻擊（束縛只禁止移動，仍可原地攻擊）
      else if (f.wind > 0) {                                                        // 蓄力：抖動，然後出手
        f.wind -= dt; f.h.pivot.rotation.z = Math.sin(clock * 38) * 0.09;
        if (f.wind <= 0) { f.h.pivot.rotation.z = 0; fire(f); }
      } else if (f.aggro > clock && f.cd <= 0 && d < f.D.range && !mode && !world.inside) { combatStoryHint(); f.wind = f.kind === 'spirit' ? 0.8 : 0.65; f.cd = 2.3 + Math.random() * 1.2; }
      f.h.group.userData.facingHeading = f.wind > 0 && d > 0.001
        ? Math.atan2(hp.x - p.x, hp.z - p.z) : undefined;
      // 名牌：交戰中、受傷或靠近時顯示
      const show = (f.aggro > clock || f.hp < f.max || d < 7) && d < 22;
      if (show) {
        const [sx, sy, sz] = toScreen(p.x, f.D.y + (f.kind === 'spirit' ? 1.6 : 1.0), p.z);
        if (sz < 1) { pl.el.style.left = sx + 'px'; pl.el.style.top = sy + 'px'; }
        const html = `${f.wind > 0 ? '<div class="warn">!</div>' : ''}<div>${f.D.name} Lv${f.lv}${stIcons(f)}</div><div class="bar"><i style="width:${Math.max(0, f.hp / f.max * 100)}%"></i></div>`;
        if (html !== pl.html) { pl.el.innerHTML = html; pl.html = html; }
        pl.el.style.opacity = sz < 1 ? 1 : 0;
      } else pl.el.style.opacity = 0;
    }
    bossTick(dt, hp, running);
    updateCastGuides();
    FX().update(dt);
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
    near = interactionAt(hp);
    if (near || mode || dying || sleeping || wheel || preparing?.charging) pickupEl.style.display = 'none';
    if (mode === 'craft' && insideShop() !== shopKey) close();
    if ((mode === 'shop' || mode === 'board') && (!near || (mode === 'shop' && (near.shop || near.type) !== shopKey) || (mode === 'board' && near.kind !== 'board'))) close();
    if (mode === 'talk' && talk && !talk.sticky && near && !['npc', 'clue', 'stairs', 'roombed', 'door2'].includes(near.kind)) endTalk();   // the talk that thing itself opened stays
    const canInteract = !mode && !wheel && !preparing?.charging && !dying && !sleeping;
    const workPrompt = near?.kind === 'craft' && canInteract;
    prompt.classList.toggle('craft-prompt', workPrompt);
    if (near && canInteract) {
      const [sx, sy] = toScreen(near.x, near.y || 4.2, near.z);
      prompt.style.left = sx + 'px'; prompt.style.top = sy + 'px';
      const label = `<span class="pc-kbd">E</span>${labelOf(near)}`;
      const html = workPrompt ? `<button type="button">${label}</button>` : label;
      setMarkup(prompt, html);
      prompt.style.opacity = 1;
    } else prompt.style.opacity = 0;
  };
  function renderStatus() {
    const html = (status.slow > clock ? '<div class="pc-chip pc-status slow">黏住了・變慢</div>' : '') + (status.poison > clock ? '<div class="pc-chip pc-status poison">中毒</div>' : '') + (status.stink > clock ? '<div class="pc-chip pc-status stink">惡臭</div>' : '') + (status.bind > clock ? '<div class="pc-chip pc-status slow">電網束縛</div>' : '') + (status.stun > clock ? '<div class="pc-chip pc-status poison">麻痺！</div>' : '')
      + (ward.until > clock && ward.hp > 0 ? `<div class="pc-chip pc-status buff">魔法護衣 ${ward.hp}・${Math.max(1, Math.ceil(ward.until - clock - 1e-9))} 秒</div>` : '')
      + (buffs.haste > clock ? `<div class="pc-chip pc-status buff">風之加護 ${Math.ceil(buffs.haste - clock)}s</div>` : '') + (buffs.guard > clock ? `<div class="pc-chip pc-status buff">岩石護壁 ${Math.ceil(buffs.guard - clock)}s</div>` : '') + (aiming ? `<div class="pc-chip pc-status buff">瞄準中：${ITEMS[aiming.id].use.label}（右鍵取消）</div>` : '');
    const el = $('pc-stat'); setMarkup(el, html);
  }
  // 讀檔：恢復上次選擇的魔法（第 17 節）
  if (st.magic.selected && learned(st.magic, st.magic.selected)) preparing = { id: st.magic.selected, charging: false, t: 0, ready: false, aim: null };
  if (H.mobile) {
    document.body.classList.add('pc-mobile');
    const controls = document.createElement('section');
    controls.className = 'pc-touch';
    controls.innerHTML = `<div class="pc-stick" role="img" aria-label="移動搖桿"><i></i></div>
      <div class="pc-touch-actions"><button data-touch="run">衝刺</button><button data-touch="interact">互動</button><button data-touch="magic">技能</button></div>
      <div class="pc-touch-menu"><button data-touch="bag">背包</button><button data-touch="gear">裝備</button><button data-touch="abilities">能力</button><button data-touch="log">任務</button><button data-touch="research">研究</button></div>`;
    root.appendChild(controls);
    const portrait = document.createElement('div');
    portrait.className = 'pc-rotate';
    portrait.textContent = '請將手機轉橫遊玩';
    root.appendChild(portrait);
    const stick = controls.querySelector('.pc-stick'), knob = stick.firstElementChild;
    let steeringId = null, runId = null;
    const resetTouch = () => {
      steeringId = runId = null;
      touchRun = false;
      knob.style.transform = '';
      window.__papercraft?.steer(null);
    };
    const moveTouch = (event) => {
      if (event.pointerId !== steeringId) return;
      if (mode || wheel || H.cinematic) { resetTouch(); return; }
      const b = stick.getBoundingClientRect(), x = event.clientX-b.left-b.width/2, z = event.clientY-b.top-b.height/2;
      const r = Math.hypot(x,z), scale = Math.min(1,b.width*.30/(r||1));
      knob.style.transform = `translate(${x*scale}px,${z*scale}px)`;
      if (r < 8) window.__papercraft?.steer(null);
      else {
        const angle = Math.round(Math.atan2(x,z)/(Math.PI/4))*(Math.PI/4);
        window.__papercraft?.steer(Math.sin(angle),Math.cos(angle));
      }
    };
    stick.addEventListener('pointerdown', (e) => {
      if (steeringId !== null || mode || H.cinematic) return;
      steeringId = e.pointerId; stick.setPointerCapture(e.pointerId); moveTouch(e);
    });
    stick.addEventListener('pointermove',moveTouch);
    for (const event of ['pointerup','pointercancel','lostpointercapture'])
      stick.addEventListener(event,(e)=>{if(e.pointerId===steeringId){steeringId=null;knob.style.transform='';window.__papercraft?.steer(null);}});
    const run = controls.querySelector('[data-touch=run]');
    run.addEventListener('pointerdown',(e)=>{runId=e.pointerId;run.setPointerCapture(e.pointerId);touchRun=true;});
    for (const event of ['pointerup','pointercancel','lostpointercapture'])
      run.addEventListener(event,(e)=>{if(e.pointerId===runId){runId=null;touchRun=false;}});
    addEventListener('blur',resetTouch);
    addEventListener('resize',resetTouch);
    controls.addEventListener('click',(e)=>{
      const key=e.target.closest('[data-touch]')?.dataset.touch;
      if (!key || key==='run' || (H.cinematic && key!=='interact')) return;
      if (key==='interact') {
        if (mode==='talk') advance();
        else if (!mode && !preparing?.charging) {
          const it=interactionAt(H.hero.group.position);
          if(it) interact(it); else pickup();
        }
      } else if (key==='magic') {
        if(mode==='touch-magic') close(); else if(!mode) open('touch-magic');
      } else if (key==='research') {
        if(mode==='research')close();else if(!mode)openResearch();
      } else if(mode===key) close();
      else if(!mode) open(key);
    });
    const hotbar=$('pc-hotbar');
    let hotTap;
    hotbar.addEventListener('pointerdown',e=>{
      const key=e.target.closest('[data-hot]');
      if(e.pointerType==='touch'&&key)hotTap={pointer:e.pointerId,i:Number(key.dataset.hot),x:e.clientX,y:e.clientY};
    });
    addEventListener('pointermove',e=>{
      if(hotTap?.pointer===e.pointerId&&Math.hypot(e.clientX-hotTap.x,e.clientY-hotTap.y)>9)hotTap=null;
    });
    addEventListener('pointercancel',()=>{hotTap=null;});
    addEventListener('pointerup',e=>{
      if(hotTap?.pointer!==e.pointerId)return;
      const i=hotTap.i;hotTap=null;
      if(!mode&&!H.cinematic)useHot(i);
    });
    panel.addEventListener('click',(e)=>{
      const id=e.target.closest('[data-touch-spell]')?.dataset.touchSpell;
      if(mode==='touch-magic'&&id){close();prepareSpell(id);}
    });
  }
  updateKeyHints(); hud(); renderFocus(); renderSpellChip(); H.onStep(tick);
  prompt.addEventListener('click', () => { if (!mode && !wheel && !preparing?.charging && near?.kind === 'craft') interact(near); });
  window.__shop = { state: st, open, close, buy, sell, equipAt, unequip, useAt, useHot, attack, foes, shots, stats, takeQuest, interact: (k) => interact(k), say: sayTo, erin: () => sayTo(erinMenu()), advance, choose,
    // 主線劇情（測試用）：引擎、劇情可用的功能、場景（go／inside／dummy）、目前的對話與登記表狀態
    storyDebug: { get engine() { return story; }, api: storyApi, world, inter, get talk() { return talk && { i: talk.i, page: talk.pages[talk.i] && { who: talk.pages[talk.i].who, text: talk.pages[talk.i].text, choices: (talk.pages[talk.i].choices || []).map(([l]) => l) } }; }, get reg() { return reg && { ...reg, picks: [...reg.picks] }; }, get mode() { return mode; }, get sleeping() { return sleeping; }, setFocus: (v) => { focus = v; renderFocus(); }, clearCooldowns: () => { for (const k of Object.keys(spellCooldowns)) delete spellCooldowns[k]; } },
    ...(capture ? { advanceWorldTime, postingsFor, boardConfig: BOARD, setKey, bagLimit, pickRange, get attackReady() { return cool <= 0; },
      bossConfig: BOSS_DEF, journalKnown: known, moneyText, turnIn,
      save: () => save(st) } : {}),
    elements: ELEMENTS, spells: SPELLS, magicConfig: MAGIC, elementMul, castSpell, prepareSpell, cancelSpell,
    get pendingSpells() { return pendingSpells.map((p) => ({ ...p })); },
    statusConfig: STATUS, groundConfig: GROUND, weaponConfig: WEAPON_ATTACK, applyEffect, effDef, spellCost, spellDamage, spellCooldownOf,
    pickup, discardAt, spawnGround, nearGround, get ground() { return st.ground.map((g) => ({ ...g })); }, get gfxStats() { return gfx ? gfx.stats() : null; },
    ...(capture ? {
      combineResearch, researchPreview, researchRules: RESEARCH,
      chainHits: () => chainHits.map(({ from, to, ...event }) =>
        ({ ...event, from: foes.indexOf(from) < 0 ? from.key : foes.indexOf(from),
          to: foes.indexOf(to) < 0 ? to.key : foes.indexOf(to) })),
      spellFxEvents: () => spellFxEvents.slice(),
      statusFx: (f) => mfx?.statusSnapshot(f.h.group) ?? {},
      wardFx: () => mfx?.wardSnapshot() ?? null,
      foeFxBounds: (f) => mfx?.bodySnapshot(f.h.group),
      activeSpellFx: () => mfx?.visualSnapshot() ?? [],
      researchReachability: () => reachableSpells(SPELLS, Object.keys(ELEMENTS), renewableMaterials()),
      researchLog: () => [...st.magic.combinations, ...Object.keys(st.magic.failedCombinations)],
      resetResearchTestCast: () => { focus = MAGIC.focusMax; ward = { hp: 0, until: 0 }; FX().wardEnd(); renderFocus(); },
    } : {}),
    openWheel, closeWheel, get wheel() { return wheel && { ...wheel }; }, get press() { return press && { ...press }; }, get uiArt() { return !!UIART; }, get groundFx() { return !!gfx; },
    heroWidth, stsOf: (f) => ({ ...(f.sts || {}) }), items: ITEMS, get attacks() { return attack.count || 0; }, get weaponCool() { return cool; }, fxStats: () => (mfx && mfx.stats ? mfx.stats() : null), get fxReady() { return !!mfx; }, openResearch, chooseTalents, proficiency,
    get magic() { return { ...structuredClone(st.magic), focus, now: clock, cooldowns: { ...spellCooldowns }, preparing: preparing && { ...preparing } }; },
    recipes: RECIPES, craftSettings: CRAFT, openCraft, sellPrice,
    craft: (id, { accuracy = 1, coverage = accuracy } = {}) => {
      if (!Number.isFinite(accuracy) || !Number.isFinite(coverage)) return { ok: false, reason: '準確度與完成度必須是數字' };
      return finishCraft(RECIPES.find((r) => r.id === id), Math.max(0, Math.min(1, accuracy)), Math.max(0, Math.min(1, coverage)));
    },
    get stamina() { return stamina; }, status, aimAt, toScreen, bosses, inter, world, get mode() { return mode; }, get cook() { return cook; }, _hurt: (d, why, k) => hurt(d, why, k), _add: (id, n, extra) => { const r = add(id, n, extra); commit(); return r; }, useStone, cancelAim, castAim, get aiming() { return aiming; }, hotAssign, get buffs() { return { ...buffs, now: clock }; }, get dying() { return dying; }, get safeUntil() { return safeUntil; },
    get near() { return near; }, shopOpen, shopRemark, get talkText() { return talk ? talk.pages.map((p) => p.text) : null; },
    reset: () => { localStorage.removeItem(SAVE); localStorage.removeItem(SAVE_V1); location.reload(); } };
  if (capture) Object.defineProperty(window.__shop, 'researchWard', {
    get: () => ward.until > clock ? { ...ward } : { hp: 0, until: 0 },
  });
  return window.__shop;
}
