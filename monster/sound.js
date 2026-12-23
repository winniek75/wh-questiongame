/* 音：英語の読み上げ（tts/<FNV1aハッシュ>.mp3、なければ端末の声）・効果音・BGM。
 * iPhone/iPad はタップのあとでないと鳴らないので、最初のタップで Snd.unlock() を呼ぶ。 */
const Snd = (() => {
  let ctx, voiceG, sfxG, musG, cur = null, seq = 0, timer = null, step = 0, nextT = 0, tempo = 1, talking = 0;
  const opt = { voice: true, music: true, sfx: true };
  const bufs = new Map();
  const key = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      [voiceG, sfxG, musG] = [1, .35, .09].map((v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(ctx.destination); return g; });
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function load(t) {
    if (!bufs.has(t)) {
      bufs.set(t, fetch('tts/' + key(t) + '.mp3').then((r) => { if (!r.ok) throw new Error('tts ' + r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((ok, ng) => ctx.decodeAudioData(b, ok, ng))).catch((e) => { bufs.delete(t); throw e; }));
    }
    return bufs.get(t);
  }
  function stop() {
    seq++; talking = 0;
    if (cur) { try { cur.stop(); } catch (e) { /* もう止まっている */ } cur = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  async function say(...texts) {
    if (!opt.voice || !ctx) return;
    stop();
    const id = seq; talking = id;
    for (const t of texts) {
      let b = null;
      try { b = await load(t); } catch (e) { b = null; }
      if (id !== seq) return;
      if (b) await new Promise((done) => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(voiceG); s.onended = done; cur = s; s.start(); setTimeout(done, b.duration * 1000 + 400); });
      else if (window.speechSynthesis) await new Promise((done) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = .9; u.onend = u.onerror = done; speechSynthesis.speak(u); setTimeout(done, 5000); });
      if (id !== seq) return;
    }
    talking = 0;
  }
  function preload(texts) { if (ctx && opt.voice) texts.reduce((p, t) => p.then(() => load(t)).catch(() => {}), Promise.resolve()); }
  function tone(f, t, d, type = 'square', v = .5, to = null, out = sfxG) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
  }
  const N = (n) => 440 * 2 ** ((n - 69) / 12);
  const FX = {
    hit: (t, k = 0) => { tone(N(72 + Math.min(k, 14)), t, .09, 'square', .4); tone(N(79 + Math.min(k, 14)), t + .06, .16, 'square', .4); },
    ng: (t) => { tone(200, t, .25, 'sawtooth', .35, 90); },
    hurt: (t) => { tone(320, t, .4, 'sawtooth', .5, 60); },
    tap: (t) => tone(620, t, .06, 'triangle', .5),
    pow: (t) => [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * .06, .14, 'triangle', .7)),
    fever: (t) => [67, 72, 76, 79, 84, 88].forEach((n, i) => tone(N(n), t + i * .05, .2, 'square', .4)),
    win: (t) => [72, 72, 72, 76, 79, 84].forEach((n, i) => tone(N(n), t + [0, .12, .24, .36, .5, .66][i], i === 5 ? .6 : .14, 'square', .45)),
    lose: (t) => [67, 64, 60].forEach((n, i) => tone(N(n), t + i * .2, .28, 'triangle', .7)),
    crack: (t) => { tone(900, t, .05, 'square', .4, 300); tone(500, t + .06, .06, 'square', .3, 200); },
    boom: (t) => tone(160, t, .6, 'sawtooth', .8, 35),
  };
  const fx = (n, k) => { if (ctx && opt.sfx) FX[n](ctx.currentTime, k); };
  /* BGM：4小節のくり返し */
  const BASS = [48, 48, 55, 48, 53, 53, 60, 53, 55, 55, 62, 55, 48, 55, 52, 50];
  const MEL = [72, 0, 76, 79, 0, 76, 74, 72, 77, 0, 81, 79, 0, 77, 76, 74, 79, 0, 83, 86, 0, 83, 81, 79, 76, 79, 76, 72, 74, 0, 67, 0];
  function music(on) {
    clearInterval(timer); timer = null;
    if (!on || !ctx || !opt.music) return;
    step = 0; nextT = ctx.currentTime + .05;
    timer = setInterval(() => {
      if (nextT < ctx.currentTime) nextT = ctx.currentTime;
      while (nextT < ctx.currentTime + .15) {
        const d = .19 / tempo;
        if (step % 2 === 0) tone(N(BASS[(step / 2) % 16]), nextT, d * 1.6, 'triangle', 1, null, musG);
        const m = MEL[step % 32]; if (m) tone(N(m), nextT, d * .9, 'square', .35, null, musG);
        nextT += d; step++;
      }
    }, 50);
  }
  return { opt, busy: () => !!talking, unlock, say, stop, preload, fx, music, tempo: (v) => { tempo = v; } };
})();
