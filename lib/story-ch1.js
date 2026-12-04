import { t as translate } from './i18n.js';

// 第一章「來自異鄉的旅人」（劇情系統.txt 第四～十四節）。事件格式見 lib/story.js。
// ctx.api 由 game-ui.js 提供（見 game-ui.js「主線劇情」一節的 storyApi）。
// 分工：MS01_01～MS01_04 Claude；MS01_05～MS01_10 GPT（Codex）。

// 對話頁：who 對應 game-ui.js 的對話名牌與立繪（shop_food＝瑪芮、shop_weapon＝德坎、shop_stone＝賽洛斐爾、shop_tailor＝妮珂）
const P = (who) => (text, extra = {}) => ({ who, text, ...extra });
export const M = P('shop_food'), R = P('rosanna'), E = P('erin'), DK = P('shop_weapon'), SE = P('shop_stone'), NI = P('shop_tailor'), ME = P('hero'), SYS = P('sys');

// 天生屬性 → 登記時直接習得的初始魔法（技能 ID 沿用現有魔法資料庫）
export const START_SPELLS = { 木: 'vine', 水: 'dewMend', 雷: 'lightning', 火: 'fireball', 風: 'herbPull', 土: 'earthSpike', 金: 'metalBlade' };
// 技能類型（登記卡片與教學分流用）：heal＝治療、gather＝採集，其餘都是攻擊
export const spellType = (spell) => (spell.kind === 'heal' ? 'heal' : spell.kind === 'gather' ? 'gather' : 'attack');
export const TYPE_LABEL = { attack: '攻擊', heal: '治療', gather: '採集' };

const startSpells = (ctx) => String(ctx.flag('startSpells') || '').split(',').filter((id) => ctx.api.spells[id]);
const practiced = (ctx, id) => ctx.flag('prac_' + id) === true;
const beat = (op,args={})=>({op,...args});
const face = (actor,target)=>beat('faceTo',{actor,target});
const emote = (actor,icon)=>beat('emote',{actor,icon});
const move = (actor,to)=>beat('moveTo',{actor,to});
const pointNear = (api,id,step=2)=>()=>{const p=api.point(id);return p?[p.x,p.z+step]:null;};
const foodApproach = (api)=>[
  beat('spawnActor',{actor:'food',at:'foodDoor'}),beat('cameraFocus',{target:'food'}),
  move('food',()=>{const p=api.stage('foodDoor');return [p[0],p[1]+1.4];}),
  face('food','hero'),emote('food','alert'),beat('wait',{time:.48}),
  move('food',pointNear(api,'hero',-2)),face('food','hero'),face('hero','food'),beat('cameraReset')
];
const guildEntrance=(api,actor)=>[
  beat('spawnActor',{actor,at:'guildEntry'}),beat('cameraFocus',{target:actor}),
  move(actor,pointNear(api,'hero',1.8)),face(actor,'hero'),face('hero',actor),emote(actor,'alert'),beat('wait',{time:.65})
];
const nameOf = (ctx) => ctx.st.guild.name || '你';

// ---- 事件一：陌生的世界（瑪芮） --------------------------------------------------------------------------------------
const MS01_01 = {
  id: 'MS01_01', title: '陌生的世界', npc: '瑪芮', where: '食品店門口',
  objective: () => '和食品店的瑪芮說話',
  requires: [], trigger: { on: 'auto', when: (ctx) => !ctx.api.inside() || ctx.api.inside() === 'shop-food' },
  skipIf: (ctx) => ctx.story.legacy || ctx.st.guild.reg,
  resume: '重新整理後回到食品店附近會再次觸發；已領過的食物與休息券不會重發。',
  run(ctx) {
    const { api } = ctx;
    // 中途中斷後在別處恢復：先回到食品店門口再播（瑪芮在食品店）
    if (!api.inside() && ctx.flag('ms01_met')) api.go('town-shop-food');
    const inShop = () => {
      const pages = [];
      if (api.inside() !== 'shop-food' && api.shopOpen('food')) pages.push(M('坐下歇一歇吧，我去倒杯溫牛奶。',{scene:[
        beat('spawnActor',{actor:'food',at:'foodDoor'}),beat('follow',{actor:'hero',target:'food'}),
        move('food','foodDoor'),beat('stopFollow',{actor:'hero'}),move('hero','foodDoor'),
        beat('fadeOut'),beat('removeActor',{actor:'food'}),beat('enterBuilding',{to:'shop-food'}),
        beat('fadeIn'),move('hero','foodInside'),face('hero','food'),face('food','hero'),
      ]}));
      return [...pages,
        M('來，這些食物送給你。出門在外，可不能餓著肚子。', { then: () => {
          const got = ctx.grant('ms01_food', () => { api.give('bread', 2); api.give('milk', 1); });
          return [...(got ? [SYS('獲得了 麵包×2、牛奶×1',{scene:[emote('hero','star'),beat('playSound')]} )] : []),
            M('如果你想在鎮上生活，可以去冒險者公會登記。'),
            M('那裡有不少委託，像是幫忙整理東西、討伐魔物之類的，多少能賺點生活費。'),
            M(api.guildOpen() ? '公會現在應該已經開門了。' : api.st.clock.min < api.guildHours[0] ? '不過現在還太早，公會九點才開始營業呢。' : '不過公會今天已經打烊了，明天早上九點才會再開門呢。'),
            SYS('（瑪芮從圍裙口袋裡掏出一張摺得整整齊齊的小卡片）'),
            M('這張休息券你拿去吧。', { then: () => {
              const got = ctx.grant('ms01_ticket', () => { api.give('innVoucher', 1); });
              return [...(got ? [SYS('獲得了 旅館休息券×1',{scene:[emote('hero','heart'),beat('playSound')]})] : [SYS('（瑪芮確認你已經收好那張休息券）')]),
                M('是綿羊亭的露珊娜給我的。我今天還有店要顧，暫時用不上。'),
                M('出了食品店，左手邊就是綿羊亭。把這張券交給她，就可以休息三個小時。'),
                M('等休息好了，公會差不多也開門了。', { then: () => {
                  ctx.complete('MS01_01');
                  api.hint(`按 ${api.key('bag')} 打開背包：雙擊食物就能吃，也可以拖到下方快捷欄。現在不餓的話，留著也沒關係。`);
                  return null;
                } })];
            } })];
        } })];
    };
    const rest = [M('這裡是風鈴鎮，離艾爾維亞城不算太遠。'),
      M('好了好了，先別站在外面。來我店裡坐一會兒吧。'),
      M('有什麼事情，填飽肚子再慢慢想。', { then: () => { return inShop(); } })];
    if (ctx.flag('ms01_met')) return [M('哎呀，你回來啦。來來來，先進來坐。', { then: () => { return inShop(); } })];
    return [
      ME('陌生的街道，陌生的風鈴聲……我怎麼也想不起自己是怎麼來到這裡的。',{scene:[
        beat('fadeOut',{time:.05}),beat('cameraFocus',{target:'hero'}),beat('fadeIn'),
        beat('faceTo',{actor:'hero',angle:-1.57}),beat('wait',{time:.28}),
        beat('faceTo',{actor:'hero',angle:1.57}),beat('wait',{time:.28}),beat('faceTo',{actor:'hero',angle:0})
      ]}),
      M('哎呀？這麼早就有外地的旅人？',{scene:()=>[...foodApproach(api),beat('setFlag',{id:'ms01_met',value:true})]}),
      M('怎麼一個人站在這裡？看你的樣子，好像也沒帶什麼行李……'),
      M('你是第一次來風鈴鎮嗎？', { choices: [
        ['這裡是什麼地方？', () => [M('呵呵，看你一臉迷糊的樣子，大概是走了很遠的路吧。'), ...rest]],
        ['我也不知道自己怎麼來到這裡的。', () => [SYS('（瑪芮愣了一下，上下打量你，眉頭擔心地皺了起來）'), M('不知道……？哎呀，這可真讓人擔心。'), ...rest]],
        ['請問附近有可以休息的地方嗎？', () => [M('休息的地方呀，有的有的。不過先別急。'), ...rest]],
      ] }),
    ];
  },
};

// ---- 事件二：小綿羊的招待（露珊娜） ----------------------------------------------------------------------------------
// 休息券的休息：露珊娜帶到 201 號房之後，在房間的床上使用（第一次的劇情選項和之後按床都走這裡）
export function ms02Rest(ctx) {
  const { api } = ctx;
  if (ctx.flag('ms02_rested') || api.count('innVoucher') < 1) return false;
  return api.sleep(180, '休息了 3 小時，精神都回來了！', () => {
    if (ctx.flag('ms02_rested')) return;
    if (api.take('innVoucher', 1)) ctx.set('ms02_rested');  // 休息完成才消耗一次
  }, () => api.hint('休息好了。走出房間，從走廊左邊的樓梯下樓回大廳吧。', 10)) !== false;
}
const MS01_02 = {
  id: 'MS01_02', title: '小綿羊的招待', npc: '露珊娜', where: (ctx) => ctx.flag('ms02_rested') ? '綿羊亭一樓大廳' : ctx.flag('ms02_room') ? '綿羊亭二樓 201 號房' : '綿羊亭（食品店出來的左手邊）',
  objective: (ctx) => ctx.flag('ms02_rested') ? '下樓回到綿羊亭大廳' : ctx.flag('ms02_room') ? '在 201 號房的床上休息（休息券）' : '前往綿羊亭，將旅館休息券交給露珊娜',
  requires: ['MS01_01'],
  trigger: [
    { on: 'talk', npc: 'rosanna', when: (ctx) => ctx.api.count('innVoucher') > 0 && ctx.api.inside() === 'inn' && !ctx.flag('ms02_rested') },
    { on: 'auto', when: (ctx) => ctx.flag('ms02_rested') && ctx.api.inside() === 'inn' },   // 休息完從二樓走下來
  ],
  skipIf: (ctx) => ctx.story.legacy || ctx.st.guild.reg,
  resume: '休息券在背包裡，隨時回綿羊亭找露珊娜都能使用；選「晚一點再來」不會消耗。帶過房間之後，直接上二樓 201 號房的床休息也可以。',
  run(ctx, tr) {
    const { api } = ctx;
    const afterRest = () => {
      const [open, close] = api.guildHours, m = api.st.clock.min;
      return [R('您、您休息好了嗎？'),
        R('冒險者公會就在鎮子的右上方……'),
        R('那棟紅色屋頂的房子就是了。'),
        api.guildOpen() ? R('現在應該已經開門了……可以直接過去。')
          : m < open ? R(`公會……要到 ${api.hhmm(open)} 才會開門……再、再等一下下就好……`)
            : R(`公會今天……已經打烊了（${api.hhmm(close)} 關門）……明天早上 ${api.hhmm(open)} 才會開……`),
        R('那個……祝您一路順風。')];
    };
    // 休息完、從二樓走下來：露珊娜走過來問休息好了沒，告訴你公會在哪
    if (tr?.on === 'auto') {
      const pages = afterRest();
      pages[0] = R('您、您休息好了嗎？', { scene: [face('rosanna', 'hero'), move('rosanna', pointNear(api, 'hero', -2.2)), face('rosanna', 'hero'), face('hero', 'rosanna'), emote('rosanna', 'note')] });
      const last = pages.length - 1;
      pages[last] = { ...pages[last], then: () => { ctx.complete('MS01_02'); return null; } };
      return pages;
    }
    // 露珊娜帶你上二樓，到最便宜的 201 號房（閣樓小單人房），放下你就下樓
    const lead = () => {
      ctx.set('ms02_room');
      return [
        R('那、那我帶您去房間……請跟我來。', { scene: [face('rosanna', 'hero'), emote('rosanna', 'note'),
          beat('follow', { actor: 'hero', target: 'rosanna' }), move('rosanna', 'innStairs'), beat('stopFollow', { actor: 'hero' }), move('hero', 'innStairs'),
          beat('fadeOut'), beat('enterBuilding', { to: 'inn2' }), beat('spawnActor', { actor: 'rosanna', at: 'inn2Stairs' }), beat('fadeIn'),
          beat('follow', { actor: 'hero', target: 'rosanna' }), move('rosanna', 'door201'), beat('stopFollow', { actor: 'hero' }),
          face('rosanna', 'hero'), face('hero', 'rosanna')] }),
        R('就、就是這間……201 號房，閣樓小單人房。'),
        R('是我們最便宜的房間……可是從圓窗看得到廣場喔。'),
        R('請、請進……', { scene: [beat('fadeOut'), beat('removeActor', { actor: 'rosanna' }), beat('enterBuilding', { to: 'room-small' }),
          beat('spawnActor', { actor: 'rosanna', at: 'room201In' }), beat('fadeIn'), face('rosanna', 'hero'), face('hero', 'rosanna')] }),
        R('床鋪是我早上剛整理好的……被子也曬過太陽了。'),
        R('那、那我先下樓了……休息好了，再下來就好……', { scene: [emote('rosanna', 'sweat'), move('rosanna', 'room201'), beat('removeActor', { actor: 'rosanna' })] }),
        SYS('（露珊娜輕輕帶上了門。小小的閣樓房間裡，只聽得見窗外隱約的風鈴聲。）', { choices: [
          ['直接上床休息', () => { ms02Rest(ctx); return null; }],
          ['先看看房間', () => [SYS('（床、圓窗、角落的木箱和油燈……想休息的時候，走到床邊按互動就好。）')]],
        ] }),
      ];
    };
    if (ctx.flag('ms02_room')) return [SYS('（露珊娜從櫃台後面探出頭，耳朵輕輕抖了一下）'),
      R('201 號房……還幫您留著喔。休息券要在房間的床上用……', { choices: [
        ['請再帶我去一次。', lead],
        ['我自己上去就好。', () => [R('好、好的……樓梯在那邊……')]],
      ] })];
    const ask = R('那個……需要現在休息嗎？', { scene:[face('rosanna','hero'),emote('rosanna','sweat')], choices: [
      ['好，麻煩妳了。', lead],
      ['我晚一點再來。', () => [R('好、好的……休息券……要收好喔……')]],
    ] });
    if (ctx.flag('ms02_met')) return [SYS('（露珊娜從櫃台後面探出頭，耳朵輕輕抖了一下）'), R('啊……是、是剛才拿著休息券的客人……'), ask];
    ctx.set('ms02_met');
    return [
      SYS('（櫃台後的綿羊耳少女注意到陌生的你，輕輕揉捏著裙襬）',{scene:[face('rosanna','hero'),emote('rosanna','question'),beat('wait',{time:.55})]}),
      R('歡、歡迎來到綿羊亭……'),
      R('請問……是要住宿嗎？'),
      SYS('（你拿出瑪芮給的旅館休息券）'),
      SYS('（露珊娜接過休息券，翻來覆去地仔細看了又看）',{scene:[emote('rosanna','alert'),beat('wait',{time:.4})]}),
      R('咦……？'),
      R('這張不是露珊娜給瑪芮阿姨的休息券嗎……？'),
      SYS('（她低著頭小聲嘀咕）',{scene:[emote('rosanna','quiet')]}),
      R('明明是給她休息用的……怎麼又送給別人了……'),
      R('每天都那麼早起來做麵包，也不知道多休息一下……'),
      SYS('（她突然注意到你還站在面前，慌張地抖了一下羊耳）'),
      R('啊！對、對不起……不是在說客人……'),
      R('有這張休息券的話，可以免費休息三個小時。'),
      ask,
    ];
  },
};

// ---- 事件三：新的身分（艾琳） ----------------------------------------------------------------------------------------
const MS01_03 = {
  id: 'MS01_03', title: '新的身分', npc: '艾琳', where: '冒險者公會（鎮子右上方的紅色屋頂）',
  objective: (ctx) => (ctx.done('MS01_02') ? '前往冒險者公會，尋找艾琳' : '前往冒險者公會，尋找艾琳（公會 9:00 開門；也可以先用休息券休息）'),
  requires: ['MS01_01'], trigger: { on: 'talk', npc: 'erin', when: (ctx) => ctx.api.inside() === 'guild' },
  skipIf: (ctx) => ctx.st.guild.reg,
  resume: '登記表在確認前不會保存；關掉登記表後再和艾琳說話即可重新填寫。',
  run(ctx) {
    const { api } = ctx;
    const register = () => {
      api.openRegister((name, talents) => {
        if (ctx.done('MS01_03')) return;
        const spells = talents.map((e) => START_SPELLS[e]);
        api.register(name, talents, spells);
        ctx.set('startSpells', spells.join(','));
        if (!ctx.done('MS01_02')) { ctx.set('ms02_skipped'); ctx.story.done.MS01_02 = api.st.clock.day; }   // 沒去旅館也能登記：休息券留著，之後仍可使用
        ctx.complete('MS01_03');
        const [a, b] = spells.map((id) => api.spells[id].name);
        ctx.say([SYS('（艾琳在卡片上蓋了一個大大的印章。咚！）',{scene:[emote('erin','star'),beat('playSound')]}),
          SYS('獲得了【冒險者卡片】　等級 F'),
          SYS(`習得了初始魔法「${a}」與「${b}」`),
          E('好的，資料都登記完成了。'),
          E('從現在開始，你就是風鈴鎮的一名 F 級冒險者了。'),
          E(`歡迎加入冒險者公會，${name}。`),
          E('接下來，讓我看看你對魔法的掌握程度吧。'),
          ...lessonIntro(ctx)]);
      });
      return null;
    };
    if (ctx.flag('ms03_intro')) return [E('登記資料我還幫你留著喔。要現在填寫嗎？', { choices: [['好，現在填寫。', register], ['等一下再說。', () => [E('好～準備好了再來找我吧。')]]] })];
    const explain = [E('原來如此，那我就簡單介紹一下吧。'),
      E('這個世界存在著七種不同屬性的魔力，分別是木、水、雷、火、風、土與金。'),
      E('除了魔物之外，人類、精靈以及半獸人，也都能透過不同方式運用魔力。'),
      E('冒險者公會負責管理各種委託。從日常工作、採集素材，到危險的魔物討伐，都可以在這裡找到。'),
      E('只要完成委託，就能獲得相應的報酬。'),
      E('當然，新人得從比較簡單的工作開始。可不能一開始就跑去挑戰危險的魔物喔。'),
      SYS('（艾琳取出一份冒險者登記資料）'),
      E('那麼，讓我們先完成登記吧。', { then: () => { ctx.set('ms03_intro'); return register(); } })];
    return [
      E('歡迎來到風鈴鎮冒險者公會！',{scene:[face('erin','hero'),emote('erin','alert'),beat('cameraFocus',{target:'erin'}),beat('wait',{time:.65})]}),
      E('咦？是沒見過的面孔呢。'),
      E('請問是來登記成為冒險者的嗎？', { choices: [
        ['是的，我想成為冒險者。', () => [E('太好了！在填資料之前……'), ...explain]],
        ['可以先告訴我冒險者是做什麼的嗎？', () => [E('當然可以～'), ...explain]],
        ['我對這個世界還不太了解。', () => [SYS('（艾琳用筆輕敲自己的下巴，想了一下）'), ...explain]],
      ] }),
    ];
  },
};

// ---- 事件四：魔法的第一課（艾琳） ------------------------------------------------------------------------------------
// 依兩種初始魔法動態產生目標：攻擊型打訓練木樁、清露成功施放（生命全滿時「嘗試施放」即算，不扣血）、微風採集撿起教學物品
function lessonIntro(ctx) {
  const { api } = ctx, spells = startSpells(ctx);
  const kinds = new Set(spells.map((id) => spellType(api.spells[id])));
  const lines = [E('天生擅長的屬性，會讓你在學習及使用對應魔法時更加順利。'),
    E('不過，這並不代表你只能使用這兩種屬性的魔法。'),
    E('其他魔法也可以透過日後的研究逐漸習得。'),
    E('來，先試著使用你剛剛習得的魔法吧。'),
    E('大廳左前方那根就是訓練木樁～在這裡練習就好，不用跑到外面去。', { scene: [beat('cameraFocus', { target: 'dummy' }), beat('wait', { time: .9 }), beat('cameraReset')] })];
  lines.push(SYS(`兩種魔法已放進下方的快捷欄。按對應的數字鍵（或長按 Tab 打開魔法羅盤）選擇魔法，把游標對準目標，長按左鍵詠唱，進度條滿了放開就會施放。施法會消耗魔力，施放後要等冷卻。`));
  if (kinds.has('attack')) lines.push(E('攻擊魔法就對著木樁施放，打中就算成功。'));
  if (kinds.has('heal')) lines.push(E('清露是治療魔法，受傷時對自己使用。現在沒受傷的話，試著詠唱施放一次就好，不用特地讓自己受傷喔。'));
  if (kinds.has('gather')) lines.push(E('微風採集可以把地上的東西捲到你身邊。木樁右邊的地上有一個粉紅色的小紙風車——上面標著「練習用紙風車」那個。'),
    E('選好微風採集，把游標對準紙風車，詠唱完放開，它就會被風捲進你的背包。用手撿的不算喔！'));
  lines.push(E('準備好了就試試看吧！'));
  return lines;
}
const MS01_04 = {
  id: 'MS01_04', title: '魔法的第一課', npc: '艾琳', where: '冒險者公會大廳的訓練木樁',
  objective(ctx) {
    const { api } = ctx;
    const parts = startSpells(ctx).map((id) => {
      const s = api.spells[id], t = spellType(s), ok = practiced(ctx, id) ? '✔' : '・';
      const action = t === 'attack' ? `用「${s.name}」命中訓練木樁` : t === 'heal' ? `施放一次「${s.name}」` : `用「${s.name}」收起練習用紙風車`;
      return `${ok}${translate(action)}`;
    });
    return parts.join('　') || '跟隨艾琳完成初次魔法教學';
  },
  requires: ['MS01_03'],
  skipIf: (ctx) => ctx.st.guild.reg && !startSpells(ctx).length,   // 既有存檔：已登記且不是由主線登記的，跳過教學
  resume: '教學進度逐項保存；離開、重新整理後回到公會大廳繼續即可。',
  wantsDummy: true,
  // 登記後中途離開、重新整理：回公會找艾琳可以再聽一次說明
  trigger: { on: 'talk', npc: 'erin', when: (ctx) => ctx.api.inside() === 'guild' },
  run: (ctx) => [E('還記得剛才的練習嗎？我再說一次喔。'), ...lessonIntro(ctx).slice(3)],
  on: {
    spell(ctx, d) {
      const { api } = ctx, ids = startSpells(ctx);
      if (!ids.includes(d.id) || practiced(ctx, d.id)) return;
      const t = spellType(api.spells[d.id]);
      let ok = false;
      if (t === 'attack') { const p = api.dummyAt(); ok = !!p && d.map === (p.room || 'outdoor') && Math.hypot(d.to.x - p.x, d.to.z - p.z) <= (api.spells[d.id].radius || 1.5) + 0.8; }
      else if (t === 'heal') ok = d.landed > 0 || d.tried === true;
      else if (t === 'gather') ok = d.landed > 0 && d.practice === true;
      if (!ok) return;
      ctx.set('prac_' + d.id);
      api.toast(`教學：「${api.spells[d.id].name}」練習完成！`);
      if (ids.every((id) => practiced(ctx, id))) {
        ctx.complete('MS01_04');
        ctx.say([E('嗯，不錯！已經掌握基本的使用方式了。'),
          E('實際遇到魔物時，可別只顧著施法，也要記得留意周圍的情況。'),
          E('魔力用完了，就暫時無法繼續施法。必要的時候，撤退也是很重要的判斷。')]);
      }
    },
  },
};

// ---- 事件五～十：GPT（Codex）負責 --------------------------------------------------------------------------------------
const guildScene = (ctx) => ctx.api.inside() === 'guild' && ctx.api.guildOpen();
const guildAuto = (when = () => true) => ({ on: 'auto', when: (ctx) => guildScene(ctx) && when(ctx) });
const finish = (ctx, id, after) => ({ then: () => {
  if (guildScene(ctx)) { ctx.complete(id); after?.(); }
  return null;
} });

const MS01_05 = { id: 'MS01_05', title: '冒險者的第一份工作', npc: '艾琳', where: '冒險者公會', requires: ['MS01_04'],
  objective: () => '回公會聽艾琳介紹委託公告欄（9:00～22:00）', trigger: guildAuto(),
  run: (ctx) => [
    SYS('（艾琳指向公會右手邊的公告欄。）',{scene:[beat('cameraMove',{target:'board'}),beat('wait',{time:.8})]}),
    E('那邊就是委託公告欄。'),
    E(ctx.api.rank() === 'F' ? '你現在是 F 級冒險者，可以接取一些比較簡單的委託。' : 'F 級冒險者可以接取一些比較簡單的委託。'),
    E('例如公會掃地、整理帳目，以及史萊姆討伐。'),
    E('等冒險者等級提升之後，就能接觸更多不同類型的工作。'),
    ...(ctx.st.gear.weapon ? [] : [E('對了，你現在還沒有裝備武器吧？')]),
    E('雖然赤手空拳也能使用魔法，但沒有武器的話，就無法進行普通攻擊。'),
    E('鎮子右下方的房子是德坎經營的武器店。'),
    E('你可以去挑選一把適合自己的武器。'),
    E('不一定要買最貴的，適合自己的才是最重要的。', finish(ctx, 'MS01_05')),
  ] };

const weaponHint = (ctx) => ctx.api.hint(`按 ${ctx.api.key('gear')} 開啟裝備欄，雙擊武器或拖到武器格即可裝備。`);
const MS01_06_OPTIONAL = { id: 'MS01_06_OPTIONAL', optional: true, title: '趁手的武器', npc: '德坎', where: '武器店（鎮子右下方）', requires: ['MS01_03'],
  objective: () => '到武器店看看武器',
  trigger: { on: 'talk', npc: 'weapon', when: (ctx) => !ctx.flag('ms06_intro') && ctx.api.inside() === 'shop-weapon' && ctx.api.shopOpen('weapon') },
  run: (ctx) => [
    DK('喔？新面孔啊！'),
    DK(ctx.st.gear.weapon ? '剛從公會登記完吧？' : '剛從公會登記完吧？連把像樣的武器都還沒有。'),
    DK('來，自己看看。有劍、有弓，也有法杖。'),
    DK('別光挑好看的，武器可是用來保命的東西。'),
    ...(ctx.st.money < ctx.api.items.woodSword.price ? [DK('錢不夠就先去接點委託，武器又不會長腿跑掉。')] : []),
    SYS('（德坎把武器擺到櫃台上。）', { then: () => { ctx.set('ms06_intro'); ctx.api.weaponShop(); return null; } }),
  ],
  on: {
    buy(ctx, id) {
      ctx.complete('MS01_06_OPTIONAL');
      if (id !== 'woodSword') { weaponHint(ctx); return; }
      ctx.say([DK('木劍啊？雖然不是什麼好貨，不過對付史萊姆倒也夠用了。'),
        DK('可別拿著它去跟迷夢熊硬碰硬啊！', { then: () => { weaponHint(ctx); return null; } })]);
    },
  } };

const MS01_07 = { id: 'MS01_07', title: '第一次討伐', npc: '艾琳', requires: ['MS01_05'],
  where(ctx) {
    const q = ctx.api.slimeQuest();
    if (ctx.cond.kills('slime') || (q && q.n >= q.def.goal.n)) return '冒險者公會櫃台';
    return q ? '鎮外草原' : '冒險者公會公告欄';
  },
  objective(ctx) {
    if (ctx.cond.kills('slime')) return '回公會聽艾琳確認第一次討伐成果';
    const q = ctx.api.slimeQuest();
    if (q) return q.n >= q.def.goal.n ? '回公會櫃台向艾琳回報史萊姆討伐' : `擊倒史萊姆 ${q.n || 0}／${q.def.goal.n}`;
    return '從公會公告欄接取史萊姆討伐';
  },
  trigger: guildAuto((ctx) => ctx.cond.kills('slime') > 0),
  skipIf: (ctx) => ctx.story.legacy && ctx.cond.kills('slime') > 0,
  run: (ctx) => [
    E(`歡迎回來，${nameOf(ctx)}。`),
    E('讓我看看……史萊姆討伐委託已經完成了呢。'),
    E('恭喜你，這是你的第一份正式討伐成果。'),
    E(ctx.flag('ms07_report') ? '這是本次委託的報酬，請收好。' : '你的討伐成果與報酬都已經登記在委託紀錄上了。', finish(ctx, 'MS01_07')),
  ],
  on: { report(ctx, tpl) { if (tpl === 'slime') ctx.set('ms07_report'); } },
};

const researchGoal = (ctx) => !ctx.api.learned('herbPull') ? '風元素＋月露薄荷＝微風採集' : '微風採集＋風靈羽＝兜風採集';
const MS01_08 = { id: 'MS01_08', title: '魔法的可能性', npc: '賽洛斐爾', where: '冒險者公會', requires: ['MS01_07'],
  objective: (ctx) => !ctx.flag('ms08_teaching') ? '在公會聽賽洛斐爾說明魔法研究'
    : ctx.api.learned('basketWind') ? '回公會與賽洛斐爾確認研究成果'
      : `按 ${ctx.api.key('research')} 開啟魔法研究：${researchGoal(ctx)}`,
  trigger: guildAuto((ctx) => !ctx.flag('ms08_teaching') || ctx.api.learned('basketWind')),
  run(ctx) {
    const learned = ctx.api.learned('basketWind');
    if (ctx.flag('ms08_teaching')) return [
      SE('很好。你已經成功讓原本的術式產生新的變化。'),
      SE('兜風採集能夠運用氣流，將更大範圍內的採集物與掉落物集中起來。'),
      SE('並不是所有魔法都必須用於戰鬥。'),
      SE('日常生活、採集、探索，同樣有許多值得研究的魔法。'),
      SE('記住，元素與素材的性質都有其規律。不要只是漫無目的地嘗試，多觀察研究失敗時留下的線索。'),
      SE('若對魔法或魔石有興趣，日後可以來我的店裡看看。', finish(ctx, 'MS01_08')),
    ];
    const begin = { then: () => {
      if (!guildScene(ctx)) return null;
      if (!learned) ctx.api.grantResearchMaterials(ctx);
      ctx.set('ms08_teaching');
      ctx.api.changed();
      if (!learned) ctx.api.hint(`按 ${ctx.api.key('research')} 開啟魔法研究：${researchGoal(ctx)}。教學工費已補助。`, 14);
      return null;
    } };
    return [
      SE('第一次討伐就順利完成了嗎？',{scene:()=>guildEntrance(ctx.api,'stone')}),
      E('是啊，這位是剛登記的新人。'),
      E('這位是賽洛斐爾，鎮上魔石店的老闆。他對魔法研究可是相當有心得。'),
      SE('過獎了。我只是對魔力的性質與組合方式稍微有些研究。'),
      SE(`${nameOf(ctx)}，你剛才討伐魔物時，應該取得了一些素材吧？`),
      SE('魔物身上的素材，除了能夠販賣或製作裝備，也可以用於魔法研究。'),
      SE('魔法並不只有天生就能掌握的那幾種。'),
      SE('只要理解元素、素材與既有術式之間的關係，就能研究出新的魔法。'),
      learned ? SE('你已經掌握兜風採集了。還記得嗎？選好術式，把氣流引向地上的掉落物。', begin)
        : SE(`不如親自試一次吧。所需素材和工費由我提供。先試試「${researchGoal(ctx)}」。`, begin),
    ];
  },
};

const MS01_09 = { id: 'MS01_09', title: '旅途中的守護', npc: '妮珂', where: '冒險者公會', requires: ['MS01_08'],
  objective: () => '在公會收下妮珂的見面禮', trigger: guildAuto(),
  run(ctx) {
    const greeting = [
      NI('哎呀！你們終於研究完啦？',{scene:()=>guildEntrance(ctx.api,'tailor')}),
      NI('賽洛斐爾一談起魔法，就不知道要講到什麼時候呢。'),
      SE('必要的說明而已。'),
      NI('你好呀！我是妮珂，鎮上的裁縫店是我經營的。'),
      NI('聽說你剛成為冒險者，還完成了第一次討伐？'),
    ];
    if (ctx.api.hasStoryCloak() || ctx.story.granted.ms09_cloak) {
      return [...greeting, NI('你已經有披風啦，出門時記得帶上喔！'), ...cloakAdvice(ctx)];
    }
    return [...greeting,
      NI('不過……讓我看看，你身上的防具好像還不太夠呢。'),
      NI('等一下，我正好有件適合新人的披風。'),
      NI('來，送給你！就當作我們的見面禮吧。', { then: () => {
        if (!guildScene(ctx)) return null;
        const advice = cloakAdvice(ctx);
        return ctx.api.grantStoryCloak(ctx) ? [SYS('獲得了 防身披風×1',{scene:[emote('hero','star'),beat('playSound')]}), ...advice] : advice;
      } }),
    ];
  },
};
function cloakAdvice(ctx) {
  return [
    NI('冒險的時候，光有武器可不行，保護自己也很重要喔。'),
    NI('我的店裡有販賣各種裝備，不過真正優質的裝備，通常需要自己蒐集素材，再親手裁剪和縫製。'),
    NI('有些魔物的毛皮和其他素材，可是非常好的製作材料呢！'),
    NI('以後有空就來裁縫店找我吧。'),
    NI('啊，對了！裁剪布料的時候一定要小心……剪歪了，我可是會很心痛的！', finish(ctx, 'MS01_09',
      () => ctx.api.hint(`按 ${ctx.api.key('gear')} 開啟裝備欄，點選披風查看屬性，雙擊或拖到外套格即可裝備。`))),
  ];
}
const MS01_10 = { id: 'MS01_10', title: '來自異鄉的旅人', npc: '艾琳', where: '冒險者公會', requires: ['MS01_09'],
  objective: () => '在公會聽艾琳道別', trigger: guildAuto(),
  run: (ctx) => [
    E('看來你已經慢慢適應風鈴鎮的生活了呢。'),
    E('接下來，你可以自由選擇想做的事情。'),
    E('接取委託、研究魔法、蒐集素材，或者只是四處走走，都沒有關係。'),
    E('如果有不懂的地方，隨時可以回公會找我。'),
    E('不過，可別忘記公會的營業時間喔。'),
    NI('也要記得來我的裁縫店看看！'),
    SE('若有新的研究發現，我也很樂意聽聽。'),
    SYS('（艾琳微笑。）'),
    E(`那麼，祝你有一段愉快的冒險旅程，${nameOf(ctx)}。`, finish(ctx, 'MS01_10', ctx.api.chapterBanner)),
  ] };

export const CHAPTER1 = {
  id: 1, number: '第一章', title: '來自異鄉的旅人',
  events: [MS01_01, MS01_02, MS01_03, MS01_04, MS01_05, MS01_06_OPTIONAL, MS01_07, MS01_08, MS01_09, MS01_10],
};
