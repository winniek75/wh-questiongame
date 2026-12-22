/* ギモンスターズ 本体
 * 答えのカードを持って近づく「モヤモヤ」を、合う疑問詞のモンスターで はらう。
 * ウェーブの間にパワーアップを1つ選び、最後はボス。正解の回数でモンスターが育ち、たまごから色ちがいが出る。
 * URL: ?stage=1〜7 で直接開始、?open=1 で全ステージを開ける（授業用） */
const $ = (id) => document.getElementById(id);
const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── 保存（生徒ごと） ───────── */
const EGG_NEED = 40, MISSION_NEED = 8, WAVES = 4;
const pid = (() => { try { return localStorage.getItem('wise_xp_player_id') || 'guest'; } catch (e) { return 'guest'; } })();
const KEY = 'gimon::' + pid;
const save = (() => {
  const d = { stages: {}, words: {}, colors: {}, equip: {}, egg: 0, eggs: 0, recent: [], intro: false, mission: null, opt: { speed: 'normal', hint: 'auto', sound: 'all' } };
  try {
    let raw = localStorage.getItem(KEY);
    // 名前が決まる前に遊んだ分は、最初に決まった人へ引きつぐ
    if (!raw && pid !== 'guest') { raw = localStorage.getItem('gimon::guest'); if (raw) localStorage.removeItem('gimon::guest'); }
    const s = JSON.parse(raw || '{}');
    return { ...d, ...s, opt: { ...d.opt, ...(s.opt || {}) } };
  } catch (e) { return d; }
})();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 保存できない端末でも遊べる */ } };
const ws = (w) => (save.words[w] = save.words[w] || { ok: 0, ng: 0, seen: false });
const lvOf = (ok) => (ok >= 50 ? 3 : ok >= 15 ? 2 : 1);
const mon = (w) => buddy(w, save.equip[w] || 0, lvOf(ws(w).ok));
const params = new URLSearchParams(location.search);
const allOpen = params.get('open') === '1';
const isOpen = (s) => allOpen || s.id === 1 || !!(save.stages[s.id - 1] && save.stages[s.id - 1].clear);
const xp = (fn, arg) => { try { const r = window.WiseXP && window.WiseXP[fn](arg); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 記録できなくても遊べる */ } };

/* ───────── 今日のミッション ───────── */
function mission() {
  const d = new Date(), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (!save.mission || save.mission.day !== today) {
    const seen = Object.keys(WORDS).filter((w) => ws(w).seen);
    const pool = seen.length ? seen : STAGES[0].words;
    // まちがいの割合が高いもの・回数が少ないものを選びやすくする
    const rate = (w) => (ws(w).ng + 1) / (ws(w).ok + ws(w).ng + 3) + Math.random() * .3;
    save.mission = { day: today, w: pool.reduce((a, b) => (rate(b) > rate(a) ? b : a)), n: 0 };
    persist();
  }
  return save.mission;
}

/* ───────── ホーム ───────── */
const OPTS = [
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
  G = null; Snd.stop(); Snd.music(false); closeModal(); show('home');
  const seen = Object.keys(WORDS).filter((w) => ws(w).seen);
  $('cast').innerHTML = shuffle(seen.length >= 4 ? seen : ['what', 'who', 'where', 'when']).slice(0, 4).map((w) => `<span>${mon(w)}</span>`).join('');
  const open = STAGES.filter(isOpen);
  const next = open.find((s) => !(save.stages[s.id] && save.stages[s.id].clear)) || open[open.length - 1];
  $('goBtn').innerHTML = `<span>あそぶ<small>ステージ${next.id}「${next.name}」</small></span>`;
  $('goBtn').onclick = () => start(next.id);
  const m = mission();
  $('eggGoal').innerHTML = `<b>🥚 つぎの たまご</b><br>あと ${Math.max(1, Math.ceil(EGG_NEED - save.egg))}回 正解<div class="meter"><i style="width:${save.egg / EGG_NEED * 100}%"></i></div>`;
  $('missionGoal').innerHTML = m.n >= MISSION_NEED
    ? '<b>🎯 今日のミッション</b><br>クリア！ また明日'
    : `<b>🎯 今日のミッション</b><br>${WORDS[m.w].en} を ${MISSION_NEED}回 正解 → 🥚<div class="meter"><i style="width:${m.n / MISSION_NEED * 100}%"></i></div>`;
  $('stages').innerHTML = STAGES.map((s) => {
    const r = save.stages[s.id] || {}, ok = isOpen(s);
    const right = !ok ? '🔒' : s.endless ? (r.best ? `<small>ベスト</small>${r.best.toLocaleString()}` : '')
      : `${'⭐'.repeat(r.stars || 0)}${r.best ? `<small>${r.best.toLocaleString()}</small>` : ''}`;
    return `<button class="stage${ok ? '' : ' lock'}${ok && s.endless ? ' dark' : ''}" style="--c:${s.sky}" data-stage="${s.id}" ${ok ? '' : 'disabled'}>
      <span class="no">${s.id}</span><span><strong>${s.name}</strong><em>${s.endless ? '全部の疑問詞。どこまで行ける？' : s.words.map((w) => WORDS[w].en).join(', ')}</em></span><span class="st">${right}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-stage]').forEach((b) => { b.onclick = () => start(+b.dataset.stage); });
  const own = Object.keys(WORDS).reduce((n, w) => n + (ws(w).seen ? 1 : 0) + (save.colors[w] || []).length, 0);
  $('zukanBtn').innerHTML = `<span>${mon('what')}</span>モンスター図鑑<i>${own} / 52</i>`;
  $('opts').innerHTML = OPTS.map(([k, label, list]) => `<div class="opt"><span>${label}</span>${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${save.opt[k] === v}">${t}</button>`).join('')}</div>`).join('');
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
    if (!s.seen) c.innerHTML = `<div class="pic">${buddy(w)}</div><b>？？？</b><p>ステージ${STAGES.find((x) => x.words.includes(w)).id}で 会えるよ</p>`;
    else {
      const next = s.ok < 15 ? `あと${15 - s.ok}回で かんむり` : s.ok < 50 ? `あと${50 - s.ok}回で つばさ` : '最高レベル！';
      c.innerHTML = `<div class="pic">${mon(w)}</div><b>${W.en}</b><p>${W.ja}<br>${next}</p><div class="dots">${COLORS.map((k, i) => `<button aria-label="${k.name}" aria-pressed="${(save.equip[w] || 0) === i}" ${cols.includes(i) ? '' : 'disabled'}><i style="--d:${i ? k.c : W.c}"></i></button>`).join('')}</div>`;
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

/* ───────── ゲームの進行 ───────── */
let G = null, raf = 0, last = 0;
const POWERS = {
  heart: ['❤️', 'ハート', 'ハートが 1つ ふえる', () => { G.hearts++; G.maxHearts = Math.max(G.maxHearts, G.hearts); }],
  slow: ['🐢', 'のろのろ', 'モヤモヤが おそくなる', () => { G.mods.slow *= 1.15; }],
  bomb: ['💣', 'ばくだん', '全部 ふきとばす。1回', () => { G.bombs++; }],
  shield: ['🛡️', 'バリア', 'ダメージを 1回 ふせぐ', () => { G.shield++; }],
  fever: ['🔥', 'メラメラ', 'フィーバーが たまりやすい', () => { G.mods.fever *= 1.4; }],
  score: ['💎', 'ダイヤ', 'スコアが 1.3倍', () => { G.mods.score *= 1.3; }],
  egg: ['🥚', 'たまご', 'たまごが 早く 生まれる', () => { G.mods.egg *= 1.5; }],
};
function start(id) {
  const st = STAGES.find((s) => s.id === id);
  if (!st || !isOpen(st)) return home();
  Snd.unlock(); Snd.fx('tap'); closeModal();
  const fresh = (st.endless ? [] : st.words).filter((w) => !ws(w).seen);
  const go = () => {
    G = { st, wave: 0, hearts: 3, maxHearts: 3, score: 0, combo: 0, maxCombo: 0, fever: 0, feverT: 0, foes: [], queue: 0, gap: 0, paused: true, bombs: 0, shield: 0, lock: 0,
      mods: { slow: 1, fever: 1, score: 1, egg: 1 }, adapt: 1, words: st.words, ok: 0, ng: 0, hurt: 0, missed: new Map(), used: [], boss: null, t0: Date.now(), okBefore: Object.fromEntries(st.words.map((w) => [w, ws(w).ok])), newEggs: 0, bossN: 0 };
    show('play'); setStrip(''); $('foes').innerHTML = ''; $('boss').hidden = true;
    $('scene').innerHTML = scene(st); $('field').style.setProperty('--sky', st.sky);
    fit(); hud(); Snd.tempo(1); Snd.music(true);
    Snd.preload(QUESTIONS.filter((q) => st.words.includes(q.w)).flatMap((q) => [q.q, q.a]).slice(0, 130));
    nextWave();
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  };
  if (fresh.length) intro(fresh, 0, go); else go();
}
/** はじめて会う疑問詞の紹介（意味と例文） */
function intro(list, i, done) {
  const w = list[i], W = WORDS[w], q = QUESTIONS.find((x) => x.w === w);
  ws(w).seen = true; persist();
  modal(`<p>新しい なかま ${i + 1} / ${list.length}</p><div class="pic">${buddy(w)}</div><b>${W.en}</b><div class="mean">${W.ja}</div>
    <div class="ex">${mark(q)}<br>${q.e} ${q.a}</div><p>${q.ja}</p><div class="row"><button class="sub" id="hear">🔊 もう1回</button><button class="big" id="ok">${i + 1 < list.length ? 'つぎへ' : 'スタート'}</button></div>`, 'intro');
  $('sheet').style.setProperty('--c', W.c);
  const hear = () => Snd.say(W.en + '?', q.q, q.a);
  hear(); $('hear').onclick = hear;
  $('ok').onclick = () => { Snd.fx('tap'); if (i + 1 < list.length) intro(list, i + 1, done); else { closeModal(); Snd.stop(); done(); } };
}
const mark = (q) => `<b style="--c:${WORDS[q.w].c}">${WORDS[q.w].en}</b>${q.q.slice(WORDS[q.w].en.length)}`;
function scene(s) {
  const castle = s.endless ? `<path d="M150 300v-90h20v-22h16v22h28v-40h16v-20h40v20h16v40h28v-22h16v22h20v90z" fill="${s.hill}"/>` : '';
  return `<svg viewBox="0 0 500 500" preserveAspectRatio="xMidYMax slice"><circle cx="410" cy="80" r="34" fill="#fff" opacity=".7"/><path d="M40 90q4-22 28-20q12-20 34-6q26-4 24 26z M250 140q4-18 22-16q12-16 28-4q22-2 20 20z" fill="#fff" opacity=".6"/><path d="M0 330Q90 220 190 310T380 290T500 320V500H0z" fill="${s.far}"/>${castle}<path d="M0 400Q130 320 260 390T500 370V500H0z" fill="${s.hill}"/><path d="M215 500Q250 440 240 392h22Q270 440 300 500z" fill="#fff" opacity=".35"/></svg>`;
}
function fit() {
  const f = $('field'), c = $('fx'), r = Math.min(2, devicePixelRatio || 1);
  if (!G) return;
  G.W = f.clientWidth; G.H = f.clientHeight; c.width = G.W * r; c.height = G.H * r; c.getContext('2d').setTransform(r, 0, 0, r, 0, 0);
  G.lanes = 3; G.lw = G.W / G.lanes;
  G.foes.forEach(place);
}
window.addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe($('field'));

function hud() {
  $('hearts').innerHTML = Array.from({ length: G.maxHearts }, (_, i) => `<span class="${i < G.hearts ? '' : 'off'}">❤️</span>`).join('') + '🛡️'.repeat(G.shield);
  $('score').textContent = Math.round(G.score).toLocaleString();
  $('bombBtn').hidden = !G.bombs || !!G.boss; $('bombBtn').textContent = '💣' + (G.bombs > 1 ? '×' + G.bombs : '');
  $('feverBar').style.transform = `scaleX(${G.feverT > 0 ? G.feverT / 7 : Math.min(1, G.fever)})`;
  $('feverTxt').textContent = G.feverT > 0 ? 'フィーバー！ スコア2倍' : 'フィーバー';
  $('play').classList.toggle('isfever', G.feverT > 0);
}
function setStrip(html, ng, c) { const s = $('strip'); s.innerHTML = `<div>${html}</div>`; s.classList.toggle('ng', !!ng); if (c) s.style.setProperty('--c', c); }
function again(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
function banner(t) { $('banner').textContent = t; again($('banner'), 'on'); }
function shout(t) { $('combo').textContent = t; again($('combo'), 'on'); }

function nextWave() {
  G.wave++; G.boss = null; $('boss').hidden = true;
  const inSet = (G.wave - 1) % (WAVES + 1);
  if (G.st.endless) {
    // 6つずつ。にがてなものを入れやすくする
    const rate = (w) => (ws(w).ng + 1) / (ws(w).ok + ws(w).ng + 4) + Math.random() * .45;
    if (inSet < WAVES) G.words = Object.keys(WORDS).map((w) => [w, rate(w)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]).sort((a, b) => Object.keys(WORDS).indexOf(a) - Object.keys(WORDS).indexOf(b));
    G.words.forEach((w) => { ws(w).seen = true; });
  }
  pad();
  if (inSet === WAVES) return bossStart();
  G.queue = 5 + Math.min(G.wave, 8) * 2; G.gap = 0; G.golden = Math.random() < .55 ? rnd(G.queue) : -1;
  G.tutorial = G.st.id === 1 && !save.intro && G.wave === 1 ? 3 : 0;
  G.paused = false;
  banner(G.st.endless ? `ウェーブ ${G.wave}` : `ウェーブ ${G.wave} / ${WAVES}`);
  if (!G.tutorial) setStrip('<small>カードの答えに合う 疑問詞をタップ！ 同じなかまは まとめて はらえるよ</small>');
  hud();
}
function pad() {
  const p = $('pad'); p.className = 'pad n' + G.words.length; p.innerHTML = '';
  G.words.forEach((w) => {
    const b = document.createElement('button'), W = WORDS[w];
    b.className = 'wbtn'; b.dataset.w = w; b.style.setProperty('--c', W.c);
    const hint = save.opt.hint === 'on' || (save.opt.hint === 'auto' && ws(w).ok < 15);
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
  let r = Math.random() * wt.reduce((a, b) => a + b, 0), w = words[0];
  for (let i = 0; i < words.length; i++) { r -= wt[i]; if (r <= 0) { w = words[i]; break; } }
  let pool = QUESTIONS.filter((q) => q.w === w && (!q.hard || G.st.id >= 3) && !avoid.includes(q.id));
  const freshPool = pool.filter((q) => !save.recent.includes(q.id));
  if (freshPool.length) pool = freshPool;
  // 全部さいきん出したものなら、いちばん前に出したものにする
  else pool.sort((a, b) => save.recent.indexOf(a.id) - save.recent.indexOf(b.id)).splice(2);
  const q = pool[rnd(pool.length)];
  save.recent = [...save.recent.filter((i) => i !== q.id), q.id].slice(-60);
  return q;
}
function spawn() {
  const laneTop = Array.from({ length: G.lanes }, (_, l) => Math.min(1e4, ...G.foes.filter((f) => f.lane === l).map((f) => f.y)));
  const free = laneTop.map((y, l) => [y, l]).filter(([y]) => y > 14);
  if (!free.length) return false;
  const lane = shuffle(free).sort((a, b) => b[0] - a[0])[0][1];
  const on = [...new Set(G.foes.map((f) => f.q.w))];
  const q = pick(on.length && Math.random() < .35 ? [on[rnd(on.length)]] : G.words, G.foes.map((f) => f.q.id));
  const n = G.queue--;
  const kind = n === G.golden ? 'gold' : G.hearts < 3 && Math.random() < .07 ? 'heart' : 'normal';
  const node = el('foe ' + kind, `${fog(kind)}<div class="card"><span>${q.e}</span>${q.a}</div>`);
  node.style.width = G.lw + 'px'; $('foes').append(node);
  const f = { q, kind, lane, node, p: 0, h: node.offsetHeight, missed: false };
  G.foes.push(f); place(f);
  return true;
}
function place(f) {
  f.node.style.width = G.lw + 'px';
  f.y = -f.h * .8 + f.p * (G.H - f.h * .2);
  f.node.style.transform = `translate(${f.lane * G.lw}px,${f.y}px)`;
}
function crossing() {
  const base = { slow: 27, normal: 19, fast: 12.5 }[save.opt.speed];
  return Math.max(6.5, base * .94 ** (Math.min(G.wave, 14) - 1) * G.mods.slow * G.adapt);
}
function loop(now) {
  if (!G) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  raf = requestAnimationFrame(loop);
  drawFx(dt);
  if (G.paused) return;
  if (G.lock > 0 && (G.lock -= dt) <= 0) $('pad').classList.remove('lock');
  if (G.boss) return bossTick(dt);
  if (G.feverT > 0) { G.feverT -= dt; if (G.feverT <= 0) { G.fever = 0; Snd.tempo(1); } hud(); }
  const T = crossing(), teach = G.tutorial > 0 && G.foes.length && G.foes[0].p > .42;
  G.gap -= dt;
  if (G.queue > 0 && (G.gap <= 0 || !G.foes.length) && !(G.tutorial && G.foes.length)) { if (spawn()) G.gap = T / 5.2; }
  if (teach) {
    const q = G.foes[0].q;
    if (!G.taught) { G.taught = true; btn(q.w).classList.add('point'); setStrip(`「${q.e} ${q.a}」は <b>${WORDS[q.w].en}</b> の答え<small>${CLUES[q.w]}を 答えているよ。${WORDS[q.w].en} をタップ！</small>`, 0, WORDS[q.w].c); Snd.say(q.a); }
  } else G.foes.forEach((f) => { f.p += dt / T; place(f); });
  let front = null;
  G.foes.forEach((f) => { if (!front || f.p > front.p) front = f; });
  G.foes.forEach((f) => f.node.classList.toggle('front', f === front && f.p > .6));
  if (front && front.p >= 1) reach(front);
  if (G && !G.paused && !G.queue && !G.foes.length) waveEnd();
}
/* ── 答える ── */
function record(q, ok) {
  const s = ws(q.w);
  if (ok) {
    s.ok++; G.ok++; G.adapt = Math.max(.82, G.adapt - .008);
    save.egg += G.mods.egg;
    while (save.egg >= EGG_NEED) { save.egg -= EGG_NEED; save.eggs++; G.newEggs++; shout('たまごゲット！🥚'); }
    const m = mission();
    if (m.w === q.w && m.n < MISSION_NEED && ++m.n === MISSION_NEED) { save.eggs++; G.newEggs++; shout('ミッションクリア！🥚'); }
  } else {
    s.ng++; G.ng++; G.adapt = Math.min(1.45, G.adapt + .07); G.missed.set(q.id, q);
    xp('reportWrong', { question: `____${q.q.slice(WORDS[q.w].en.length)} - ${q.a}`, correct: WORDS[q.w].en, playerAnswer: '' });
  }
  xp('reportAnswer', { item: 'wh:' + q.w, correct: ok });
}
const explain = (q) => `「${q.a}」は ${CLUES[q.w]} だから <b>${WORDS[q.w].en}</b><small>${q.ja}</small>`;
function tap(w) {
  if (!G || G.paused || G.lock > 0) return;
  Snd.unlock();
  if (G.boss) return bossAnswer(w, w);
  const vis = G.foes.filter((f) => f.p > .04).sort((a, b) => b.p - a.p);
  if (!vis.length) return;
  const hits = vis.filter((f) => f.q.w === w);
  if (hits.length) return clear(hits, w);
  const f = vis[0];
  again($('field'), 'shake'); Snd.fx('ng'); G.combo = 0; G.fever = G.feverT > 0 ? G.fever : Math.max(0, G.fever - .25);
  if (!G.tutorial) f.p = Math.min(.93, f.p + .1);
  if (!f.missed) { f.missed = true; record(f.q, false); }
  setStrip(explain(f.q), 1, WORDS[f.q.w].c); tell(f.q.w);
  Snd.say(f.q.a);
  hud();
}
function tell(w) {
  const b = btn(w); if (!b) return;
  again(b, 'tell'); const s = b.querySelector('small'); if (s) s.hidden = false;
  $('pad').classList.add('lock'); G.lock = .7;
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
  setStrip(`${mark(q)}<br>${q.e} ${q.a}`, 0, W.c);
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
  damage();
}
function damage() {
  again($('field'), 'shake'); Snd.fx('hurt');
  if (G.shield) { G.shield--; shout('バリア！'); hud(); return; }
  G.hearts--; G.hurt++; hud();
  if (G.hearts <= 0) { G.paused = true; const g = G; setTimeout(() => { if (G === g) finish(false); }, 1300); }
}
$('bombBtn').onclick = () => {
  if (!G || G.paused || !G.bombs || !G.foes.length) return;
  G.bombs--; Snd.fx('boom'); shout('ドカーン！');
  G.foes.forEach((f, i) => { burst(f.lane * G.lw + G.lw / 2, f.y + f.h / 2, '#ffd23f', null, i); f.node.classList.add('out'); setTimeout(() => f.node.remove(), 240); });
  G.foes = []; hud();
};
function waveEnd() {
  G.paused = true; Snd.fx('pow'); const g = G;
  setTimeout(() => { if (G === g) choosePower(); }, 900);
}
function choosePower() {
  const keys = shuffle(Object.keys(POWERS).filter((k) => !(k === 'heart' && G.hearts >= 5))).slice(0, 3);
  // ピンチのときは必ずハートを選べる
  if (G.hearts === 1 && !keys.includes('heart')) keys[0] = 'heart';
  modal(`<h2>ウェーブ ${G.wave} クリア！</h2><p>パワーを 1つ えらぼう</p><div class="pow">${keys.map((k) => `<button data-p="${k}"><span>${POWERS[k][0]}</span><b>${POWERS[k][1]}</b>${POWERS[k][2]}</button>`).join('')}</div>`);
  $('sheet').querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { POWERS[b.dataset.p][3](); Snd.fx('pow'); closeModal(); persist(); nextWave(); }; });
}

/* ───────── ボス「モヤキング」と、まちがえた問題のおさらい ───────── */
function bossStart() {
  G.bossN++; const hp = Math.min(8, 4 + G.bossN);
  G.boss = { hp, max: hp, n: 0, wait: true, redo: [] };
  G.feverT = 0; G.fever = 0; Snd.tempo(1.15);
  $('boss').hidden = false; banner('モヤキング あらわる！'); setStrip('<small>質問に答えて モヤキングを たおそう</small>');
  hud(); G.paused = false; bossDraw(null);
  const g = G; setTimeout(() => { if (G === g) bossAsk(); }, 1500);
}
function bossDraw(inner) {
  const b = G.boss;
  $('boss').innerHTML = (b.review ? '' : `<div class="king">${fog('king')}</div><div class="hp">${Array.from({ length: b.max }, (_, i) => `<i class="${i < b.hp ? '' : 'off'}"></i>`).join('')}</div>`) + (inner || '');
}
function bossAsk() {
  const b = G.boss;
  b.q = b.review ? b.list[b.n] : (b.redo.length && b.n % 3 === 2 ? b.redo.shift() : pick(G.words, G.used));
  G.used = [...G.used, b.q.id].slice(-6);
  b.type = !b.review && b.n % 2 ? 'listen' : 'fill'; b.n++; b.done = false; b.t = b.limit = { slow: 25, normal: 16, fast: 10 }[save.opt.speed];
  const q = b.q, rest = q.q.slice(WORDS[q.w].en.length);
  if (b.type === 'fill') {
    pad();
    bossDraw(`<div class="ask">${b.review ? `<p>おさらい ${b.n} / ${b.list.length}</p>` : ''}<span class="bl">?</span>${rest}<span class="an">${q.e} ${q.a}</span></div>${b.review ? '' : '<div class="time"><i></i></div>'}`);
    Snd.say(q.a);
  } else {
    const others = shuffle(G.words.filter((w) => w !== q.w)).slice(0, 2).map((w) => { const l = QUESTIONS.filter((x) => x.w === w && (!x.hard || G.st.id >= 3)); return l[rnd(l.length)]; });
    const p = $('pad'); p.className = 'pad ans'; p.innerHTML = '';
    shuffle([q, ...others]).forEach((o) => {
      const a = document.createElement('button'); a.className = 'abtn'; a.dataset.id = o.id; a.innerHTML = `<span>${o.e}</span>${o.a}`;
      a.onpointerdown = (e) => { e.preventDefault(); bossAnswer(o.w, o.id); }; a.onclick = (e) => { if (e.detail === 0) bossAnswer(o.w, o.id); };
      p.append(a);
    });
    const mute = !Snd.opt.voice;
    bossDraw(`<div class="ask"><p>よく聞いて、合う答えをタップ</p><span id="qtext">${mute ? q.q : '👂 …'}</span> <button id="rehear">🔊 聞く</button></div><div class="time"><i></i></div>`);
    $('rehear').onclick = () => Snd.say(q.q);
    Snd.say(q.q);
  }
  b.wait = false;
}
function bossTick(dt) {
  const b = G.boss;
  if (b.wait || b.done || b.review) return;
  b.t -= dt; const bar = $('boss').querySelector('.time i'); if (bar) bar.style.transform = `scaleX(${Math.max(0, b.t / b.limit)})`;
  // 聞き取れなかったときのために、少したったら文字も出す
  if (b.type === 'listen' && b.t < b.limit * .62 && $('qtext') && $('qtext').textContent !== b.q.q) $('qtext').textContent = b.q.q;
  if (b.t <= 0) bossAnswer(null, null);
}
function bossAnswer(w, tag) {
  const b = G.boss; if (!b || b.wait || b.done || G.paused) return;
  b.done = true; const q = b.q, ok = w === q.w, g = G;
  if (!b.review || ok) record(q, ok);
  setStrip(ok ? `${mark(q)}<br>${q.e} ${q.a}` : explain(q), !ok, WORDS[q.w].c);
  const bl = $('boss').querySelector('.bl'); if (bl) { bl.textContent = WORDS[q.w].en; bl.style.color = WORDS[q.w].c; }
  if ($('qtext')) $('qtext').textContent = q.q;
  $('pad').querySelectorAll('.abtn').forEach((a) => { if (+a.dataset.id === q.id) a.classList.add('ok'); else if (+a.dataset.id === tag) a.classList.add('no'); });
  Snd.say(q.q, q.a);
  if (ok) {
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); Snd.fx('hit', 6);
    if (btn(w)) again(btn(w), 'hit');
    if (!b.review) {
      b.hp--; G.score += 500 * G.mods.score * (1 + b.t / b.limit);
      $('boss').querySelectorAll('.hp i').forEach((x, i) => x.classList.toggle('off', i >= b.hp));
      again($('boss').querySelector('.king'), 'ouch'); burst(G.W / 2, G.H * .28, WORDS[w].c, btn(w), 0);
    }
  } else {
    G.combo = 0; if (btn(q.w)) { again(btn(q.w), 'tell'); const s = btn(q.w).querySelector('small'); if (s) s.hidden = false; }
    if (b.review) b.list.push(q); else { b.redo.push(q); damage(); }
  }
  hud(); if (G.hearts <= 0) return;
  setTimeout(() => {
    if (G !== g || G.boss !== b) return;
    const next = () => {
      if (G !== g || G.boss !== b) return;
      if (G.paused) return setTimeout(next, 300);
      if (b.review) return b.n < b.list.length ? bossAsk() : reviewDone();
      if (b.hp > 0) return bossAsk();
      bossDown();
    };
    next();
  }, ok ? 1900 : 3400);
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
  xp('reportGame', { score: G.ok * 10, correct: G.ok, total: G.ok + G.ng, maxCombo: G.maxCombo, grade: 'stage' + G.st.id, durationSeconds: Math.round((Date.now() - G.t0) / 1000) });
}
function finish(win) {
  G.paused = true; Snd.music(false); Snd.stop(); Snd.fx(win ? 'win' : 'lose');
  const s = G.st, r = (save.stages[s.id] = save.stages[s.id] || {}), before = r.best || 0;
  G.score = Math.round(G.score); r.best = Math.max(before, G.score);
  if (win) { r.clear = true; r.stars = Math.max(r.stars || 0, G.hurt === 0 ? 3 : G.hurt <= 2 ? 2 : 1); }
  G.win = win; G.best = G.score > before; G.canNext = win && s.id < STAGES.length;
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
  const s = G.st, r = save.stages[s.id], miss = [...G.missed.values()], left = Math.ceil(EGG_NEED - save.egg), total = G.ok + G.ng;
  modal(`<h2>${G.win ? `${s.name} クリア！` : s.endless ? `ウェーブ ${G.wave} まで 行けた！` : 'おしい！ もう少し！'}</h2>
    ${G.win ? `<div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= (G.hurt === 0 ? 3 : G.hurt <= 2 ? 2 : 1) ? '' : 'off'}">⭐</span>`).join('')}</div>` : ''}
    <div class="sc">${G.score.toLocaleString()}</div>
    <p>${G.best ? '🎉 自己ベスト！' : `ベスト ${r.best.toLocaleString()}`}　正解 ${G.ok} / ${total}　最高 ${G.maxCombo}コンボ</p>
    ${G.ups.map((w) => `<div class="up">${WORDS[w].en} が レベル${lvOf(ws(w).ok)}に 育った！</div>`).join('')}
    ${G.canNext ? '<button class="big" id="next">つぎのステージへ</button>' : '<button class="big" id="retry">もう1回！</button>'}
    ${miss.length ? `<button class="sub" id="review">まちがえた ${miss.length}問を おさらい</button>` : ''}
    <p style="margin-top:10px">🥚 あと ${Math.max(1, left)}回 正解で つぎの たまご</p>
    ${miss.length ? `<ul class="miss">${miss.map((q) => `<li><span>${mark(q)}<br>${q.e} ${q.a}<small>${q.ja}</small></span><button data-say="${q.id}" aria-label="聞く">🔊</button></li>`).join('')}</ul>` : ''}
    <div class="row">${G.canNext ? '<button class="sub" id="retry">もう1回</button>' : ''}<button class="sub" id="toHome">ホーム</button></div>`);
  $('sheet').querySelectorAll('[data-say]').forEach((b) => { const q = QUESTIONS[+b.dataset.say]; b.onclick = () => Snd.say(q.q, q.a); });
  if ($('next')) $('next').onclick = () => start(s.id + 1);
  $('retry').onclick = () => start(s.id);
  $('toHome').onclick = home;
  if ($('review')) $('review').onclick = () => review(miss);
}
function review(list) {
  closeModal(); G.foes = []; $('foes').innerHTML = ''; G.hearts = Math.max(1, G.hearts); G.lock = 0; $('pad').classList.remove('lock');
  // 紛らわしい語も並ぶよう、ボタンは6つまで
  const need = [...new Set(list.map((q) => q.w))];
  G.words = [...need, ...shuffle(G.st.words.filter((w) => !need.includes(w)))].slice(0, Math.max(need.length, G.st.words.length > 6 ? 6 : G.st.words.length)).slice(0, 6)
    .sort((a, b) => Object.keys(WORDS).indexOf(a) - Object.keys(WORDS).indexOf(b));
  G.boss = { review: true, list: list.filter((q) => G.words.includes(q.w)), n: 0 }; G.paused = false; G.feverT = 0;
  $('boss').hidden = false; setStrip('<small>時間は 気にしなくて だいじょうぶ</small>'); hud(); bossAsk();
}
function reviewDone() {
  G.boss.wait = true; G.paused = true; persist(); Snd.fx('win');
  modal('<h2>おさらい できた！</h2><p>もう1回 ちょうせんして、スコアを のばそう</p><button class="big" id="retry">もう1回！</button><button class="sub" id="toHome">ホーム</button>');
  const id = G.st.id; $('retry').onclick = () => start(id); $('toHome').onclick = home;
}

/* ───────── ひとやすみ ───────── */
function pause() {
  if (!G || G.paused || !$('modal').hidden) return;
  G.paused = true; Snd.stop(); Snd.music(false);
  modal('<h2>ひとやすみ</h2><button class="big" id="resume">つづける</button><button class="sub" id="quit">やめて ホームへ</button>');
  $('resume').onclick = () => { Snd.unlock(); closeModal(); G.paused = false; Snd.music(true); };
  $('quit').onclick = () => { report(); persist(); home(); };
}
$('pauseBtn').onclick = pause;
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); pause(); } });
window.addEventListener('pagehide', persist);
document.addEventListener('keydown', (e) => {
  if (!G || $('play').hidden || !$('modal').hidden) return;
  if (e.key === 'Escape') return pause();
  const b = $('pad').children[+e.key - 1]; if (b) (b.dataset.w ? tap(b.dataset.w) : bossAnswer(QUESTIONS[+b.dataset.id].w, +b.dataset.id));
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
  const s = STAGES.find((x) => x.id === +params.get('stage'));
  // 直接リンクのステージは、まだ開いていなくても遊べる（先生が授業で指定する用）
  if (s) {
    if (!isOpen(s)) { save.stages[s.id - 1] = { ...(save.stages[s.id - 1] || {}), clear: true }; }
    modal(`<h2>ステージ${s.id}「${s.name}」</h2><p>${s.endless ? '全部の疑問詞' : s.words.map((w) => WORDS[w].en).join(', ')}</p><button class="big" id="ok">スタート</button><button class="sub" id="toHome">ホーム</button>`);
    $('ok').onclick = () => start(s.id); $('toHome').onclick = home;
  }
}
