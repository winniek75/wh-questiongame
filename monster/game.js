/* ギモンスターズ 本体
 * 答えのカードを持って近づく「モヤモヤ」を、合う疑問詞のモンスターで はらう。
 * ウェーブの間にパワーアップを1つ選び、最後はボス。正解の回数でモンスターが育ち、たまごから色ちがいが出る。
 * 定着のしくみ：新しい疑問詞は1回に1つ（stepsOf）、なかよし♥3つで次へ、まちがえた疑問詞は少しあとにまた出る、日をあけた「きょうの おさらい」。
 * レベル（はじめて／やさしい／ふつう）は easy.js の LEVELS。
 * URL: ?level=first|easy|normal、?stage=番号（&step=番号）で直接開始（level がなければ ふつう）、?open=1 で全ステージを開ける（授業用） */
const $ = (id) => document.getElementById(id);
const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── 保存（生徒ごと） ───────── */
const EGG_NEED = 40, MISSION_NEED = 8;
const pid = (() => { try { return localStorage.getItem('wise_xp_player_id') || 'guest'; } catch (e) { return 'guest'; } })();
const KEY = 'gimon::' + pid;
const save = (() => {
  const d = { level: null, lv: { first: {}, easy: {} }, stages: {}, words: {}, colors: {}, equip: {}, egg: 0, eggs: 0, recent: [], intro: false, mission: null, opt: { pace: 'three', speed: 'normal', hint: 'auto', sound: 'all' } };
  try {
    let raw = localStorage.getItem(KEY);
    // 名前が決まる前に遊んだ分は、最初に決まった人へ引きつぐ
    if (!raw && pid !== 'guest') { raw = localStorage.getItem('gimon::guest'); if (raw) localStorage.removeItem('gimon::guest'); }
    const s = JSON.parse(raw || '{}');
    return { ...d, ...s, lv: { ...d.lv, ...(s.lv || {}) }, opt: { ...d.opt, ...(s.opt || {}) } };
  } catch (e) { return d; }
})();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 保存できない端末でも遊べる */ } };
const ws = (w) => (save.words[w] = save.words[w] || { ok: 0, ng: 0, seen: false });
const lvOf = (ok) => (ok >= 50 ? 3 : ok >= 15 ? 2 : 1);
/* ── なかよし度（♥0〜5） ── はじめの1回で合った数と、さいきん10回の正解率で決まる。
 * ♥4・♥5 は、べつの日にも答えられたときだけ。同じ日に何回やっても ♥3 まで */
function dayNo() { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); }
const HEART_OK = 3, GAP = [1, 3, 7, 14, 30], TRY_MAX = 3;
function heartsOf(w) {
  const s = ws(w), rec = (s.rec || []).slice(-8), days = s.days || 0;
  const rate = rec.length >= 6 ? rec.reduce((a, b) => a + b, 0) / rec.length : (s.ok + 1) / (s.ok + s.ng + 1);
  const h = s.ok >= 30 && days >= 3 ? 5 : s.ok >= 16 && days >= 2 ? 4 : s.ok >= 8 ? 3 : s.ok >= 4 ? 2 : s.ok ? 1 : 0;
  return Math.min(h, rate < .6 ? 1 : rate < .75 ? 2 : 5);
}
const heartRow = (n) => `<i class="hs" aria-label="なかよし ${n}">${[1, 2, 3, 4, 5].map((i) => `<s class="${i <= n ? '' : 'off'}">♥</s>`).join('')}</i>`;
const byOrder = (a) => [...a].sort((x, y) => Object.keys(WORDS).indexOf(x) - Object.keys(WORDS).indexOf(y));
/** ステージを、新しい疑問詞が1つずつ ふえるステップに分ける（最初のステージだけは2つから） */
function stepsOf(st) {
  if (st.endless) return [{ add: [], words: st.words }];
  const before = new Set(L.stages.slice(0, L.stages.indexOf(st)).flatMap((s) => s.words)), add = st.words.filter((w) => !before.has(w));
  if (!add.length) return [{ add: [], words: st.words }];
  const first = before.size ? 1 : 2;
  return add.slice(first - 1).map((_, i) => ({ add: i ? [add[i + first - 1]] : add.slice(0, first), words: st.words.filter((w) => before.has(w) || add.indexOf(w) < i + first) }));
}
const stepNow = (st) => { const r = prog()[st.id] || {}, n = stepsOf(st).length; return r.clear ? n - 1 : Math.min(r.step || 0, n - 1); };
/** 前に会った なかまも、まざって出てくる（ひさしぶり・にがてな順） */
function withGuests(st, words) {
  const size = Math.max(words.length, Math.min(4, st.id === 1 ? 0 : Math.max(3, words.length + 1)));
  const old = [...new Set(L.stages.slice(0, L.stages.indexOf(st)).flatMap((s) => s.words))].filter((w) => !words.includes(w));
  const key = (w) => heartsOf(w) * 2 + ((ws(w).due || 0) - dayNo()) * .3 + Math.random();
  return byOrder([...words, ...old.map((w) => [w, key(w)]).sort((a, b) => a[1] - b[1]).slice(0, size - words.length).map((x) => x[0])]);
}
/* ── きょうの おさらい ── 会った日の次の日、3日後、7日後…と あけて また会う */
const dueWords = () => {
  const here = new Set(L.stages.flatMap((s) => s.words)), t = dayNo();
  return Object.keys(WORDS).filter((w) => here.has(w) && ws(w).seen && ws(w).ok && (ws(w).due || 0) <= t).sort((a, b) => heartsOf(a) - heartsOf(b) || (ws(a).due || 0) - (ws(b).due || 0)).slice(0, L.kana ? 3 : 4);
};
/** 新しい疑問詞は1日3つまで（せっていで「いくつでも」にできる）。それより先は あした */
const DAY_NEW = 3;
const tomorrow = (st, n) => !allOpen && save.opt.pace !== 'free' && save.nday === dayNo() && save.nnew >= DAY_NEW && stepsOf(st)[n].add.some((w) => !ws(w).seen);
const mon = (w) => buddy(w, save.equip[w] || 0, lvOf(ws(w).ok));
const params = new URLSearchParams(location.search);
const allOpen = params.get('open') === '1';
/* いまのレベル。はじめて開いた子は「あそぶ」を押したときに えらぶ。前から遊んでいる子は ふつう */
let lvKey = LEVELS[params.get('level')] ? params.get('level') : params.get('stage') ? 'normal' : save.level || (Object.keys(save.stages).length ? 'normal' : null);
let L = LEVELS[lvKey || 'first'];
const prog = () => (L === LEVELS.normal ? save.stages : save.lv[lvKey || 'first']);
function setLevel(k) { lvKey = save.level = k; L = LEVELS[k]; persist(); }
const J = (normal, kana) => (L.kana ? kana : normal);
const isOpen = (s) => allOpen || s.id === 1 || !!(prog()[s.id - 1] && prog()[s.id - 1].clear);
const xp = (fn, arg) => { try { const r = window.WiseXP && window.WiseXP[fn](arg); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 記録できなくても遊べる */ } };

/* ───────── 今日のミッション ───────── */
function mission() {
  const d = new Date(), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const here = new Set(L.stages.flatMap((s) => s.words)), old = save.mission;
  // レベルを変えて、その疑問詞が出てこなくなったら選びなおす
  if (!old || old.day !== today || (old.n < MISSION_NEED && !here.has(old.w))) {
    const seen = [...here].filter((w) => ws(w).seen);
    const pool = seen.length ? seen : L.stages[0].words;
    // まちがいの割合が高いもの・回数が少ないものを選びやすくする
    const rate = (w) => (ws(w).ng + 1) / (ws(w).ok + ws(w).ng + 3) + Math.random() * .3;
    save.mission = { day: today, w: pool.reduce((a, b) => (rate(b) > rate(a) ? b : a)), n: 0 };
    persist();
  }
  return save.mission;
}

/* ───────── ホーム ───────── */
const OPTS = [
  ['pace', '新しい なかま', [['three', '1日3つまで'], ['free', 'いくつでも']]],
  ['speed', 'はやさ', [['slow', 'ゆっくり'], ['normal', 'ふつう'], ['fast', 'はやい']]],
  ['hint', '日本語ヒント', [['auto', 'おぼえたら消す'], ['on', 'いつも出す'], ['off', '出さない']]],
  ['sound', '音', [['all', '全部'], ['nobgm', '音楽なし'], ['off', '音なし']]],
];
function applyOpt() {
  Snd.opt.music = save.opt.sound === 'all';
  Snd.opt.voice = Snd.opt.sfx = save.opt.sound !== 'off';
}
function show(id) {
  ['home', 'zukan', 'play'].forEach((s) => { $(s).hidden = s !== id; });
  document.body.classList.toggle('playing', id === 'play');
  window.scrollTo(0, 0);
}
function home() {
  unhold();
  G = null; Snd.stop(); Snd.music(false); closeModal(); show('home');
  const seen = Object.keys(WORDS).filter((w) => ws(w).seen);
  $('cast').innerHTML = shuffle(seen.length >= 4 ? seen : ['what', 'who', 'where', 'when']).slice(0, 4).map((w) => `<span>${mon(w)}</span>`).join('');
  const open = L.stages.filter(isOpen), P = prog();
  const next = open.find((s) => !(P[s.id] && P[s.id].clear)) || open[open.length - 1];
  $('lead').textContent = J('答えを見て、ぴったりの疑問詞でモヤモヤをはらおう', 'こたえに ぴったりの モンスターで モヤモヤを はらおう');
  const add = stepsOf(next)[stepNow(next)].add.filter((w) => heartsOf(w) < HEART_OK), due = lvKey ? dueWords() : [], stop = lvKey && tomorrow(next, stepNow(next));
  $('osaBtn').hidden = !due.length;
  $('osaBtn').innerHTML = `<span class="who">${due.map((w) => `<span>${mon(w)}</span>`).join('')}</span><span><b>${J('今日の', 'きょうの ')}おさらい</b>${due.map((w) => WORDS[w].en).join('・')} が ${J('会', 'あ')}いたがってるよ<small>2${J('分', 'ふん')}くらい。 たまごも はやく うまれる</small></span>`;
  $('osaBtn').onclick = () => osarai(due);
  $('goBtn').innerHTML = stop ? `<span>まとめバトル<small>${add.map((w) => WORDS[w].en).join(' と ')} には あした ${J('会', 'あ')}えるよ</small></span>` : lvKey ? `<span>あそぶ<small>ステージ${next.id}「${next.name}」${add.length ? `<br>${add.map((w) => WORDS[w].en).join(' と ')} と なかよしに なろう` : ''}</small></span>` : '<span>あそぶ<small>レベルを えらんで スタート</small></span>';
  $('goBtn').onclick = () => (stop ? matome() : lvKey ? start(next.id) : askLevel());
  $('levels').innerHTML = Object.entries(LEVELS).map(([k, v]) => `<button data-level="${k}" aria-pressed="${k === lvKey}"><i>${v.icon}</i><b>${v.name}</b></button>`).join('') + `<p>${lvKey ? L.note : 'どのレベルで あそぶ？'}</p>`;
  $('levels').querySelectorAll('[data-level]').forEach((b) => { b.onclick = () => { setLevel(b.dataset.level); Snd.unlock(); Snd.fx('tap'); home(); }; });
  const m = mission();
  $('eggGoal').innerHTML = `<b>🥚 つぎの たまご</b><br>あと ${Math.max(1, Math.ceil(EGG_NEED - save.egg))}${J('回 正解', 'かい せいかい')}<div class="meter"><i style="width:${save.egg / EGG_NEED * 100}%"></i></div>`;
  $('missionGoal').innerHTML = m.n >= MISSION_NEED
    ? `<b>🎯 ${J('今日の', 'きょうの ')}ミッション</b><br>クリア！ また${J('明日', ' あした')}`
    : `<b>🎯 ${J('今日の', 'きょうの ')}ミッション</b><br>${WORDS[m.w].en} を ${MISSION_NEED}${J('回 正解', 'かい せいかい')} → 🥚<div class="meter"><i style="width:${m.n / MISSION_NEED * 100}%"></i></div>`;
  $('stages').innerHTML = L.stages.map((s) => {
    const r = P[s.id] || {}, ok = isOpen(s);
    const right = !ok ? '🔒' : s.endless ? (r.best ? `<small>ベスト</small>${r.best.toLocaleString()}` : '')
      : `${'⭐'.repeat(r.stars || 0)}${r.best ? `<small>${r.best.toLocaleString()}</small>` : ''}`;
    return `<button class="stage${ok ? '' : ' lock'}${ok && s.endless ? ' dark' : ''}" style="--c:${s.sky}" data-stage="${s.id}" ${ok ? '' : 'disabled'}>
      <span class="no">${s.id}</span><span><strong>${s.name}</strong><em>${s.endless ? '全部の疑問詞。どこまで行ける？' : s.words.map((w) => WORDS[w].en).join(', ')}</em>${ok && stepsOf(s).length > 1 ? `<span class="pips" aria-label="ステップ">${stepsOf(s).map((x, i) => `<i class="${r.clear || i < (r.step || 0) ? 'on' : ''}"></i>`).join('')}</span>` : ''}</span><span class="st">${right}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-stage]').forEach((b) => { b.onclick = () => start(+b.dataset.stage); });
  const own = Object.keys(WORDS).reduce((n, w) => n + (ws(w).seen ? 1 : 0) + (save.colors[w] || []).length, 0);
  $('zukanBtn').innerHTML = `<span>${mon('what')}</span>モンスター図鑑<i>${own} / 52</i>`;
  $('opts').innerHTML = OPTS.filter(([k]) => !(L.wait && k === 'speed')).map(([k, label, list]) => `<div class="opt"><span>${label}</span>${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${save.opt[k] === v}">${t}</button>`).join('')}</div>`).join('');
  document.querySelectorAll('[data-k]').forEach((b) => {
    b.onclick = () => {
      save.opt[b.dataset.k] = b.dataset.v; persist(); applyOpt(); Snd.fx('tap');
      document.querySelectorAll(`[data-k=${b.dataset.k}]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
    };
  });
}
function zukan() {
  show('zukan');
  let own = 0;
  $('zgrid').innerHTML = '';
  Object.keys(WORDS).forEach((w) => {
    const s = ws(w), W = WORDS[w], cols = [0, ...(save.colors[w] || [])];
    if (s.seen) own += cols.length;
    const c = el('zcard' + (s.seen ? '' : ' unk'));
    c.style.setProperty('--c', W.c);
    if (!s.seen) c.innerHTML = `<div class="pic">${buddy(w)}</div><b>？？？</b><p>${(L.stages.find((x) => x.words.includes(w)) ? '' : '「ふつう」の ')}ステージ${(L.stages.find((x) => x.words.includes(w)) || STAGES.find((x) => x.words.includes(w))).id}で ${J('会', 'あ')}えるよ</p>`;
    else {
      const next = s.ok < 15 ? `あと${15 - s.ok}回で かんむり` : s.ok < 50 ? `あと${50 - s.ok}回で つばさ` : '最高レベル！';
      c.innerHTML = `<div class="pic">${mon(w)}</div><b>${W.en}</b>${heartRow(heartsOf(w))}<p>${W.ja}<br>${next}</p><div class="dots">${COLORS.map((k, i) => `<button aria-label="${k.name}" aria-pressed="${(save.equip[w] || 0) === i}" ${cols.includes(i) ? '' : 'disabled'}><i style="--d:${i ? k.c : W.c}"></i></button>`).join('')}</div>`;
      c.querySelector('.pic').onclick = () => Snd.say(W.en + '?');
      c.querySelectorAll('.dots button').forEach((b, i) => { b.onclick = () => { save.equip[w] = i; persist(); zukan(); }; });
    }
    $('zgrid').append(c);
  });
  $('zCount').textContent = `${own} / 52`;
}

/* ───────── まんなかの紙 ───────── */
function modal(html, cls = '') { $('sheet').className = 'sheet ' + cls; $('sheet').innerHTML = html; $('modal').hidden = false; $('modal').scrollTop = 0; }
function closeModal() { $('modal').hidden = true; $('sheet').innerHTML = ''; }

/** はじめてのとき：レベルを えらぶ */
function askLevel() {
  modal(`<h2>どの レベルで あそぶ？</h2>${Object.entries(LEVELS).map(([k, v]) => `<button class="pick" data-pick="${k}"><i>${v.icon}</i><span><b>${v.name}</b>${v.note}</span></button>`).join('')}<p style="margin-top:12px">あとから かえられるよ</p>`);
  $('sheet').querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { Snd.unlock(); setLevel(b.dataset.pick); home(); start(1); }; });
}

/* ───────── ゲームの進行 ───────── */
let G = null, raf = 0, last = 0;
const POWERS = {
  heart: ['❤️', 'ハート', 'ハートが 1つ ふえる', () => { G.hearts++; G.maxHearts = Math.max(G.maxHearts, G.hearts); }],
  slow: ['🐢', 'のろのろ', 'モヤモヤが おそくなる', () => { G.mods.slow *= 1.15; }],
  bomb: ['💣', 'ばくだん', 'ぜんぶ ふきとばす。1かい', () => { G.bombs++; }],
  shield: ['🛡️', 'バリア', 'ダメージを 1かい ふせぐ', () => { G.shield++; }],
  fever: ['🔥', 'メラメラ', 'フィーバーが たまりやすい', () => { G.mods.fever *= 1.4; }],
  score: ['💎', 'ダイヤ', 'スコアが 1.3ばい', () => { G.mods.score *= 1.3; }],
  egg: ['🥚', 'たまご', 'たまごが はやく うまれる', () => { G.mods.egg *= 1.5; }],
  gold: ['🌟', 'キラキラ', 'ゴールドの モヤモヤが ふえる', () => { G.mods.gold++; }],
};
/* ダメージのない「はじめて」では、守るパワーを出さない */
const powerKeys = () => Object.keys(POWERS).filter((k) => (L.wait ? ['fever', 'score', 'egg', 'gold'].includes(k) : k !== 'gold' || L.kana));
function start(id, step, weak, direct) {
  const st = L.stages.find((s) => s.id === id);
  if (!st || !isOpen(st)) return home();
  unhold();
  const n = step === undefined ? stepNow(st) : step, S1 = stepsOf(st)[n];
  if (st.endless) return play(st, { kind: 'step', step: 0, words: st.words, focus: [], own: [], waves: L.waves });
  if (!direct && tomorrow(st, n)) {
    modal(`<h2>つづきは また${J('明日', ' あした')}！</h2><p>${J('今日', 'きょう')}は もう ${DAY_NEW}つ おぼえたよ。<br>${S1.add.map((w) => WORDS[w].en).join('・')} には あした ${J('会', 'あ')}えるよ</p><button class="big" id="matome">まとめバトルで あそぶ</button><button class="sub" id="toHome">ホーム</button>`);
    $('matome').onclick = matome; $('toHome').onclick = home; return;
  }
  // なかよし れんしゅう：♥が たりない疑問詞を 多めに、1ウェーブだけ。ハートは へらない
  if (weak) { const words = withGuests(st, S1.words); return play(st, { kind: 'drill', step: n, own: S1.words, words, focus: weak, waves: 1, deck: [...weak.flatMap((w) => Array(weak.length > 1 ? 4 : 6).fill(w)), ...shuffle(words.filter((w) => !weak.includes(w))).slice(0, 3)], soft: true }); }
  play(st, { kind: 'step', step: n, own: S1.words, words: withGuests(st, S1.words), focus: S1.add, waves: L.waves });
}
/** まとめバトル：これまでに会った なかまから、♥の少ない4つで いつもの流れ */
function matome() {
  const own = byOrder(shuffle([...new Set(L.stages.flatMap((s) => s.words))].filter((w) => ws(w).seen)).sort((a, b) => heartsOf(a) - heartsOf(b)).slice(0, 4)), sc = L.stages[L.stages.length - 1];
  play({ id: 0, name: 'まとめバトル', words: own, sky: sc.sky, hill: sc.hill, far: sc.far }, { kind: 'mix', step: 0, own, words: own, focus: [], waves: L.waves });
}
/** きょうの おさらい：ひさしぶりの疑問詞だけが出る。ボタンには ほかの なかまも ならぶ */
function osarai(due) {
  const here = L.stages.flatMap((s) => s.words), rest = shuffle([...new Set(here)].filter((w) => ws(w).seen && !due.includes(w)));
  const words = byOrder([...due, ...rest.slice(0, Math.max(0, Math.min(4, Math.max(3, due.length + 1)) - due.length))]);
  const sc = STAGES[1];
  play({ id: 0, name: J('今日のおさらい', 'きょうの おさらい'), words, sky: sc.sky, hill: sc.hill, far: sc.far }, { kind: 'osarai', step: 0, own: due, words, ask: due, focus: [], waves: 1, deck: due.flatMap((w) => Array(due.length > 1 ? 4 : 6).fill(w)), soft: true });
}
function play(st, R) {
  Snd.unlock(); Snd.fx('tap'); closeModal();
  const fresh = (st.endless ? [] : R.words).filter((w) => !ws(w).seen);
  const met = fresh.filter((w) => R.focus.includes(w)).length;
  const go = () => {
    if (met) { if (save.nday !== dayNo()) { save.nday = dayNo(); save.nnew = 0; } save.nnew += met; persist(); }
    G = { st, run: R, soft: !!R.soft, back: (R.deck ? shuffle(R.deck) : fresh.filter((w) => R.focus.includes(w)).flatMap((w) => [w, w])).map((w) => ({ w, n: 0 })), count: 0, tally: {}, newly: fresh, hb: Object.fromEntries(R.words.map((w) => [w, heartsOf(w)])), wave: 0, hearts: 3, maxHearts: 3, score: 0, combo: 0, maxCombo: 0, fever: 0, feverT: 0, foes: [], queue: 0, gap: 0, paused: true, bombs: 0, shield: 0, lock: 0,
      mods: { slow: 1, fever: 1, score: 1, egg: 1, gold: 0 }, help: new Set(), adapt: 1, words: R.words, ok: 0, ng: 0, hurt: 0, missed: new Map(), used: [], boss: null, t0: Date.now(), okBefore: Object.fromEntries(R.words.map((w) => [w, ws(w).ok])), newEggs: 0, bossN: 0 };
    show('play'); setStrip(''); $('foes').innerHTML = ''; $('boss').hidden = true;
    $('scene').innerHTML = scene(st); $('field').style.setProperty('--sky', st.sky);
    fit(); hud(); Snd.tempo(1); Snd.music(true);
    Snd.preload(L.bank.filter((q) => R.words.includes(q.w)).flatMap((q) => [q.q, q.a]).slice(0, 130));
    nextWave();
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  };
  if (fresh.length) intro(fresh, 0, go); else go();
}
/** はじめて会う疑問詞の紹介（意味と例文） */
function intro(list, i, done) {
  const w = list[i], W = WORDS[w], q = L.bank.find((x) => x.w === w);
  ws(w).seen = true; if (!ws(w).due) { ws(w).due = dayNo() + 1; ws(w).box = 0; } persist();
  modal(`<p>${J('新', 'あたら')}しい なかま ${i + 1} / ${list.length}</p><div class="pic">${buddy(w)}</div><b>${W.en}</b><div class="mean">${W.ja}</div>
    ${L.kana ? `<div class="ex">${half(q)}<br>${q.e} ${q.aj}</div><p>${mark(q)}<br>${q.a}</p>` : `<div class="ex">${mark(q)}<br>${q.e} ${q.a}</div><p>${q.ja}</p>`}<div class="row"><button class="sub" id="hear">🔊 もう1${J('回', 'かい')}</button><button class="big" id="ok">${i + 1 < list.length ? 'つぎへ' : 'スタート'}</button></div><button class="back-link" id="introBack">← もどる</button>`, 'intro');
  $('sheet').style.setProperty('--c', W.c);
  const hear = () => Snd.say(W.en + '?', q.q, q.a);
  hear(); $('hear').onclick = hear;
  $('ok').onclick = () => { Snd.fx('tap'); if (i + 1 < list.length) intro(list, i + 1, done); else { closeModal(); Snd.stop(); done(); } };
  $('introBack').onclick = () => { Snd.stop(); home(); };
}
const mark = (q) => `<b style="--c:${WORDS[q.w].c}">${WORDS[q.w].en}</b>${q.q.slice(WORDS[q.w].en.length)}`;
/** 日本語の質問の疑問詞だけ英語にしたもの（Where に すんでる？）。w が空なら穴あき */
const half = (q, blank) => q.qj.replace('_', blank ? '<span class="bl">?</span>' : `<b style="--c:${WORDS[q.w].c}">${WORDS[q.w].en}</b>`);
/** 敵のカード・答えボタンの中身 */
const face = (q, open) => (L.wait ? `<span class="pic${q.w === 'how_many' ? ' many' : ''}">${q.e}</span><strong>${q.aj}</strong><em>${q.a}</em>` : L.kana ? `<span class="pic${q.w === 'how_many' ? ' many' : ''}">${q.e}</span>${q.a}<em class="${open ? '' : 'shut'}"><u>👆 にほんご</u><s>${q.aj}</s></em>` : `<span>${q.e}</span>${q.a}`);
const said = (q) => (L.kana ? `${mark(q)} ${q.e} ${q.a}<small>${q.ja}</small>` : `${mark(q)}<br>${q.e} ${q.a}`);
function scene(s) {
  const castle = s.endless ? `<path d="M150 300v-90h20v-22h16v22h28v-40h16v-20h40v20h16v40h28v-22h16v22h20v90z" fill="${s.hill}"/>` : '';
  return `<svg viewBox="0 0 500 500" preserveAspectRatio="xMidYMax slice"><circle cx="410" cy="80" r="34" fill="#fff" opacity=".7"/><path d="M40 90q4-22 28-20q12-20 34-6q26-4 24 26z M250 140q4-18 22-16q12-16 28-4q22-2 20 20z" fill="#fff" opacity=".6"/><path d="M0 330Q90 220 190 310T380 290T500 320V500H0z" fill="${s.far}"/>${castle}<path d="M0 400Q130 320 260 390T500 370V500H0z" fill="${s.hill}"/><path d="M215 500Q250 440 240 392h22Q270 440 300 500z" fill="#fff" opacity=".35"/></svg>`;
}
function fit() {
  const f = $('field'), c = $('fx'), r = Math.min(2, devicePixelRatio || 1);
  if (!G) return;
  G.W = f.clientWidth; G.H = f.clientHeight; c.width = G.W * r; c.height = G.H * r; c.getContext('2d').setTransform(r, 0, 0, r, 0, 0);
  G.lanes = L.lanes; G.lw = G.W / G.lanes;
  G.foes.forEach(place);
}
window.addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe($('field'));

function hud() {
  $('hearts').innerHTML = L.wait || G.soft ? `<small>${G.boss ? (G.boss.review ? 'おさらい' : 'モヤキングを たおそう') : `のこり ${G.queue + G.foes.length}`}</small>` : Array.from({ length: G.maxHearts }, (_, i) => `<span class="${i < G.hearts ? '' : 'off'}">❤️</span>`).join('') + '🛡️'.repeat(G.shield);
  $('score').textContent = Math.round(G.score).toLocaleString();
  $('bombBtn').hidden = !G.bombs || !!G.boss; $('bombBtn').textContent = '💣' + (G.bombs > 1 ? '×' + G.bombs : '');
  $('feverBar').style.transform = `scaleX(${G.feverT > 0 ? G.feverT / 7 : Math.min(1, G.fever)})`;
  $('feverTxt').textContent = G.feverT > 0 ? 'フィーバー！ スコア2ばい' : 'フィーバー';
  $('play').classList.toggle('isfever', G.feverT > 0);
}
/* まちがえたときの解説は 時間で消さない。「つぎへ」を おすまで ゲームを止めて、読みおわってから つづける */
function hold(then) {
  G.read = then || (() => {}); const g = G, t0 = performance.now(); $('nextQ').hidden = false; $('field').classList.add('hold');
  $('nextQ').onclick = () => { if (G !== g || !G.read || performance.now() - t0 < 500) return; const f = G.read; unhold(); f(); };
}
function unhold() { if (G) G.read = null; $('nextQ').hidden = true; $('field').classList.remove('hold'); }
function setStrip(html, ng, c) { const s = $('strip'); s.innerHTML = `<div>${html}</div>`; s.classList.toggle('ng', !!ng); if (c) s.style.setProperty('--c', c); }
function again(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
function banner(t) { $('banner').textContent = t; again($('banner'), 'on'); }
function shout(t) { $('combo').textContent = t; again($('combo'), 'on'); }

function nextWave() {
  G.wave++; G.boss = null; $('boss').hidden = true;
  const inSet = (G.wave - 1) % (G.run.waves + 1);
  if (G.st.endless) {
    // 6つずつ。にがてなものを入れやすくする
    const rate = (w) => (ws(w).ng + 1) / (ws(w).ok + ws(w).ng + 4) + Math.random() * .45;
    if (inSet < G.run.waves) G.words = Object.keys(WORDS).map((w) => [w, rate(w)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]).sort((a, b) => Object.keys(WORDS).indexOf(a) - Object.keys(WORDS).indexOf(b));
    G.words.forEach((w) => { ws(w).seen = true; });
  }
  pad();
  if (inSet === G.run.waves) return bossStart();
  G.queue = (G.run.deck && G.run.deck.length) || (L.kana ? 4 + G.wave : 5 + Math.min(G.wave, 8) * 2); G.gap = 0;
  G.golden = shuffle(Array.from({ length: G.queue }, (_, i) => i + 1)).slice(0, (Math.random() < .55 ? 1 : 0) + G.mods.gold);
  // はじめて会った疑問詞は、2まい ゆびさしで いっしょに答えてから ひとりで
  G.tutorial = G.wave === 1 && G.run.kind === 'step' ? G.back.length : 0;
  G.paused = false;
  banner(G.run.kind === 'osarai' ? 'おさらい スタート！' : G.run.kind === 'drill' ? 'なかよし れんしゅう！' : G.st.endless ? `ウェーブ ${G.wave}` : `ウェーブ ${G.wave} / ${G.run.waves}`);
  if (!G.tutorial) setStrip(L.kana ? '<small>カードに あう モンスターを タップ！<br>カードを おすと、もう1かい きけるよ</small>' : '<small>カードの答えに合う 疑問詞をタップ！ 同じなかまは まとめて はらえるよ</small>');
  hud();
}
function pad() {
  const p = $('pad'); p.className = 'pad n' + G.words.length; p.innerHTML = '';
  G.words.forEach((w) => {
    const b = document.createElement('button'), W = WORDS[w];
    b.className = 'wbtn'; b.dataset.w = w; b.style.setProperty('--c', W.c);
    const hint = save.opt.hint === 'on' || (save.opt.hint === 'auto' && (ws(w).ok < 15 || (L.kana && G.help.has(w))));
    b.innerHTML = `${mon(w)}<span>${W.en}${`<small ${hint ? '' : 'hidden'}>${W.ja}</small>`}</span>`;
    b.onpointerdown = (e) => { e.preventDefault(); tap(w); };
    b.onclick = (e) => { if (e.detail === 0) tap(w); }; // キーボード
    p.append(b);
  });
}
const btn = (w) => $('pad').querySelector(`[data-w=${w}]`);

/** にがて・出番の少ない疑問詞を多めに、同じ問題は続けて出さない */
function pick(words, avoid = []) {
  const wt = words.map((w) => { const s = ws(w); return 1 + 2.5 * (s.ng / (s.ok + s.ng + 4)) + (s.ok < 10 ? .5 : 0); });
  // いま おぼえている疑問詞は、全体の半分近くに
  if (G && G.run.focus.length) { const F = G.run.focus, base = words.reduce((a, w, i) => a + (F.includes(w) ? 0 : wt[i]), 0), hit = words.filter((w) => F.includes(w)).length; if (base && hit) words.forEach((w, i) => { if (F.includes(w)) wt[i] = Math.max(wt[i], base * .85 / hit); }); }
  let r = Math.random() * wt.reduce((a, b) => a + b, 0), w = words[0];
  for (let i = 0; i < words.length; i++) { r -= wt[i]; if (r <= 0) { w = words[i]; break; } }
  let pool = L.bank.filter((q) => q.w === w && (!q.hard || G.st.id >= 3) && !avoid.includes(q.id));
  const freshPool = pool.filter((q) => !save.recent.includes(q.id));
  if (freshPool.length) pool = freshPool;
  // 全部さいきん出したものなら、いちばん前に出したものにする
  else pool.sort((a, b) => save.recent.indexOf(a.id) - save.recent.indexOf(b.id)).splice(2);
  const q = pool[rnd(pool.length)];
  save.recent = [...save.recent.filter((i) => i !== q.id), q.id].slice(-60);
  return q;
}
const asks = () => G.run.ask || G.words;
function spawn() {
  const laneTop = Array.from({ length: G.lanes }, (_, l) => Math.min(1e4, ...G.foes.filter((f) => f.lane === l).map((f) => f.y)));
  const free = laneTop.map((y, l) => [y, l]).filter(([y]) => y > 14);
  if (!free.length) return false;
  const lane = shuffle(free).sort((a, b) => b[0] - a[0])[0][1];
  const on = [...new Set(G.foes.map((f) => f.q.w))];
  // まちがえた疑問詞は、2まい あとと 5まい あとに べつの問題で また出る
  const bi = G.back.findIndex((b) => b.n <= G.count && asks().includes(b.w)), back = bi >= 0 ? G.back.splice(bi, 1)[0].w : null; G.count++;
  const q = pick(back ? [back] : on.length && Math.random() < .35 ? [on[rnd(on.length)]] : asks(), G.foes.map((f) => f.q.id));
  const n = G.queue--;
  const kind = G.golden.includes(n) ? 'gold' : G.hearts < 3 && Math.random() < .07 ? 'heart' : 'normal';
  const node = el('foe ' + kind, `${fog(kind)}<div class="card">${face(q)}</div>`);
  if (L.kana) node.onpointerdown = (e) => { e.preventDefault(); if (!G || G.paused) return; Snd.unlock(); reveal(f); Snd.say(q.a); };
  node.style.width = G.lw + 'px'; $('foes').append(node);
  const f = { q, kind, lane, node, p: 0, h: node.offsetHeight, missed: false, age: 0 };
  G.foes.push(f); place(f); if (L.wait) hud();
  return true;
}
/** やさしい：カードの日本語を見せる */
function reveal(f) { const e = f.node.querySelector('.shut'); if (e) e.classList.remove('shut'); }
function place(f) {
  f.node.style.width = G.lw + 'px';
  f.y = -f.h * .8 + f.p * (G.H - f.h * .2);
  f.node.style.transform = `translate(${f.lane * G.lw}px,${f.y}px)`;
}
function crossing() {
  if (L.wait) return 5;
  if (L.kana) return Math.max(16, { slow: 48, normal: 34, fast: 22 }[save.opt.speed] * .95 ** (G.wave - 1) * G.mods.slow * G.adapt);
  const base = { slow: 27, normal: 19, fast: 12.5 }[save.opt.speed];
  return Math.max(6.5, base * .94 ** (Math.min(G.wave, 14) - 1) * G.mods.slow * G.adapt);
}
function loop(now) {
  if (!G) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  raf = requestAnimationFrame(loop);
  drawFx(dt);
  if (G.paused || G.read) return;
  if (G.lock > 0 && (G.lock -= dt) <= 0) $('pad').classList.remove('lock');
  if (G.boss) return bossTick(dt);
  if (G.feverT > 0) { G.feverT -= dt; if (G.feverT <= 0) { G.fever = 0; Snd.tempo(1); } hud(); }
  const T = crossing(), teach = G.tutorial > 0 && G.foes.length && G.foes[0].p > (L.wait ? .3 : .42);
  G.gap -= dt;
  if (G.queue > 0 && G.foes.length < L.max && (G.gap <= 0 || !G.foes.length) && !(G.tutorial && G.foes.length)) { if (spawn()) G.gap = L.wait ? 2.5 : T / 5.2; }
  if (teach) {
    const q = G.foes[0].q;
    if (!G.taught) { G.taught = G.foes[0].read = true; btn(q.w).classList.add('point'); setStrip(L.kana ? `「${q.aj}」は ${CLUES_EASY[q.w]} だね<small><b>${WORDS[q.w].en}（${WORDS[q.w].ja}）</b>を タップ！</small>` : `「${q.e} ${q.a}」は <b>${WORDS[q.w].en}</b> の答え<small>${CLUES[q.w]}を 答えているよ。${WORDS[q.w].en} をタップ！</small>`, 0, WORDS[q.w].c); Snd.say(q.a); }
  } else G.foes.forEach((f) => { f.age += dt; f.p = L.wait ? Math.min(.72, f.p + dt / T) : f.p + dt / T; if (f.age > 7) reveal(f); place(f); });
  let front = null;
  G.foes.forEach((f) => { if (!front || f.p > front.p) front = f; });
  G.foes.forEach((f) => f.node.classList.toggle('front', f === front && f.p > (L.kana ? .3 : .6)));
  // 読むのがゆっくりな子のために、先頭のカードの答えを自動で読む
  if (L.kana && front && !front.read && front.p > .12 && !Snd.busy()) { front.read = true; Snd.say(front.q.a); }
  if (front && front.p >= 1) reach(front);
  if (G && !G.paused && !G.queue && !G.foes.length) waveEnd();
}
/* ── 答える ── */
function addEgg(n) { save.egg += n; while (save.egg >= EGG_NEED) { save.egg -= EGG_NEED; save.eggs++; G.newEggs++; shout('たまごゲット！🥚'); } }
function record(q, ok) {
  const s = ws(q.w), t = (G.tally[q.w] = G.tally[q.w] || { ok: 0, ng: 0 });
  s.rec = [...(s.rec || []), ok ? 1 : 0].slice(-10); t[ok ? 'ok' : 'ng']++;
  if (!ok && !G.boss) G.back.unshift({ w: q.w, n: G.count + 2 }, { w: q.w, n: G.count + 5 });
  if (ok) {
    // その日に3回合ったら「答えられた日」を1日ふやす
    if (s.day !== dayNo()) { s.day = dayNo(); s.dn = 0; }
    if (++s.dn === 3) s.days = (s.days || 0) + 1;
    s.ok++; G.ok++; G.adapt = Math.max(.82, G.adapt - .008);
    addEgg(G.mods.egg);
    const m = mission();
    if (m.w === q.w && m.n < MISSION_NEED && ++m.n === MISSION_NEED) { save.eggs++; G.newEggs++; shout('ミッションクリア！🥚'); }
  } else {
    s.ng++; G.ng++; G.adapt = Math.min(1.45, G.adapt + .07); G.missed.set(q.id, q);
    xp('reportWrong', { question: `____${q.q.slice(WORDS[q.w].en.length)} - ${q.a}`, correct: WORDS[q.w].en, playerAnswer: '' });
  }
  if (!ok) G.help.add(q.w);
  xp('reportAnswer', { item: 'wh:' + q.w, correct: ok });
}
const explain = (q) => (L.kana ? `「${q.aj}」は ${CLUES_EASY[q.w]} だから<br><b>${WORDS[q.w].en}（${WORDS[q.w].ja}）</b>` : `「${q.a}」は ${CLUES[q.w]} だから <b>${WORDS[q.w].en}</b><small>${q.ja}</small>`);
function tap(w) {
  if (!G || G.paused || G.read || G.lock > 0) return;
  Snd.unlock();
  if (G.boss) return bossAnswer(w, w);
  const vis = G.foes.filter((f) => f.p > .04).sort((a, b) => b.p - a.p);
  if (!vis.length) return;
  const hits = vis.filter((f) => f.q.w === w);
  if (hits.length) return clear(hits, w);
  const f = vis[0];
  again($('field'), 'shake'); Snd.fx('ng'); G.combo = 0; G.fever = G.feverT > 0 ? G.fever : Math.max(0, G.fever - .25);
  if (!G.tutorial && !L.wait) f.p = Math.min(.93, f.p + (L.kana ? .04 : .1));
  reveal(f); f.read = true;
  if (!f.missed) { f.missed = true; record(f.q, false); }
  setStrip(explain(f.q), 1, WORDS[f.q.w].c); tell(f.q.w);
  Snd.say(f.q.a);
  hud();
  if (!L.wait) hold();
}
function tell(w) {
  const b = btn(w); if (!b) return;
  again(b, 'tell'); const s = b.querySelector('small'); if (s) s.hidden = false;
  $('pad').classList.add('lock'); G.lock = L.wait ? 1.3 : .7;
  setTimeout(() => b.classList.remove('tell'), 2000);
}
function clear(hits, w) {
  const n = hits.length, W = WORDS[w], q = hits[0].q;
  again(btn(w), 'hit'); setTimeout(() => btn(w) && btn(w).classList.remove('hit'), 400);
  document.querySelectorAll('.point').forEach((b) => b.classList.remove('point'));
  if (G.tutorial) { G.tutorial--; G.taught = false; if (!G.tutorial) { save.intro = true; } }
  G.combo += n; G.maxCombo = Math.max(G.maxCombo, G.combo);
  G.score += 100 * n * n * (1 + Math.min(G.combo, 30) / 10) * (G.feverT > 0 ? 2 : 1) * G.mods.score;
  if (G.feverT <= 0) G.fever += .07 * n * G.mods.fever;
  hits.forEach((f, i) => {
    if (!f.missed) record(f.q, true);
    burst(f.lane * G.lw + G.lw / 2, f.y + f.h / 2, W.c, btn(w), i);
    if (f.kind === 'gold') { G.score += 1000 * G.mods.score; G.fever = Math.max(G.fever, 1); setTimeout(() => shout('ゴールド！+1000'), 250); }
    if (f.kind === 'heart') { G.hearts = Math.min(G.maxHearts, G.hearts + 1); setTimeout(() => shout('ハート回復！'), 250); }
    f.node.classList.add('out'); setTimeout(() => f.node.remove(), 240);
  });
  G.foes = G.foes.filter((f) => !hits.includes(f));
  Snd.fx('hit', Math.min(G.combo, 14));
  setStrip(said(q), 0, W.c);
  Snd.say(q.q, q.a);
  if (n >= 2) shout(`${n}れんぱつ！`); else if (G.combo % 10 === 0) shout(`${G.combo}コンボ！`);
  if (G.feverT <= 0 && G.fever >= 1) { G.feverT = 7; Snd.tempo(1.25); Snd.fx('fever'); banner('フィーバー！'); }
  hud();
}
function reach(f) {
  G.foes = G.foes.filter((x) => x !== f); f.node.remove();
  if (!f.missed) record(f.q, false); else G.missed.set(f.q.id, f.q);
  G.combo = 0; setStrip(explain(f.q), 1, WORDS[f.q.w].c); tell(f.q.w); Snd.say(f.q.q, f.q.a);
  G.foes.forEach((x) => { x.p = Math.max(0, x.p - .22); place(x); });
  const dead = damage(); hold(dead ? () => finish(false) : null);
}
/** ハートが なくなったら true（終わるのは 解説を 読んでから） */
function damage() {
  if (L.wait || G.soft) return false;
  again($('field'), 'shake'); Snd.fx('hurt');
  if (G.shield) { G.shield--; shout('バリア！'); hud(); return false; }
  G.hearts--; G.hurt++; hud();
  return G.hearts <= 0;
}
$('bombBtn').onclick = () => {
  if (!G || G.paused || G.read || !G.bombs || !G.foes.length) return;
  G.bombs--; Snd.fx('boom'); shout('ドカーン！');
  G.foes.forEach((f, i) => { burst(f.lane * G.lw + G.lw / 2, f.y + f.h / 2, '#ffd23f', null, i); f.node.classList.add('out'); setTimeout(() => f.node.remove(), 240); });
  G.foes = []; hud();
};
function waveEnd() {
  G.paused = true; Snd.fx('pow'); const g = G;
  setTimeout(() => { if (G === g) { if (g.soft) finish(true); else choosePower(); } }, 900);
}
function choosePower() {
  const keys = shuffle(powerKeys().filter((k) => !(k === 'heart' && G.hearts >= 5))).slice(0, 3);
  // ピンチのときは必ずハートを選べる
  if (!L.wait && G.hearts === 1 && !keys.includes('heart')) keys[0] = 'heart';
  modal(`<h2>ウェーブ ${G.wave} クリア！</h2><p>パワーを 1つ えらぼう</p><div class="pow">${keys.map((k) => `<button data-p="${k}"><span>${POWERS[k][0]}</span><b>${POWERS[k][1]}</b>${POWERS[k][2]}</button>`).join('')}</div>`);
  $('sheet').querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { POWERS[b.dataset.p][3](); Snd.fx('pow'); closeModal(); persist(); nextWave(); }; });
}

/* ───────── ボス「モヤキング」と、まちがえた問題のおさらい ───────── */
function bossStart() {
  G.bossN++; const hp = Math.min(8, 4 + G.bossN);
  G.boss = { hp, max: hp, n: 0, wait: true, redo: [] };
  G.feverT = 0; G.fever = 0; Snd.tempo(1.15);
  $('boss').hidden = false; banner('モヤキング あらわる！'); setStrip(J('<small>質問に答えて モヤキングを たおそう</small>', '<small>もんだいに こたえて モヤキングを たおそう</small>'));
  hud(); G.paused = false; bossDraw(null);
  const g = G; setTimeout(() => { if (G === g) bossAsk(); }, 1500);
}
function bossDraw(inner) {
  const b = G.boss;
  $('boss').innerHTML = (b.review ? '' : `<div class="king">${fog('king')}</div><div class="hp">${Array.from({ length: b.max }, (_, i) => `<i class="${i < b.hp ? '' : 'off'}"></i>`).join('')}</div>`) + (inner || '');
}
function bossAsk() {
  const b = G.boss;
  b.q = b.review ? b.list[b.n] : (b.redo.length && b.n % 3 === 2 ? b.redo.shift() : pick(asks(), G.used));
  G.used = [...G.used, b.q.id].slice(-6);
  b.type = !b.review && b.n % 2 ? 'listen' : 'fill'; b.n++; b.done = false; b.t = b.limit = { slow: 25, normal: 16, fast: 10 }[save.opt.speed] * (L.kana ? 2 : 1);
  const q = b.q, rest = q.q.slice(WORDS[q.w].en.length);
  if (b.type === 'fill') {
    pad();
    bossDraw(`<div class="ask">${b.review ? `<p>おさらい ${b.n} / ${b.list.length}</p>` : ''}${L.wait ? `${half(q, true)}<span class="an">${q.e} ${q.aj}</span><small>${q.a}</small>` : `<span class="bl">?</span>${rest}<span class="an">${q.e} ${q.a}</span>${L.kana ? `<small>${q.qj.replace('_', '？')} － ${q.aj}</small>` : ''}`}</div>${b.review || L.wait ? '' : '<div class="time"><i></i></div>'}`);
    Snd.say(q.a);
  } else {
    const others = shuffle(G.words.filter((w) => w !== q.w)).slice(0, 2).map((w) => { const l = L.bank.filter((x) => x.w === w && (!x.hard || G.st.id >= 3)); return l[rnd(l.length)]; });
    const p = $('pad'); p.className = 'pad ans' + (others.length < 2 ? ' two' : ''); p.innerHTML = '';
    shuffle([q, ...others]).forEach((o) => {
      const a = document.createElement('button'); a.className = 'abtn'; a.dataset.id = o.id; a.innerHTML = face(o, true);
      a.onpointerdown = (e) => { e.preventDefault(); bossAnswer(o.w, o.id); }; a.onclick = (e) => { if (e.detail === 0) bossAnswer(o.w, o.id); };
      p.append(a);
    });
    const mute = !Snd.opt.voice, qtext = L.wait ? half(q) : L.kana ? `${mark(q)}<small>${half(q)}</small>` : q.q;
    bossDraw(`<div class="ask"><p>${J('よく聞いて、合う答えをタップ', 'よく きいて、あう こたえを タップ')}</p><span id="qtext">${L.kana || mute ? qtext : '👂 …'}</span> <button id="rehear">🔊 ${J('聞', 'き')}く</button></div>${L.wait ? '' : '<div class="time"><i></i></div>'}`);
    $('rehear').onclick = () => Snd.say(q.q);
    Snd.say(q.q);
  }
  b.wait = false;
}
function bossTick(dt) {
  const b = G.boss;
  if (b.wait || b.done || b.review) return;
  if (L.wait) return;
  b.t -= dt; const bar = $('boss').querySelector('.time i'); if (bar) bar.style.transform = `scaleX(${Math.max(0, b.t / b.limit)})`;
  // 聞き取れなかったときのために、少したったら文字も出す
  if (!L.kana && b.type === 'listen' && b.t < b.limit * .62 && $('qtext') && $('qtext').textContent !== b.q.q) $('qtext').textContent = b.q.q;
  if (b.t <= 0) bossAnswer(null, null);
}
function bossAnswer(w, tag) {
  const b = G.boss; if (!b || b.wait || b.done || G.paused) return;
  b.done = true; const q = b.q, ok = w === q.w, g = G; let dead = false;
  if (!b.review || ok) record(q, ok);
  setStrip(ok ? said(q) : explain(q), !ok, WORDS[q.w].c);
  const bl = $('boss').querySelector('.bl'); if (bl) { bl.textContent = WORDS[q.w].en; bl.style.color = WORDS[q.w].c; }
  if ($('qtext') && !L.kana) $('qtext').textContent = q.q;
  $('pad').querySelectorAll('.abtn').forEach((a) => { if (+a.dataset.id === q.id) a.classList.add('ok'); else if (+a.dataset.id === tag) a.classList.add('no'); });
  Snd.say(q.q, q.a);
  if (ok) {
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); Snd.fx('hit', 6);
    if (btn(w)) again(btn(w), 'hit');
    if (!b.review) {
      b.hp--; G.score += 500 * G.mods.score * (1 + (L.wait ? .5 : b.t / b.limit));
      $('boss').querySelectorAll('.hp i').forEach((x, i) => x.classList.toggle('off', i >= b.hp));
      again($('boss').querySelector('.king'), 'ouch'); burst(G.W / 2, G.H * .28, WORDS[w].c, btn(w), 0);
    }
  } else {
    G.combo = 0; if (btn(q.w)) { again(btn(q.w), 'tell'); const s = btn(q.w).querySelector('small'); if (s) s.hidden = false; }
    if (b.review) b.list.push(q); else { b.redo.push(q); dead = damage(); }
  }
  hud();
  const go = () => {
    if (G !== g || G.boss !== b) return;
    if (dead) return finish(false);
    const next = () => {
      if (G !== g || G.boss !== b) return;
      if (G.paused) return setTimeout(next, 300);
      if (b.review) return b.n < b.list.length ? bossAsk() : reviewDone();
      if (b.hp > 0) return bossAsk();
      bossDown();
    };
    next();
  };
  if (ok) setTimeout(go, 1900); else hold(go);
}
function bossDown() {
  Snd.fx('boom'); const g = G; g.paused = true; g.boss.wait = true;
  for (let i = 0; i < 6; i++) setTimeout(() => G === g && burst(G.W * (.25 + Math.random() * .5), G.H * (.12 + Math.random() * .3), ['#ffd23f', '#ff6b5e', '#3d8bfd'][i % 3], null, 0), i * 110);
  $('boss').querySelector('.king').style.visibility = 'hidden'; banner('モヤキングを たおした！');
  setTimeout(() => { if (G !== g) return; if (g.st.endless) { Snd.tempo(1); choosePower(); } else finish(true); }, 1700);
}

/* ───────── 結果 ───────── */
function report() {
  if (G.sent || !G.ok || G.ok + G.ng < 3) return;
  G.sent = true;
  xp('reportGame', { score: G.ok * 10, correct: G.ok, total: G.ok + G.ng, maxCombo: G.maxCombo, grade: (!G.st.id ? (G.run.kind === 'mix' ? 'mix' : 'review') : (L === LEVELS.normal ? 'stage' : lvKey + '-') + G.st.id), durationSeconds: Math.round((Date.now() - G.t0) / 1000) });
}
/** 星の数：はじめて は まちがいの数、ほかは うけたダメージ */
const starsNow = () => { const n = L.wait ? Math.ceil(G.ng / 3) : G.hurt; return n === 0 ? 3 : n <= 2 ? 2 : 1; };
function finish(win) {
  G.paused = true; Snd.music(false); Snd.stop(); Snd.fx(win ? 'win' : 'lose');
  const s = G.st, R = G.run, P = prog(), n = s.id ? stepsOf(s).length : 1;
  G.score = Math.round(G.score); G.win = win; G.best = false; G.weak = []; G.next = null;
  if (R.kind === 'osarai') {
    // よく答えられたら つぎは もっと あとに、まちがいが多ければ あした また会う
    R.own.forEach((w) => { const t = G.tally[w] || { ok: 0, ng: 1 }, x = ws(w); x.box = t.ok / (t.ok + t.ng) >= .75 ? Math.min(GAP.length - 1, (x.box || 0) + 1) : 0; x.due = dayNo() + GAP[x.box]; });
    addEgg(8);
  } else if (R.kind !== 'mix') {
    const r = (P[s.id] = P[s.id] || {}), last = R.step === n - 1;
    if (R.kind === 'step') { G.best = G.score > (r.best || 0); r.best = Math.max(r.best || 0, G.score); if (win && last) r.stars = Math.max(r.stars || 0, starsNow()); }
    if (win && s.endless) r.clear = true;
    else if (win) {
      G.weak = R.own.filter((w) => heartsOf(w) < HEART_OK);
      if (R.kind === 'drill') r.tries = (r.tries || 0) + 1;
      const was = r.clear || (r.step || 0) > R.step;
      // ♥3つで つぎへ。れんしゅうを3回しても とどかないときは先へ進め、あしたの おさらいで また会う
      if (!was && (!G.weak.length || r.tries >= TRY_MAX)) {
        G.mercy = G.weak.length > 0; G.weak.forEach((w) => { ws(w).box = 0; ws(w).due = dayNo() + 1; });
        r.step = R.step + 1; r.tries = 0; G.passed = true; if (last) r.clear = true;
      }
      if (r.clear || (r.step || 0) > R.step) G.next = !last ? [s.id, R.step + 1] : s.id < L.stages.length ? [s.id + 1] : null;
    }
  }
  // 最後のステージまで来たら次のレベルへ、むずかしそうなら やさしいレベルへ さそう
  G.upTo = win && s.id === L.stages.length && (s.endless || (P[s.id] || {}).clear) ? L.next : null; G.downTo = !win && !s.endless ? L.prev : null;
  report(); persist();
  G.ups = Object.keys(G.okBefore).filter((w) => lvOf(ws(w).ok) > lvOf(G.okBefore[w]));
  if (save.eggs > 0) hatch(0); else result();
}
const eggSvg = (n) => `<svg viewBox="0 0 100 116"><path d="M50 6C24 6 10 46 10 70a40 40 0 0 0 80 0C90 46 76 6 50 6z" fill="#fff8e0" ${S}/><circle cx="34" cy="50" r="8" fill="#ff8fa8"/><circle cx="66" cy="38" r="6" fill="#7fc8f0"/><circle cx="62" cy="80" r="10" fill="#ffd23f"/><circle cx="30" cy="84" r="5" fill="#8fd48a"/>${n > 0 ? `<path d="M12 62l13-9l9 12l12-13l9 14" fill="none" ${S}/>` : ''}${n > 1 ? `<path d="M55 66l11-12l9 12l13-8" fill="none" ${S}/>` : ''}</svg>`;
function hatch(n) {
  // まだ持っていない色ちがいから1つ（きんは出にくい）
  const pool = Object.keys(WORDS).filter((w) => ws(w).seen).flatMap((w) => [1, 2, 3].filter((c) => !(save.colors[w] || []).includes(c)).flatMap((c) => Array(c === 3 ? 1 : 4).fill([w, c])));
  if (!pool.length) return result();
  if (n < 3) {
    modal(`<h2>たまごが 生まれそう！</h2><p>${n === 0 ? 'たまごを タップしてね' : 'もうすこし！'}</p><div class="egg c${n}"><button id="egg" aria-label="たまごを わる">${eggSvg(n)}</button></div>`);
    $('egg').onclick = () => { Snd.fx('crack'); hatch(n + 1); };
    return;
  }
  const [w, c] = pool[rnd(pool.length)];
  save.eggs--; save.colors[w] = [...(save.colors[w] || []), c]; save.equip[w] = c; persist(); Snd.fx('win'); Snd.say(WORDS[w].en + '?');
  modal(`<h2>${c === 3 ? 'レア！ ' : ''}${COLORS[c].name}の ${WORDS[w].en}</h2><div class="born">${mon(w)}</div><p>「${WORDS[w].ja}」の なかまが 新しい色になったよ</p><button class="big" id="ok">やったー！</button>`);
  $('ok').onclick = () => { Snd.fx('tap'); if (save.eggs > 0) hatch(0); else result(); };
}
function result() {
  const s = G.st, R = G.run, osa = R.kind === 'osarai', soft = !!R.soft, mix = R.kind === 'mix', r = prog()[s.id] || {}, miss = [...G.missed.values()], left = Math.ceil(EGG_NEED - save.egg), total = G.ok + G.ng;
  const again1 = `もう1${J('回', 'かい')}`, hold = G.win && s.id && !G.next && G.weak.length;
  const nx = G.next && L.stages.find((x) => x.id === G.next[0]), add = nx ? stepsOf(nx)[G.next[1] === undefined ? stepNow(nx) : G.next[1]].add : [], stop = nx && tomorrow(nx, G.next[1] === undefined ? stepNow(nx) : G.next[1]);
  const days = (w) => { const d = ws(w).due - dayNo(); return d === 1 ? J('明日', 'あした') : J(`${d}日後`, d === 3 ? '3か あと' : `${d}にち あと`); };
  const title = osa ? 'おさらい できた！' : hold ? 'あと すこしで なかよし！' : G.mercy ? 'さいごまで がんばったね！' : R.kind === 'drill' ? 'なかよしに なったよ！' : G.win ? `${s.name} ${nx && nx.id === s.id ? `${R.step + 1} / ${stepsOf(s).length} ` : ''}クリア！` : s.endless ? `ウェーブ ${G.wave} まで 行けた！` : 'おしい！ もうすこし！';
  const pals = s.endless ? [] : R.own;
  modal(`<h2>${title}</h2>
    ${G.win && !soft ? `<div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= starsNow() ? '' : 'off'}">⭐</span>`).join('')}</div>` : ''}
    ${soft ? '' : `<div class="sc">${G.score.toLocaleString()}</div>`}
    <p>${soft || mix ? '' : (G.best ? J('🎉 自己ベスト！', '🎉 ベスト こうしん！') : `ベスト ${(r.best || 0).toLocaleString()}`) + '　'}${J('正解', 'せいかい')} ${G.ok} / ${total}　${J('最高', 'さいこう')} ${G.maxCombo}コンボ</p>
    ${pals.length ? `<div class="pals${pals.length > 3 ? ' many' : ''}">${pals.map((w) => { const h = heartsOf(w); return `<div class="${h > (G.hb[w] || 0) ? 'grow' : ''}"><span>${mon(w)}</span><b style="--c:${WORDS[w].c}">${WORDS[w].en}</b>${heartRow(h)}${osa ? `<small>つぎは<br>${days(w)}</small>` : ''}</div>`; }).join('')}</div>` : ''}
    ${hold ? '<p>♥が 3つに なると つぎへ すすめるよ</p>' : G.mercy ? `<p>${G.weak.map((w) => WORDS[w].en).join('・')} は、あしたの おさらいで また 会おう</p>` : stop ? `<p>${J('今日', 'きょう')}の あたらしい なかまは ここまで。<br>${add.map((w) => WORDS[w].en).join('・')} には あした ${J('会', 'あ')}えるよ</p>` : ''}
    ${G.ups.map((w) => `<div class="up">${WORDS[w].en} が レベル${lvOf(ws(w).ok)}に ${J('育', 'そだ')}った！</div>`).join('')}
    ${osa ? '<button class="big" id="toHome">ホームへ</button>' : hold ? `<button class="big" id="drill">なかよし れんしゅう<small>${G.weak.map((w) => WORDS[w].en).join('・')} を 1${J('回', 'かい')}だけ</small></button>` : mix && G.win ? '<button class="big" id="toHome">ホームへ</button>' : stop ? '<button class="big" id="matome">まとめバトルで あそぶ</button>' : nx ? `<button class="big" id="next">つぎへ${add.length ? `<small>${J('新', 'あたら')}しい なかま ${add.map((w) => WORDS[w].en).join('・')}</small>` : `<small>${nx.name}</small>`}</button>` : G.upTo ? `<button class="big" id="lvup">${LEVELS[G.upTo].icon}「${LEVELS[G.upTo].name}」に ちょうせん！</button>` : `<button class="big" id="retry">${again1}！</button>`}
    ${G.downTo ? `<button class="sub" id="lvdown">${LEVELS[G.downTo].icon}「${LEVELS[G.downTo].name}」レベルで れんしゅう</button>` : ''}
    ${miss.length ? `<button class="sub" id="review">まちがえた ${miss.length}${J('問を', 'もんを')} おさらい</button>` : ''}
    <p style="margin-top:10px">🥚 あと ${Math.max(1, left)}${J('回 正解', 'かい せいかい')}で つぎの たまご</p>
    ${miss.length ? `<ul class="miss">${miss.map((q) => `<li><span>${mark(q)}<br>${q.e} ${q.a}<small>${q.ja}</small></span><button data-say="${q.id}" aria-label="聞く">🔊</button></li>`).join('')}</ul>` : ''}
    ${osa || (mix && G.win) ? '' : `<div class="row">${hold || nx || G.upTo ? `<button class="sub" id="retry">${again1}</button>` : ''}<button class="sub" id="toHome">ホーム</button></div>`}`);
  $('sheet').querySelectorAll('[data-say]').forEach((b) => { const q = ALL_Q.get(+b.dataset.say); b.onclick = () => Snd.say(q.q, q.a); });
  [['lvup', G.upTo], ['lvdown', G.downTo]].forEach(([id, k]) => { if ($(id)) $(id).onclick = () => { setLevel(k); home(); start(1); }; });
  if ($('next')) $('next').onclick = () => start(...G.next);
  if ($('drill')) $('drill').onclick = () => start(s.id, R.step, G.weak);
  if ($('matome')) $('matome').onclick = matome;
  if ($('retry')) $('retry').onclick = () => (mix ? matome() : start(s.id, R.step));
  $('toHome').onclick = home;
  if ($('review')) $('review').onclick = () => review(miss);
}
function review(list) {
  closeModal(); G.foes = []; $('foes').innerHTML = ''; G.hearts = Math.max(1, G.hearts); G.lock = 0; $('pad').classList.remove('lock');
  // 紛らわしい語も並ぶよう、ボタンは6つまで
  const need = [...new Set(list.map((q) => q.w))];
  G.words = [...need, ...shuffle((G.st.endless ? G.st.words : G.run.words).filter((w) => !need.includes(w)))].slice(0, Math.max(need.length, G.st.endless ? 6 : G.run.words.length)).slice(0, 6)
    .sort((a, b) => Object.keys(WORDS).indexOf(a) - Object.keys(WORDS).indexOf(b));
  G.boss = { review: true, list: list.filter((q) => G.words.includes(q.w)), n: 0 }; G.paused = false; G.feverT = 0;
  $('boss').hidden = false; setStrip(J('<small>時間は 気にしなくて だいじょうぶ</small>', '<small>ゆっくりで だいじょうぶ</small>')); hud(); bossAsk();
}
function reviewDone() {
  G.boss.wait = true; G.paused = true; persist(); Snd.fx('win');
  const id = G.st.id, R = G.run, weak = R.own.filter((w) => heartsOf(w) < HEART_OK), hold = id && !G.next && G.win && weak.length;
  modal(`<h2>おさらい できた！</h2><p>まちがえた問題も 答えられたね</p>${hold ? '<button class="big" id="drill">なかよし れんしゅう</button>' : id && G.next ? '<button class="big" id="next">つぎへ</button>' : id && G.next === null ? '<button class="big" id="retry">もう1かい！</button>' : ''}<button class="sub" id="toHome">ホーム</button>`);
  if ($('drill')) $('drill').onclick = () => start(id, R.step, weak); if ($('next')) $('next').onclick = () => start(...G.next); if ($('retry')) $('retry').onclick = () => start(id, R.step); $('toHome').onclick = home;
}

/* ───────── ひとやすみ ───────── */
function pause() {
  if (!G || G.paused || !$('modal').hidden) return;
  G.paused = true; Snd.stop(); Snd.music(false);
  const portal = window.parent === window ? '<a class="sub portal-btn" id="toPortal" href="https://wise-englishclub.com/">🏠 学習ホームに もどる</a>' : '';
  modal(`<h2>ひとやすみ</h2><p>やめても、おぼえた ことばは のこるよ</p><button class="big" id="resume">つづける</button><button class="sub" id="quit">やめて ゲームの ホームへ</button>${portal}`);
  $('resume').onclick = () => { Snd.unlock(); closeModal(); G.paused = false; Snd.music(true); };
  $('quit').onclick = () => { report(); persist(); home(); };
  if ($('toPortal')) $('toPortal').onclick = () => { report(); persist(); };
}
$('pauseBtn').onclick = pause;
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); pause(); } });
window.addEventListener('pagehide', persist);
document.addEventListener('keydown', (e) => {
  if (!G || $('play').hidden || !$('modal').hidden) return;
  if (e.key === 'Escape') return pause();
  if (G.read) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) $('nextQ').click(); } return; }
  const b = $('pad').children[+e.key - 1]; if (b) (b.dataset.w ? tap(b.dataset.w) : bossAnswer(ALL_Q.get(+b.dataset.id).w, +b.dataset.id));
});

/* ───────── キラキラ ───────── */
let parts = [];
function burst(x, y, c, from, i) {
  if (calm) return;
  if (from) { const a = from.getBoundingClientRect(), f = $('field').getBoundingClientRect(); parts.push({ beam: 1, x: a.left + a.width / 2 - f.left, y: Math.min(G.H, a.top - f.top), tx: x, ty: y, c, t: .2 }); }
  for (let k = 0; k < (i > 3 ? 8 : 16); k++) { const a = Math.random() * 6.3, v = 90 + Math.random() * 230; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, c: k % 3 ? c : '#fff', r: 4 + Math.random() * 6, t: .6 }); }
  if (parts.length > 260) parts = parts.slice(-260);
}
function drawFx(dt) {
  if (!parts.length && !drawFx.dirty) return;
  const g = $('fx').getContext('2d'); g.clearRect(0, 0, G.W, G.H); drawFx.dirty = parts.length > 0;
  parts = parts.filter((p) => (p.t -= dt) > 0);
  parts.forEach((p) => {
    if (p.beam) { g.strokeStyle = p.c; g.lineWidth = 60 * p.t; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.tx, p.ty); g.stroke(); return; }
    p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.t * 3); g.beginPath(); g.arc(p.x, p.y, p.r * Math.min(1, p.t * 2.5), 0, 7); g.fill(); g.globalAlpha = 1;
  });
}

/* ───────── はじまり ───────── */
document.addEventListener('pointerdown', () => Snd.unlock(), { passive: true });
$('zukanBtn').onclick = () => { Snd.fx('tap'); zukan(); };
document.querySelectorAll('[data-home]').forEach((b) => { b.onclick = home; });
if (window.parent !== window) document.querySelectorAll('.portal-link').forEach((a) => { a.style.display = 'none'; });
xp('init', 'wh-monsters');
applyOpt(); home();
{
  const s = L.stages.find((x) => x.id === +params.get('stage'));
  // 直接リンクのステージは、まだ開いていなくても遊べる（先生が授業で指定する用）
  if (s) {
    if (!isOpen(s)) { prog()[s.id - 1] = { ...(prog()[s.id - 1] || {}), clear: true }; }
    modal(`<h2>ステージ${s.id}「${s.name}」</h2><p>${s.endless ? '全部の疑問詞' : s.words.map((w) => WORDS[w].en).join(', ')}</p><button class="big" id="ok">スタート</button><button class="sub" id="toHome">ホーム</button>`);
    $('ok').onclick = () => start(s.id, params.get('step') ? Math.min(stepsOf(s).length, Math.max(1, +params.get('step') || 1)) - 1 : undefined, null, true); $('toHome').onclick = home;
  }
}
