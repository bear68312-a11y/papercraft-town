// 主線劇情引擎（劇情系統.txt 第三節）：資料驅動，事件定義放在 story-ch*.js，這裡只管進度、觸發與存檔。
// 存檔欄位 st.story：
//   { v, legacy, track, done: { 事件ID: 完成的遊戲日 }, flags: {}, granted: { 獎勵鍵: true }, chapters: { 章節: 完成日 } }
// legacy＝更新前就存在的存檔：已達成的教學依既有紀錄跳過（事件的 skipIf），不重置任何資料。
// 每個事件：
//   id, chapter, title, requires: [事件ID]（前置）, optional（選擇性教學，不擋主線）, npc（目標 NPC 名）, where（位置提示）,
//   objective(ctx)（目前目標文字）, trigger: { on: 'talk' | 'auto' | 'signal', npc?, when?(ctx) },
//   run(ctx) → 對話 pages（talk／auto 觸發時）, on: { 訊號: (ctx, data) => void }（signal：遊戲事件）,
//   skipIf(ctx)（既有存檔已達成就直接記為完成）, repeatable（允許重複觸發；預設否）, resume（中斷後怎麼繼續，給人看的說明）
// 獎勵一律經 ctx.grant(鍵, fn)：同一個鍵只會發一次（重新整理、重新登入、重複點 NPC 都不會重發）。
export const STORY_VERSION = 1;

export const freshStory = (legacy = false) => ({ v: STORY_VERSION, legacy, track: true, done: {}, flags: {}, granted: {}, chapters: {} });

const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
export function cleanStory(value, legacy = true) {
  if (!value || typeof value !== 'object') return freshStory(legacy);
  const s = freshStory(value.legacy === true);
  s.track = value.track !== false;
  for (const [k, v] of Object.entries(plain(value.done))) if (Number.isSafeInteger(v) && v >= 0) s.done[k] = v;
  for (const [k, v] of Object.entries(plain(value.flags))) if (['string', 'number', 'boolean'].includes(typeof v)) s.flags[k] = v;
  for (const [k, v] of Object.entries(plain(value.granted))) if (v === true) s.granted[k] = true;
  for (const [k, v] of Object.entries(plain(value.chapters))) if (Number.isSafeInteger(v) && v >= 0) s.chapters[k] = v;
  return s;
}

// 預留的擴充條件（第三節）：遊戲日期、時間、季節、天氣、好感度、冒險者等級、討伐紀錄、道具、魔法、已完成劇情、區域。
// 這一版只提供查詢介面；季節、天氣、節慶尚未實裝，查詢時回傳 null。
export function conditionsOf(api) {
  return {
    day: () => api.st.clock.day, minute: () => api.st.clock.min,
    season: () => null, weather: () => null,
    affinity: (npc) => api.affinity?.(npc) ?? null,
    rank: () => api.rank?.() ?? null,
    kills: (kind) => api.kills?.(kind) ?? 0,
    has: (id, n = 1) => api.count(id) >= n,
    learned: (id) => api.learned(id),
    storyDone: (id) => Object.hasOwn(api.st.story.done, id),
    area: (name) => api.areaUnlocked?.(name) ?? null,
  };
}

export function createStory({ api, chapters }) {
  const st = api.st;
  const events = chapters.flatMap((c) => c.events.map((e) => ({ ...e, chapter: e.chapter ?? c.id })));
  const byId = Object.fromEntries(events.map((e) => [e.id, e]));
  const S = () => st.story;
  // trigger 可以是一個或多個（例如：和 NPC 說話開始，之後某個地點自動接續）；run(ctx, trigger) 會收到這次符合的那一個
  const triggersOf = (e) => [].concat(e.trigger || []);
  const isDone = (id) => Object.hasOwn(S().done, id);
  const ready = (e) => !isDone(e.id) && (e.requires || []).every(isDone);
  let busy = false;                                  // 一段劇情對話正在播：auto 事件不重疊

  const ctx = {
    api, st, cond: conditionsOf(api),
    get story() { return S(); },
    done: isDone,
    flag: (k) => S().flags[k],
    set(k, v = true) { S().flags[k] = v; api.save(); },
    // 只發一次的獎勵：fn 回傳 false 表示這次沒發成（例如背包和暫存區都不行），下次還能再試
    grant(key, fn) {
      if (S().granted[key]) return false;
      if (fn() === false) return false;
      S().granted[key] = true; api.save(); return true;
    },
    complete(id) {
      if (!byId[id] || isDone(id)) return;
      S().done[id] = st.clock.day;
      const ch = byId[id].chapter, chapter = chapters.find((c) => c.id === ch);
      sweep();                                       // 先結算可跳過的事件，再存檔、刷新 HUD
      if (chapter && !Object.hasOwn(S().chapters, ch) && chapter.events.filter((e) => !e.optional).every((e) => isDone(e.id))) S().chapters[ch] = st.clock.day;
      api.save(); api.changed?.();
    },
    say: (pages) => { busy = true; api.say(pages, () => { busy = false; }); },
  };

  // 既有存檔：已經達成的事件直接記為完成（依序，前一個完成才檢查下一個）
  function sweep() {
    let moved = true;
    while (moved) {
      moved = false;
      for (const e of events) if (ready(e) && e.skipIf?.(ctx)) { S().done[e.id] = st.clock.day; moved = true; }
    }
  }
  sweep();

  const active = () => events.filter(ready);
  const main = () => active().find((e) => !e.optional) || null;

  return {
    ctx, byId, events,
    isDone, active, main,
    chapterDone: (ch) => Object.hasOwn(S().chapters, ch),
    // 任務介面用：目前章節、任務名稱、目標、目標 NPC、位置提示、完成狀態
    status(chapterId = chapters[0]?.id) {
      const chapter = chapters.find((c) => c.id === chapterId);
      if (!chapter) return null;
      const list = chapter.events.filter((e) => !e.optional);
      const now = active().find((e) => e.chapter === chapterId && !e.optional);
      const optional = active().filter((e) => e.chapter === chapterId && e.optional);
      return {
        chapter: chapter.title, number: chapter.number, done: Object.hasOwn(S().chapters, chapterId),
        steps: list.map((e) => ({ id: e.id, title: e.title, done: isDone(e.id), current: e.id === now?.id })),
        current: now ? { id: now.id, title: now.title, objective: now.objective?.(ctx) || '', npc: now.npc || '', where: typeof now.where === 'function' ? now.where(ctx) : now.where || '' } : null,
        optional: optional.map((e) => ({ id: e.id, title: e.title, objective: e.objective?.(ctx) || '', npc: e.npc || '', where: typeof e.where === 'function' ? e.where(ctx) : e.where || '' })),
      };
    },
    // 和 NPC 說話：有可觸發的劇情就回傳對話，否則 null（沿用原本的對話）
    talk(npc) {
      for (const e of active()) for (const tr of triggersOf(e)) {
        if (tr.on !== 'talk' || tr.npc !== npc) continue;
        if (tr.when && !tr.when(ctx)) continue;
        const pages = e.run(ctx, tr);
        if (pages && pages.length) return pages;
      }
      return null;
    },
    // 遊戲事件（施法、回報委託、研究、購買、休息……）
    signal(type, data) {
      for (const e of active()) e.on?.[type]?.(ctx, data);
    },
    // 每幀：auto 事件條件成立就播放
    tick() {
      if (busy || !api.idle()) return;
      for (const e of active()) for (const tr of triggersOf(e)) {
        if (tr.on !== 'auto') continue;
        if (tr.when && !tr.when(ctx)) continue;
        const pages = e.run(ctx, tr);
        if (pages && pages.length) { ctx.say(pages); return; }
      }
    },
    setTrack(on) { S().track = !!on; api.save(); api.changed?.(); },
  };
}
