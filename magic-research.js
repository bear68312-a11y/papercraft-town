/* 研究配方與進階魔法。卡片識別碼分為元素 e、素材 m、魔法 s。 */
export const RESEARCH = Object.freeze({
  fee: [0, 120, 260], failedFee: 20, refineFee: 80, refineXP: 8, legacyDiscount: 1,
  pulseGap: 0.85, tierCooldown: [0, 0.55, 1.1],
});
export const MATERIALS = {
  moonHerb: ['木', '攏聚水氣'], slimeGel: ['水', '凝形保水'], acidGel: ['木', '腐蝕表層'],
  windFeather: ['風', '引導氣流'], flowerDew: ['水', '保留療癒精華'], windCrystal: ['風', '穩定渦流'],
  metalGel: ['金', '凝聚金屬微粒'], babyShell: ['火', '耐熱護形'], stinkBall: ['火', '受熱迸散'],
  richSoil: ['土', '壓實定形'], bearPelt: ['火', '隔熱蓄暖'], bearClaw: ['金', '集中刃口'],
  kingArmor: ['土', '耐壓承重'], cannonPart: ['金', '束成直線'], stinkCore: ['火', '集中燃性'],
  spiderSilk: ['雷', '牽引電弧'], thunderCore: ['雷', '蓄積電荷'], spiderEgg: ['雷', '隔層封存'],
};

const initial = [
  ['vine', 'e:木', 'm:moonHerb'], ['waterBolt', 'e:水', 'm:slimeGel'],
  ['lightning', 'e:雷', 'm:thunderCore'], ['fireball', 'e:火', 'm:stinkBall'],
  ['windBlade', 'e:風', 'm:windFeather'], ['earthSpike', 'e:土', 'm:richSoil'],
  ['metalBlade', 'e:金', 'm:metalGel'], ['herbPull', 'e:風', 'm:moonHerb'],
  ['lightning', 'e:雷', 'm:spiderSilk'],
  ['waterBolt', 'e:水', 'm:flowerDew'],
];

// 識別碼、名稱、階級、輸入、形態、威力或容量、半徑／線寬、射程、魔力、異常、觀察筆記。
const branches = {
  木: [
    ['leafDart', '葉針', 1, 'e:木', 'm:acidGel', 'line', 24, .7, 9, 16, 'pierce', '腐蝕膠液蝕薄葉脈，薄尖能擦過甲縫。'],
    ['mintMend', '薄荷復甦', 1, 'e:木', 'm:flowerDew', 'heal', 16, 1.2, 0, 14, null, '枝葉鎖住露珠的療癒精華。'],
    ['brambleFan', '荊網', 2, 's:vine', 'e:土', 'area', 34, 3.5, 10, 27, 'bind', '攀附土層的藤蔓能向四周張開。'],
    ['barkGuard', '樹皮護衣', 2, 's:mintMend', 'm:richSoil', 'ward', 25, 1.3, 0, 25, null, '土粒嵌入葉纖維，讓它得以承受撞擊。'],
    ['rootField', '蔓根地網', 3, 's:brambleFan', 'm:moonHerb', 'pulse', 10, 3.4, 10, 45, 'bind', '月露引根，收縮後仍能沿地面再抽兩道新根。'],
    ['groveMend', '森息復甦', 3, 's:mintMend', 's:barkGuard', 'heal', 48, 1.8, 0, 38, null, '樹皮保留露珠，回輸時仍有充足藥性。'],
  ],
  水: [
    ['dewMend', '清露', 1, 'e:水', 'm:moonHerb', 'heal', 20, 1.1, 0, 16, null, '薄荷的葉面先聚起水珠，清露能緩解傷痛。'],
    ['waterMist', '水霧', 1, 'e:水', 'e:風', 'area', 17, 3.2, 10, 16, 'wet', '散開的細水滴容易沾在四周。'],
    ['waterJet', '穿流', 2, 's:waterBolt', 'e:金', 'line', 37, .95, 13, 25, 'wet', '以薄刃約束水流，水束能維持到遠處。'],
    ['waterVeil', '水膜護衣', 2, 's:dewMend', 'm:slimeGel', 'ward', 29, 1.4, 0, 26, null, '凝膠使水膜能分散衝擊。'],
    ['rainPool', '回潮雨陣', 3, 's:waterMist', 's:waterBolt', 'pulse', 24, 4, 12, 44, 'wet', '水彈補給霧層，落水能反覆濡濕地面。'],
    ['springMend', '甘泉復甦', 3, 's:dewMend', 'm:flowerDew', 'heal', 55, 1.8, 0, 42, null, '凝露加在清泉之中，能讓療癒力留在水裡。'],
  ],
  雷: [
    ['sparkThread', '細電索', 1, 'e:雷', 'e:金', 'line', 24, .65, 11, 19, 'para', '金屬把散電約成細長的一束。'],
    ['staticRing', '浮電環', 1, 'e:雷', 'e:風', 'area', 23, 2.9, 11, 19, 'para', '轉動的空氣把電屑送往環外。'],
    ['arcLance', '奔弧', 2, 's:sparkThread', 'e:水', 'line', 42, 1.1, 13, 31, 'para', '細水為電索續路，電弧因此拉長。'],
    ['stormSeal', '雷印', 2, 's:lightning', 'e:土', 'area', 52, 3, 11, 34, 'para', '大地接住電荷，放電集中在落印之處。'],
    ['stormField', '迴雷地陣', 3, 's:staticRing', 's:lightning', 'pulse', 24, 3.5, 12, 51, 'para', '雷球失去外殼後仍能沿環分次放電。'],
    ['thunderRail', '紫霆直落', 3, 's:arcLance', 'm:spiderSilk', 'line', 67, 1.3, 16, 49, 'para', '帶電絲沿直路編排，高密度的電弧便不易逸散。'],
  ],
  火: [
    ['emberShot', '引火飛星', 1, 'e:火', 'e:風', 'line', 25, .75, 10, 18, 'burn', '順著一股風送火星，途中也能引燃。'],
    ['warmWard', '暖殼', 1, 'e:火', 'm:babyShell', 'ward', 18, 1.2, 0, 18, null, '耐熱甲殼讓火氣結成有韌性的外罩。'],
    ['cinderBurst', '散燼', 2, 's:fireball', 'e:風', 'area', 39, 3.65, 12, 30, 'burn', '氣流撥開火球，使餘燼散得更遠。'],
    ['kilnJet', '爐口焰', 2, 's:fireball', 'm:babyShell', 'line', 45, 1, 12, 31, 'burn', '殼緣在受熱時仍可束住火流。'],
    ['hearthField', '餘燼地爐', 3, 's:cinderBurst', 'm:stinkBall', 'pulse', 24, 3.8, 11, 49, 'burn', '顆粒的外層燒盡後，內層還會接續迸開。'],
    ['forgeWard', '熔爐護衣', 3, 's:warmWard', 'm:kingArmor', 'ward', 58, 1.8, 0, 44, null, '硬甲容納更高的溫度，火衣能保持厚度。'],
  ],
  風: [
    ['draftPush', '推風', 1, 'e:風', 'e:風', 'area', 18, 2.8, 10, 15, 'knock', '兩路氣流在落點匯合，風壓向外推開。'],
    ['sweepingAir', '掠地風', 1, 'e:風', 'e:土', 'line', 21, .85, 11, 16, 'knock', '貼住地面的氣流能沿直路傳遞推力。'],
    ['basketWind', '兜風採集', 2, 's:herbPull', 'm:windFeather', 'gather', 0, 3.1, 10, 20, null, '羽片托住回風，便能兜起更大片的成熟草葉。'],
    ['crossGale', '疊刃風', 2, 's:windBlade', 'e:風', 'line', 38, 1.15, 15, 28, 'knock', '第二股風扶住刃腹，使風刃能一路切過。'],
    ['harvestGale', '迴風採集', 3, 's:basketWind', 'm:windCrystal', 'gather', 0, 5, 13, 33, null, '結晶固定回風中心，採集時不易散開。'],
    ['galeField', '三迴風陣', 3, 's:crossGale', 's:draftPush', 'pulse', 24, 4, 13, 43, 'knock', '推風折返後再遇刃面，使落點多次起風。'],
  ],
  土: [
    ['clayGuard', '陶衣', 1, 'e:土', 'm:slimeGel', 'ward', 22, 1.2, 0, 18, null, '凝膠黏起細土，形成薄而不易散的護層。'],
    ['gritCast', '礫刺', 1, 'e:土', 'm:babyShell', 'line', 26, .8, 10, 18, 'break', '細礫順著甲殼的稜線前竄，能敲鬆表層。'],
    ['stoneRidge', '岩脊', 2, 's:earthSpike', 'e:金', 'line', 43, 1.15, 11, 30, 'break', '金屬碎屑導出一整列壓緊的岩錐。'],
    ['mireSeal', '沉泥印', 2, 's:earthSpike', 'e:水', 'area', 33, 3.5, 10, 26, 'wet', '土錐散開時放出積水，能拖慢經過的魔物。'],
    ['faultField', '裂脊地陣', 3, 's:stoneRidge', 'm:richSoil', 'pulse', 24, 3.5, 11, 50, 'break', '壓實的土層一段段鬆脫，裂隙依次張開。'],
    ['bastionWard', '岩堡護衣', 3, 's:clayGuard', 's:earthSpike', 'ward', 64, 1.8, 0, 47, null, '護衣以交錯的土錐互相支撐，能承受更重的 撞擊。'],
  ],
  金: [
    ['filingShot', '鐵屑針', 1, 'e:金', 'e:風', 'line', 27, .7, 12, 19, 'pierce', '風把鐵屑拉成狹長針路，便能鑽入縫隙。'],
    ['foilGuard', '薄箔護衣', 1, 'e:金', 'm:babyShell', 'ward', 20, 1.2, 0, 18, null, '在甲殼上壓展金屬，薄箔便可貼身彎曲。'],
    ['shearLine', '銀剪', 2, 's:metalBlade', 'e:風', 'line', 47, 1.05, 14, 32, 'pierce', '風托住刃面，金刃掠過第一處碰撞後仍向前。'],
    ['plateFall', '落鐵片', 2, 's:metalBlade', 'e:土', 'area', 43, 2.9, 11, 31, 'break', '泥的重量牽引金屬落下，撞擊能鬆動甲片。'],
    ['bladeField', '疊刃地陣', 3, 's:shearLine', 's:plateFall', 'pulse', 24, 3.1, 12, 52, 'pierce', '落地的鐵片先後立起，留下三次切擊。'],
    ['ironBastion', '鐵壁護衣', 3, 's:foilGuard', 'm:metalGel', 'ward', 62, 1.8, 0, 46, null, '凝膠填滿薄箔的接縫，讓交疊的金屬保持貼合。'],
  ],
};

export const EXTRA_SPELLS = {};
export const RECIPES9 = initial.map(([id, a, b]) => ({ id, a, b }));
for (const [element, rows] of Object.entries(branches)) {
  rows.forEach(([id, name, rank, a, b, kind, power, radius, range, cost, effect, note], icon) => {
    EXTRA_SPELLS[id] = {
      name, element, rank, tier: ['初階', '中階', '高階'][rank - 1], kind, radius, range, cost, effect, icon,
      damage: ['area', 'line', 'pulse'].includes(kind) ? power : 0, power,
      travel: kind === 'line' ? { speed: 24 } : { delay: rank >= 3 ? .46 : .33 },
      research: { note }, ...(kind === 'ward' ? { duration: [7, 10, 13][rank - 1] } : {}),
    };
    RECIPES9.push({ id, a, b });
  });
}
// 先以水流作導體，再接電索。置入相反順序時，電索會先逸散。
RECIPES9.push({ id: 'arcLance', a: 's:waterBolt', b: 's:sparkThread', ordered: true });

export const pairKey = (a, b, ordered = false) => (ordered ? [a, b] : [a, b].sort()).join(ordered ? '>' : '+');
const byPair = new Map(RECIPES9.map((r) => [pairKey(r.a, r.b, r.ordered), r]));
if (byPair.size !== RECIPES9.length) throw new Error('研究配方重複');
export const findRecipe = (a, b) => byPair.get(pairKey(a, b, true)) || byPair.get(pairKey(a, b));
export const cardElement = (card, spells) => {
  if (typeof card !== 'string') return null;
  const key = card.slice(2);
  if (card.startsWith('e:')) return ['木', '水', '雷', '火', '風', '土', '金'].includes(key) ? key : null;
  if (card.startsWith('m:') && Object.hasOwn(MATERIALS, key)) return MATERIALS[key][0];
  if (card.startsWith('s:') && Object.hasOwn(spells, key)) return spells[key].element;
  return null;
};
export function researchHint(a, b, spells) {
  if (findRecipe(b, a)?.ordered) return '後放的水來不及接住已散的電弧。載體要先穩住。';
  const ea = cardElement(a, spells), eb = cardElement(b, spells);
  if (ea === '火' && eb === '火') return '兩股熱氣搶占同一處空間，還沒凝成形便散了。';
  if ([ea, eb].includes('火') && [ea, eb].includes('水')) return '游離的水氣帶走了熱量，兩股魔力都沒能定形。';
  if (a.startsWith('m:') && b.startsWith('m:')) return '兩件素材仍各自保持原狀，缺少能牽引它們的魔力。';
  if (a.startsWith('s:') && b.startsWith('s:')) return '兩道術式的收束方向互相干擾。可以留下一道，改試性質相近的介質。';
  if (a.startsWith('e:') && b.startsWith('e:')) return '魔力隨即逸散，缺少能固定形狀的介質。';
  const material = [a, b].find((key) => key.startsWith('m:'));
  if (material) return `素材在陣中仍傾向${MATERIALS[material.slice(2)][1]}，目前的魔力流向沒有承接這個特性。`;
  return '魔力進入已成形的術式後沿原路散開，需要能改變形狀或維持它的介質。';
}

export function reachableSpells(spells, elements, materials) {
  const cards = new Set([...elements.map((e) => 'e:' + e), ...materials.map((m) => 'm:' + m)]);
  const discovered = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of RECIPES9) {
      const output = 's:' + r.id;
      if (cards.has(output) || !Object.hasOwn(spells, r.id) || !cards.has(r.a) || !cards.has(r.b) || findRecipe(r.a, r.b) !== r) continue;
      cards.add(output);
      discovered.push(r);
      changed = true;
    }
  }
  return { discovered, missing: Object.keys(spells).filter((id) => !cards.has('s:' + id)) };
}

