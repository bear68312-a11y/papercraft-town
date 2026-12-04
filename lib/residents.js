export const RESIDENTS = {
  erin: { race:'人類', job:'公會櫃台', gifts:{ mintTea:'love', bread:'like', stinkBall:'hate' }, line:'我會好好收著。今天也請平安回來！' },
  rosanna: { race:'綿羊半獸人', job:'旅館櫃台', gifts:{ moonHerb:'love', apple:'like', dewPudding:'like', mintTea:'dislike', stinkBall:'hate' }, line:'給、給我的嗎？……謝謝你。' },
  weapon: { race:'人類', job:'武器工匠', gifts:{ metalGel:'love', babyShell:'like', skewer:'like', stinkBall:'hate' }, line:'哈！這份心意我就收下啦。' },
  food: { race:'人類', job:'食品店主', gifts:{ apple:'love', milk:'like', bread:'like', stinkBall:'hate' }, line:'哎呀，還特地拿來給我？真貼心。' },
  stone: { race:'精靈', job:'魔石工匠', gifts:{ windCrystal:'love', thunderCore:'love', flowerDew:'like', richSoil:'dislike', stinkBall:'hate' }, types:{stone:'like'}, line:'很有意思。我會仔細看看。' },
  tailor: { race:'兔半獸人', job:'裁縫師', gifts:{ windFeather:'love', slimeGel:'like', flowerDew:'like', stinkBall:'hate' }, line:'我已經想到能怎麼搭配了，謝謝！' },
};
export const GIFT = {
  love:['最愛',30,'heart'], like:['喜歡',15,'note'], neutral:['普通',5,'star'],
  dislike:['不喜歡',-5,'sweat'], hate:['討厭',-10,'angry'],
};
export const relationStage = (value) => value >= 1000 ? '摯友' : value >= 900 ? '非常信任' :
  value >= 700 ? '親近的朋友' : value >= 500 ? '好朋友' : value >= 300 ? '普通朋友' : value >= 100 ? '熟面孔' : '陌生人';
export function cleanResidents(saved, legacy) {
  return Object.fromEntries(Object.keys(RESIDENTS).map((id) => {
    const raw = saved?.[id], number = (value) => Number.isFinite(value) ? Math.max(0,Math.floor(value)) : 0;
    const previous = id === 'erin' ? legacy?.erinAffinity : id === 'rosanna' ? legacy?.rosanna?.trust : legacy?.npc?.[id]?.affinity;
    const chat = id === 'erin' ? legacy?.erinTalkDay : id === 'rosanna' ? Math.max(legacy?.rosanna?.talkDay || 0,legacy?.rosanna?.chatDay || 0) : legacy?.npc?.[id]?.chatDay;
    // Preserve the old visible heart count (the previous UI used two points per heart).
    return [id,{points:Math.min(1000,number(raw?.points ?? (number(previous)*50))),
      chatDay:number(raw?.chatDay ?? chat), giftDay:number(raw?.giftDay), lastGift:Number.isFinite(raw?.lastGift) ? raw.lastGift : 0, workDay:number(raw?.workDay), jobDay:number(raw?.jobDay), jobDone:number(raw?.jobDone),
      work:Math.min(30,number(raw?.work)), known:Object.fromEntries(Object.entries(raw?.known || {}).filter(([,v])=>Object.hasOwn(GIFT,v)))}];
  }));
}
export function preference(id, item, type) {
  const resident=RESIDENTS[id];
  return resident.gifts[item] ?? resident.types?.[type] ?? 'neutral';
}
export const SIDE_QUESTS = {
  drawer:{title:'抽屜裡的秘密',type:'居民',npc:'rosanna',min:200,main:'MS01_03',place:'inn',trigger:'enter',award:35},
  // 賽洛斐爾好感 2 心（200 點）後進魔石店：分享從艾爾維亞城進貨的次元道具箱，之後才上架
  imports:{title:'艾爾維亞城的進貨',type:'居民',npc:'stone',min:200,main:'MS01_08',place:'shop-stone',trigger:'enter',award:15},
  rescue:{title:'貪吃的小綿羊',type:'居民',npc:'rosanna',min:600,main:'MS01_07',prior:'drawer',place:'forest',trigger:'area',award:80,reward:'restTicket'},
};
