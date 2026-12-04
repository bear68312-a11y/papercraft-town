import { getLanguage, t } from './i18n.js';

const BREAD_LIMIT = 15;                                        // 送麵包限時（遊戲分鐘，只計食品店營業時間）
const words = (row) => row.split('|')[{ en: 1, ja: 2 }[getLanguage()] ?? 0];
const data = {
  dough: ['揉麵與塑形|Knead and shape|パン生地作り', '照箭頭揉八次，再沿虛線塑形。|Knead eight times in the shown directions, then trace the outline.|矢印の方向に八回こねて、点線に沿って形を作ってね。'],
  market: ['早市點單|Morning orders|朝市の注文', '六位客人的餐點靠你了。看清楚再送，不用找零！|Six customers are counting on you. Check each tray before serving!|六人分の注文を頼むね。よく確認してから出してね。'],
  bread: ['送麵包到鎮上|Deliver bread|町にパンを届ける', '帶上這籃麵包，十五分鐘內送到單上三處，趁熱才好吃！路上小心！|Take this basket to the three counters on the list within fifteen minutes, while it’s still warm. Be careful!|このパンを十五分以内に伝票の三軒へ届けてね。温かいうちにね。気をつけて！'],
  bellows: ['拉風箱顧爐火|Work the bellows|ふいごで火加減', '按住升溫，鬆手降溫。讓鐵塊在指定色帶各停五秒！|Hold to heat and release to cool. Keep the iron in each target band for five seconds!|押すと加熱、離すと冷却。指定の色域をそれぞれ五秒保て！'],
  hammer: ['敲鐵節奏|Hammer rhythm|槌打ちの拍子', '我先敲，下一拍輪你。輕敲短按，重敲長按！|I strike first. You take the next beat. Tap for light, hold for heavy!|俺が先に打つ。次の拍はお前だ。軽くなら短押し、重くなら長押しだ！'],
  inspect: ['退貨兵器檢查|Inspect returned weapons|返品された武器の検品', '用放大鏡掃過六把兵器，標出瑕疵再決定修理或回爐。兩處瑕疵就回爐！|Scan all six blades, mark flaws, then repair or recast. Two flaws mean recast!|六本をルーペで調べ、傷を記録して修理か鋳直しか決めろ。傷が二つなら鋳直しだ！'],
  sort: ['原石分揀|Sort rough stones|原石の選別', '旋轉原石找出屬性光，再放入對應托盤。無光者另置。|Rotate each stone, observe its glow, then sort it. Set dull stones aside.|原石を回し、光の属性を確かめて仕分けてください。光らない石は別に。'],
  optics: ['光路校準|Align the light|光路の調整', '旋轉稜鏡，引光照亮符文。今天有三道題。|Rotate prisms to guide the beam to the rune. There are three layouts today.|プリズムを回し、光をルーンへ導いてください。本日は三問です。'],
  display: ['展示櫃整理|Clean and arrange the display|展示棚の手入れ', '先把玻璃擦乾淨，再按透光度從淺到深排列。|Wipe the glass clean, then arrange the stones from clearest to darkest.|ガラスを拭き、透明度の高い順に魔石を並べてください。'],
};

const reactions = {
  food: ['這手感，可以來當我的學徒啦！|You could be my apprentice with work like that!|その腕なら、うちの弟子になれるよ！', '幫大忙了。忙完可別忘了吃飯！|You were a big help. Remember to eat after work!|助かったよ。ご飯も忘れないでね！', '別急，歇口氣再來一次。|Take a breath and try again, dear.|慌てないで。ひと息ついて、もう一度ね。'],
  weapon: ['漂亮！這才叫有手藝！|Beautiful! Now that’s craftsmanship!|見事だ！ それでこそ職人だ！', '成啦。再多做幾回，手就更穩了。|That’ll do. Practice and your hands will steady.|上出来だ。数をこなせば手も安定する。', '喂，你這是在打蚊子嗎！再試一次。|Hey, are you swatting flies? Try again!|おい、蚊でも叩いてるのか！ もう一回だ。'],
  stone: ['……很好。你的操作十分精確。|Very good. Your work was precise.|……結構です。実に正確な作業でした。', '結果合格。下一次可以再精確些。|Acceptable. We can aim for greater precision next time.|合格です。次はもう少し精度を上げましょう。', '誤差超出容許範圍。請重做。|The error exceeds tolerance. Please try again.|誤差が許容範囲を超えています。やり直してください。'],
};
const feedback = {
  market: ['六位客人都拿對了餐點！忙完記得喝口水。|All six got the right order! Have some water when you’re done.|六人とも注文どおり！ 終わったらお水も飲んでね。', '大夥兒都吃到了。下回端出去前再看一眼喔。|Everyone’s fed. Give each tray one more look before serving next time.|みんな食べられたね。次は出す前にもう一度確認しようね。'],
  bread: ['全送到了？辛苦啦，籃子放這裡就好！|All delivered? Good work! Set the basket right here.|全部届いたの？ お疲れさま。籠はここでいいよ！', '', '麵包放久了就涼啦。來，我換一籃給你再試。|The bread’s gone cold. Here, I’ll get you a fresh basket to try again.|パンが冷めちゃったね。焼きたてに替えるから、もう一度頼める？'],
  bellows: ['火候抓得準，這塊鐵正好能打！|You held the heat just right. This iron’s ready to work!|火加減ばっちりだ。この鉄ならすぐに打てる！', '能用了。下回別等鐵太亮才鬆手。|It’ll work. Next time let up before the metal gets too bright.|使えるぞ。次は鉄が明るくなりすぎる前に手を離せ。'],
  inspect: ['每一處都看到了。嘿，你眼力不錯！|You spotted every flaw. You’ve got a good eye!|傷を全部見つけたな。いい目をしてるじゃないか！', '分得還行。下次把鉚釘也掀起來看清楚。|The sorting will do. Give the rivets a closer look next time.|仕分けはまずまずだ。次は留め金もよく見ておけ。', '這樣的刀拿出去可不行。用放大鏡再看一次。|We can’t send blades out like that. Take another look through the lens.|このまま店に出すわけにはいかん。ルーペでもう一度調べろ。'],
  sort: ['每一顆都放對了。你的觀察很仔細。|Every stone is in its proper tray. You observed carefully.|すべて正しい皿に入りました。よく観察できています。'],
  optics: ['……很好。這條光路沒有浪費。|Very good. The light takes exactly the intended path.|……結構です。無駄のない光路です。', '符文已點亮。下回可以少轉幾次稜鏡。|The runes are lit. Next time, try fewer rotations.|ルーンは灯りました。次は回転数を減らしてみてください。'],
  display: ['連角落都很乾淨，位置也精確。|Even the corners are clean, and each stone is precisely placed.|隅まできれいです。配置も正確ですね。', '櫃子整理好了。下次請先確認透光度。|The display is ready. Next time, check the translucency first.|展示は整いました。次は先に透け具合を確かめてください。'],
};
const groups = { food: ['dough', 'market', 'bread'], weapon: ['bellows', 'hammer', 'inspect'], stone: ['sort', 'optics', 'display'] };
const destinations = { erin: '冒險者公會', rosanna: '綿羊亭', weapon: '武器店', stone: '魔石店', tailor: '裁縫店' };
const delivered = {
  erin: '剛好餓了，謝謝！|I was just getting hungry. Thanks!|ちょうどお腹が空いていたの。ありがとう！',
  rosanna: '謝、謝謝……還是溫的呢。|Th-thanks… It’s still warm.|あ、ありがとう……まだ温かいね。',
  weapon: '瑪芮的麵包配烤肉最對味！|Mari’s bread is perfect with roast meat!|マリーのパンは焼き肉にぴったりだ！',
  stone: '完整送達。請代我致謝。|Delivered intact. Please give her my thanks.|無事届きました。お礼を伝えてください。',
  tailor: '好香！我去找個漂亮的盤子。|It smells wonderful! I’ll find a pretty plate.|いい香り！ かわいいお皿を出すね。',
};
const letters = ['↑', '→', '↓', '←'];
const foods = ['🥖', '🥛', '🍎'];
const elements = ['木', '水', '雷', '火', '風', '土', '金'];
const colours = ['#3aab59', '#2686ed', '#9b54cf', '#de4634', '#26babb', '#936333', '#daa818', '#6c625c'];
const outlines = [
  [[24,50],[32,26],[56,16],[80,26],[88,50],[78,73],[56,81],[32,72],[24,50]],
  [[18,68],[28,44],[43,57],[50,32],[65,46],[74,21],[92,30],[83,55],[66,62],[55,76],[32,81],[18,68]],
  [[13,65],[22,39],[39,25],[61,21],[84,31],[98,55],[82,50],[61,46],[42,49],[23,61],[13,65]],
];
const paths = [
  [[2,0],[2,3],[4,3],[4,5]],
  [[1,0],[1,2],[3,2],[3,4],[5,4],[5,5]],
  [[3,0],[3,1],[0,1],[0,4],[4,4],[4,5]],
];
const order = (day, n) => (day * 13 + n * 7) % 11;
const start = (day, tier) => ({ step: 0, errors: 0, day, tier, stage: 'active' });

export function createShopJobs({ state, here, open, shopHours, now, save, reward, tier = () => 0 }) {
  const jobs = state.shopJobs ??= {};
  const title = (id) => words(data[id][0]);
  const speech = (id) => words(data[id][1]);
  const result = (shop, id, job) => {
    const grade = job.stage === 'failed' ? 2 : job.errors === 0 ? 0 : 1;
    return words(feedback[id]?.[grade] || reactions[shop][grade]);
  };
  const hours = (shop, id) => open(shop) && (id !== 'market' || (state.clock.min >= 360 && state.clock.min < 480));
  const canPlay = (shop, id) => Boolean(groups[shop]?.includes(id) && here() === shop && hours(shop, id));
  const offers = (shop) => (groups[shop] ?? []).filter((_, i) => i !== state.clock.day % 3);
  const targets = (job) => Object.keys(destinations).filter((_, i) => (i + job.day) % 5 < 3);
  function remaining(job) {
    const [opening, closing] = shopHours('food');
    const tradingTime = (minute) => Math.floor(minute / 1440) * (closing - opening)
      + Math.max(0, Math.min(closing, minute % 1440) - opening);
    return BREAD_LIMIT - Math.max(0, tradingTime(now()) - tradingTime(job.since));   // 使用者 2026-12-05 決定：送麵包限時 15 個遊戲分鐘
  }
  function tick() {
    const job = jobs.bread;
    if (job?.stage === 'active' && remaining(job) <= 0) {
      job.stage = 'failed';
      save();
    }
  }
  function begin(shop, id) {
    if (!offers(shop).includes(id) || !canPlay(shop, id) || (jobs[id] && (jobs[id].stage !== 'paid' || jobs[id].paid === state.clock.day))) return false;
    jobs[id] = start(state.clock.day, tier());
    if (id === 'bread') Object.assign(jobs[id], { delivered: [], since: now() });
    save();
    return true;
  }
  function retry(shop, id) {
    const job = jobs[id];
    if (job?.stage !== 'failed' || !canPlay(shop, id)) return false;
    jobs[id] = start(job.day, job.tier);
    if (id === 'bread') Object.assign(jobs[id], { delivered: [], since: now() });
    save();
    return true;
  }
  function deliver(key) {
    tick();
    const job = jobs.bread;
    if (!open('food') || job?.stage !== 'active' || !targets(job).includes(key) || job.delivered.includes(key)) return null;
    job.delivered.push(key);
    if (job.delivered.length === 3) job.stage = 'ready';
    save();
    return words(delivered[key]);
  }
  function report(shop, id) {
    const job = jobs[id];
    if (here() !== shop || !open(shop) || !groups[shop]?.includes(id) || job?.stage !== 'ready') return false;
    job.stage = 'paid';
    job.paid = state.clock.day;
    reward(shop, job.errors === 0);
    return true;
  }
  const list = (shop) => (shop == null ? Object.keys(data) : groups[shop] ?? []).filter(id => jobs[id] && jobs[id].stage !== 'paid');
  const destinationList = (job) => targets(job).map(key => `${job.delivered.includes(key) ? '✓' : '○'} ${t(destinations[key])}`).join(' · ');
  function status(id) {
    const job = jobs[id];
    if (job.stage === 'ready') return words('回櫃台回報|Report to the shopkeeper|店主に報告する');
    if (job.stage === 'failed') return words('回櫃台重試|Return to the counter to retry|店主のもとで再挑戦');
    if (id === 'bread') return `${destinationList(job)} · ${Math.max(0, Math.ceil(remaining(job)))} ${words('分|min|分')}`;
    return words('到店內工作區繼續|Continue at the workshop|店内の作業場で続ける');
  }

  // 操作只更新這一件委託。每道題結束即存檔，關閉面板會取消當下的按壓。
  function mount(host, shop, id) {
    const job = jobs[id];
    if (job?.stage !== 'active' || id === 'bread' || !canPlay(shop, id)) return () => {};
    const section = document.createElement('section');
    section.className = 'pc-shopjob';
    host.append(section);
    const saved = job.session ?? {};
    let frame, pressed = 0, elapsed = saved.elapsed ?? 0, last = performance.now(), time = 0, pointer = null;
    let tray = saved.tray ?? [0, 0, 0], shapeIndex = 0, marks = new Set(saved.marks), revealed = new Set(saved.revealed);
    let temperature = saved.temperature ?? .35, held = saved.held ?? 0, turns = saved.turns ?? 0;
    let cleaned = new Set(saved.cleaned), arranged = saved.arranged ?? [], notice = '', attemptErrors = saved.attemptErrors ?? 0;
    const difficulty = job.tier ?? 0;
    const alive = () => section.isConnected && canPlay(shop, id) && job.stage === 'active';
    const button = (label, value, attrs = '') => `<button type="button" class="pc-btn" data-job="${value}" ${attrs}>${label}</button>`;
    const graphic = (body, label) => `<svg class="pc-jobpad" viewBox="0 0 112 96" role="img" aria-label="${label}">${body}</svg>`;
    const arrows = (n) => (job.day + n * 3 + Math.floor(n / 2)) % 4;
    const wanted = () => [1 + order(job.day, job.step) % 2, order(job.day, job.step + 2) % 2, order(job.day, job.step + 3) % 2];
    const light = () => (job.day + job.step) % 8;
    const defect = () => [0, 1, 2].filter(i => (job.step * 3 + i * 2 + job.day) % 7 < 3);
    const band = () => [.25, .68, .46][job.step];
    const margin = .13 - difficulty * .009;
    const patience = 12 - difficulty * .7;
    const pace = () => [1.6, 1.3, 1.1][Math.floor(job.step / 4)];
    const heavy = () => (job.step + job.day) % 3 === 0;
    const prism = (i) => paths[job.step].slice(1, -1)[i];
    const direction = (a, b) => b[0] < a[0] ? 0 : b[1] > a[1] ? 1 : b[0] > a[0] ? 2 : 3;
    const targetAngle = (i) => direction(prism(i), paths[job.step][i + 2]);
    const angle = (i) => job.angles?.[i] ?? (targetAngle(i) + 1 + order(job.day, i) % 3) % 4;
    function opticsBoard() {
      const path = paths[job.step], route = path.slice(1, -1);
      const end = route.findIndex((_, i) => angle(i) !== targetAngle(i));
      const beam = path.slice(0, end < 0 ? path.length : end + 2);
      if (end >= 0) {
        const [y, x] = route[end], d = angle(end);
        beam.push(d === 0 ? [0, x] : d === 1 ? [y, 5] : d === 2 ? [5, x] : [y, 0]);
      }
      const line = `<svg viewBox="0 0 6 6" aria-hidden="true"><polyline points="${beam.map(([y, x]) => `${x + .5},${y + .5}`).join(' ')}"/></svg>`;
      return `<div class="pc-jobgrid">${line}${Array.from({ length: 36 }, (_, i) => {
        const cell = [Math.floor(i / 6), i % 6].join();
        const p = route.findIndex(pt => pt.join() === cell);
        return p >= 0 ? button(letters[angle(p)], p) : `<span>${cell === path[0].join() ? '☀' : cell === path.at(-1).join() ? '✧' : ''}</span>`;
      }).join('')}</div>`;
    }
    function draw() {
      if (!alive()) return;
      let body;
      if (id === 'dough') {
        const outline = outlines[job.day % 3];
        body = job.step < 8
          ? `<div class="pc-joborder">${words(['摺|Fold|折る', '壓|Press|押す', '轉|Turn|回す'][job.step % 3])}</div>`
            + graphic(`<ellipse cx="56" cy="49" rx="35" ry="27" fill="#d5a463"/><ellipse cx="56" cy="46" rx="30" ry="23" fill="#f5d09a" opacity="${Math.max(0, (job.step - job.errors) / 8)}"/><text x="56" y="62" text-anchor="middle" font-size="40">${letters[arrows(job.step)]}</text>`, speech(id))
          : `<div class="pc-joborder">${words(['圓麵包|Round loaf|丸パン', '辮子麵包|Braid|編みパン', '牛角麵包|Crescent|三日月パン'][job.day % 3])}</div>`
            + graphic(`<polygon points="${outline.join(' ')}" fill="#e8c591" stroke="#886547" stroke-dasharray="3 3"/><polyline data-trace fill="none" stroke="#a97444" stroke-width="3"/><circle cx="${outline[0][0]}" cy="${outline[0][1]}" r="4" fill="#6d4933"/>`, speech(id));
      } else if (id === 'market') {
        body = `<div class="pc-joborder">👤 💬 ${wanted().map((n, i) => foods[i].repeat(n)).join(' ')}</div><progress data-jobmeter max="${patience}" value="${patience}"></progress><div class="pc-jobactions">${foods.map((f, i) => button(f, i)).join('')}</div><div class="pc-joborder" data-tray></div><div class="pc-jobactions">${button(words('清空|Clear|取り消す'), 'clear')}${button(words('遞出去|Serve|渡す'), 'serve')}</div>`;
      } else if (id === 'bellows') {
        body = `<div class="pc-jobheat"><span data-iron></span><i style="left:${(band() - margin) * 100}%;width:${margin * 200}%"></i><b data-heat></b></div><progress data-jobmeter max="5" value="0"></progress>${button(words('按住拉風箱|Hold the bellows|押して送風'), 'hold')}`;
      } else if (id === 'hammer') {
        body = `<div class="pc-joborder">⚒ ${words(heavy() ? '重|Heavy|重く' : '輕|Light|軽く')} <span data-beat></span></div><progress data-jobmeter max="${pace()}" value="0"></progress>${button(words('敲鐵|Strike|打つ'), 'hold')}`;
      } else if (id === 'inspect') {
        body = graphic('<path d="M10 56H25L36 47H91L105 54L91 61H36L25 55H10Z" fill="#b8ada1"/><g data-flaws></g><circle data-lens r="14" fill="none" stroke="#8a6348" stroke-width="2" visibility="hidden"/>', speech(id))
          + `<div class="pc-jobactions">${['裂痕|Crack|ひび', '捲刃|Rolled edge|刃のめくれ', '鬆鉚釘|Loose rivet|緩んだ留め金'].map((s, i) => button(words(s), i, `aria-pressed="${marks.has(i)}"`)).join('')}${button(words('修理|Repair|修理'), 'repair')}${button(words('回爐|Recast|鋳直す'), 'recast')}</div>`;
      } else if (id === 'sort') {
        const visible = turns % 4 === order(job.day, job.step) % 4;
        body = graphic(`<polygon points="28,60 33,29 60,18 83,33 88,63 61,81" fill="#81766b" transform="rotate(${90 * turns} 56 48)"/><path d="M36 34L52 44L43 60L68 65L60 76" transform="rotate(${90 * turns} 56 48)" fill="none" stroke="${visible ? colours[light()] : '#696259'}" opacity="${1 - job.step * .04 - difficulty * .04}" stroke-width="4"/>`, speech(id))
          + `<div class="pc-jobactions">${button(words('旋轉|Rotate|回す'), 'turn')}${[...elements.map(t), words('普通石頭|Plain stone|普通の石')].map((s, i) => button(s, i, `style="border-left:5px solid ${colours[i]}"`)).join('')}</div>`;
      } else if (id === 'optics') {
        body = opticsBoard();
      } else {
        body = job.step === 0 ? graphic(Array.from({ length: 12 }, (_, i) => `<ellipse data-dust="${i}" cx="${14 + i % 4 * 28}" cy="${16 + Math.floor(i / 4) * 32}" rx="11" ry="7" fill="#aea293" opacity="${cleaned.has(i) ? 0 : .7}"/>`).join(''), speech(id))
          : `<div class="pc-jobactions">${[0, 1, 2, 3, 4].map((_, i) => (i + job.day) % 5).map(i => button('◆', i, `aria-label="${i + 1}/5" style="color:rgb(${210 - i * 35},${190 - i * 35},${222 - i * 35})" ${arranged.includes(i) ? 'disabled' : ''}`)).join('')}</div><div data-arranged>${arranged.map(i => i + 1).join(' → ')}</div>`;
      }
      const total = { dough: 9, market: 6, bellows: 3, hammer: 12, inspect: 6, sort: 12, optics: 3, display: 2 }[id];
      section.innerHTML = `<p>${speech(id)}</p><p aria-live="polite">${job.step + 1}/${total} ${notice}</p>${body}`;
      if (id === 'inspect') showFlaws();
      refresh();
    }
    function showFlaws() {
      section.querySelector('[data-flaws]').innerHTML = [...revealed].map(i => `<text x="${38 + i * 21}" y="59" fill="#832d22">${['ϟ','⌁','⊙'][i]}</text>`).join('');
    }
    function checkpoint() {
      if (job.stage !== 'active' || id === 'optics') return;
      job.session = { elapsed, tray, marks: [...marks], revealed: [...revealed], temperature, held,
        turns, cleaned: [...cleaned], arranged, attemptErrors };
      save();
    }
    function refresh() {
      const meter = section.querySelector('[data-jobmeter]');
      if (id === 'market') {
        section.querySelector('[data-tray]').textContent = tray.map((n, i) => foods[i].repeat(n)).join(' ');
        meter.value = Math.max(0, patience - elapsed);
      } else if (id === 'bellows') {
        meter.value = held;
        section.querySelector('[data-iron]').style.background = `hsl(${temperature * 45}, 85%, ${23 + temperature * 40}%)`;
        section.querySelector('[data-heat]').style.left = `${temperature * 100}%`;
      } else if (id === 'hammer') {
        meter.value = elapsed % pace();
        section.querySelector('[data-beat]').textContent = elapsed < pace() ? '⚒' : '●';
      }
    }
    function next(correct = true) {
      job.errors += attemptErrors + Number(!correct);
      attemptErrors = 0;
      job.step++;
      delete job.angles;
      delete job.turnCount;
      delete job.session;
      elapsed = 0; held = 0; tray = [0, 0, 0]; turns = 0; marks.clear(); revealed.clear();
      const limit = { dough: 9, market: 6, bellows: 3, hammer: 12, inspect: 6, sort: 12, optics: 3, display: 2 }[id];
      if (job.step === limit) job.stage = job.errors > Math.max(2, Math.floor(limit / 2)) ? 'failed' : 'ready';
      save();
      notice = correct ? '' : words('再仔細一點。|A little more care.|もう少し丁寧に。');
      if (job.stage === 'active') draw();
      else section.textContent = result(shop, id, job);
    }
    function coords(event) {
      const r = section.querySelector('svg').getBoundingClientRect();
      return [(event.clientX - r.left) * 112 / r.width, (event.clientY - r.top) * 96 / r.height];
    }
    section.addEventListener('pointerdown', e => {
      if (!alive() || pointer || (!e.target.closest('.pc-jobpad') && !e.target.closest('[data-job="hold"]'))) return;
      pointer = { id: e.pointerId, start: e.target.closest('.pc-jobpad') ? coords(e) : null };
      section.setPointerCapture(e.pointerId);
      pressed = performance.now();
      time = elapsed;
      sweep(e);
    });
    function sweep(e) {
      if (!alive() || pointer?.id !== e.pointerId || !pointer.start) return;
      const [x, y] = coords(e);
      if (id === 'dough' && job.step === 8) {
        const point = outlines[job.day % 3][shapeIndex];
        if (point && Math.hypot(point[0] - x, point[1] - y) < 13) {
          shapeIndex++;
          section.querySelector('[data-trace]').setAttribute('points', outlines[job.day % 3].slice(0, shapeIndex).join(' '));
        }
      }
      if (id === 'inspect') {
        const lens = section.querySelector('[data-lens]');
        lens.setAttribute('visibility', 'visible');
        lens.setAttribute('cx', x); lens.setAttribute('cy', y);
        for (const i of defect()) if (Math.hypot(42 + 21 * i - x, 53 - y) < 16) revealed.add(i);
        showFlaws();
      }
      if (id === 'display' && job.step === 0) {
        for (let i = 0; i < 12; i++) {
          if (Math.hypot(14 + i % 4 * 28 - x, 16 + Math.floor(i / 4) * 32 - y) < 15) {
            cleaned.add(i);
            section.querySelector(`[data-dust="${i}"]`).setAttribute('opacity', '0');
          }
        }
      }
    }
    section.addEventListener('pointermove', sweep);
    section.addEventListener('lostpointercapture', () => { pointer = null; pressed = 0; });
    section.addEventListener('pointerup', e => {
      if (pointer?.id !== e.pointerId || !alive()) return;
      sweep(e);
      const origin = pointer.start, duration = (performance.now() - pressed) / 1000;
      pointer = null; pressed = 0;
      if (id === 'dough' && job.step < 8 && origin) {
        const [x, y] = coords(e), dx = x - origin[0], dy = y - origin[1];
        if (Math.hypot(dx, dy) < 10) return;
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        next(dir === arrows(job.step) && duration < 2);
      } else if (id === 'dough' && job.step === 8) {
        if (shapeIndex >= outlines[job.day % 3].length) next();
        else { shapeIndex = 0; attemptErrors++; section.querySelector('[data-trace]').removeAttribute('points'); }
      } else if (id === 'display' && cleaned.size === 12 && job.step === 0) next();
      else if (id === 'hammer') next(Math.abs(time - pace()) < .39 - difficulty * .02 && heavy() === (duration >= .28));
      checkpoint();
    });
    section.addEventListener('click', e => {
      // 只有按鈕算選擇：面板本身也帶 data-job，拖曳放大鏡、點圖片產生的 click 不能被當成「修理／回爐」或分揀答案
      const value = e.target.closest('button[data-job]')?.dataset.job;
      if (value === undefined || !alive()) return;
      const n = Number(value);
      if (id === 'market') {
        if (value === 'clear') tray.fill(0);
        else if (value === 'serve') {
          if (tray.every((item, i) => item === wanted()[i])) next();
          else { tray.fill(0); attemptErrors++; section.querySelector('[aria-live]').textContent = words('餐點送錯了，再核對一次。|Wrong order. Check it again.|注文が違います。もう一度確認してね。'); }
        } else if (Number.isInteger(n)) tray[n] = Math.min(4, tray[n] + 1);
        if (alive()) refresh();
      } else if (id === 'inspect') {
        if (Number.isInteger(n)) { if (!marks.delete(n)) marks.add(n); e.target.setAttribute('aria-pressed', marks.has(n)); }
        else next(marks.size === defect().length && defect().every(i => marks.has(i) && revealed.has(i)) && (value === 'recast') === (defect().length >= 2));
      } else if (id === 'sort') {
        if (value === 'turn') { turns++; draw(); }
        else next(n === light());
      } else if (id === 'optics') {
        job.angles ??= paths[job.step].slice(1, -1).map((_, i) => angle(i));
        job.angles[n] = (angle(n) + 1) % 4;
        job.turnCount = (job.turnCount ?? 0) + 1;
        if (job.angles.every((a, i) => a === targetAngle(i))) {
          const minimum = job.angles.reduce((sum, _, i) => sum + 3 - order(job.day, i) % 3, 0);
          next(job.turnCount === minimum);
        } else { save(); draw(); }
      } else if (id === 'display' && job.step === 1 && !arranged.includes(n)) {
        arranged.push(n);
        if (arranged.length === 5) {
          if (arranged.every((item, i) => item === i)) next();
          else { attemptErrors++; arranged = []; notice = words('從最淺的開始。|Start with the clearest.|一番透明なものから。'); draw(); }
        } else draw();
      }
      checkpoint();
    });
    function advance(stamp) {
      if (!alive()) return;
      const dt = Math.min(.15, (stamp - last) / 1000);
      last = stamp; elapsed += dt;
      if (id === 'bellows') {
        temperature = Math.max(0, Math.min(1, temperature + dt * (pressed ? .27 : -.17)));
        if (Math.abs(temperature - band()) < margin) held += dt;
        if (held >= 5) next(elapsed <= 14);
      }
      if (id === 'market' && elapsed >= patience) next(false);
      if (id === 'hammer' && elapsed >= pace() * 2 + .25) { pointer = null; pressed = 0; next(false); }
      if (alive()) {
        refresh();
        frame = requestAnimationFrame(advance);
      }
    }
    draw();
    if (['market', 'hammer', 'bellows'].includes(id)) frame = requestAnimationFrame(advance);
    addEventListener('pagehide', checkpoint);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('pagehide', checkpoint);
      checkpoint();
    };
  }
  return { title, speech, result, hours, canPlay, offers, list, begin, retry, report, deliver, tick, status, mount };
}

export const shopJobText = words;
