// Music and sounds: recordings made by tools/music (see its README), mixed here as the game is played.
// Loops: each file holds its loop plus 0.3 s of the same loop on either side, so a loop of exactly `period` seconds joins
// anywhere inside that margin. Whatever padding an encoder or decoder adds only shifts where in the margin it joins.

const PAD = 0.3, FADE = 1.2, START = 200e3;      // START: bytes of a piece that are enough to begin playing it, about ten seconds
// file -> [length of the loop, length of a bar], in seconds (written by tools/music/build.py --js)
const LOOP = { "campaign-seat": [89.6, 3.2], "campaign-walk": [87, 2.9], "campaign-kitchen": [91.2, 1.9], "gold-calm": [70, 2.5], "gold-stir": [70, 2.5], "gold-storm": [70, 2.5], "iron-calm": [66, 1.65], "iron-stir": [66, 1.65], "iron-storm": [66, 1.65], "regent-calm": [68, 3.4], "regent-stir": [68, 3.4], "regent-storm": [68, 3.4], "stone-calm": [76, 3.8], "stone-stir": [76, 3.8], "stone-storm": [76, 3.8], "table-calm": [72, 3], "table-stir": [72, 3], "table-storm": [72, 3], title: [88.8, 3.7] };
const AFTER = { at: 27.7, period: 28.8 };            // victory: the quiet bars it settles into, and their length
const PICKUP = 1.2;                                 // the "win" sound is a fill that lands on the victory's first beat, this long after it starts
const PLACES = { table: ["table", "iron", "stone", "gold", "regent"], campaign: ["seat", "walk", "kitchen"] };      // every hall has its own piece, and every campaign map; the first is where nothing else is said
const TRACKS = ["title", "table", "campaign", "victory", "defeat"];
// the sprite opens with a tick at 0.1 s: finding it gives the decoder's offset. Then [start, length] for every variation (written by tools/music/sfx.py)
const TICK = 0.1;
const SPRITE = { tap: [[0.4, 0.2695], [0.739, 0.27], [1.079, 0.2681], [1.417, 0.27]], select: [[1.757, 0.56], [2.387, 0.56]], deselect: [[3.017, 0.3495], [3.436, 0.3499]], deal: [[3.856, 0.4], [4.326, 0.3997], [4.796, 0.4], [5.266, 0.4]], flip: [[5.736, 0.4144], [6.22, 0.4151], [6.705, 0.4155], [7.191, 0.4134]], strike: [[7.674, 1.8932], [9.637, 1.8951], [11.602, 1.8935], [13.565, 1.8939]], pierce: [[15.529, 1.8157], [17.415, 1.895]], block: [[19.38, 1.8], [21.25, 1.8], [23.12, 1.7999]], coin: [[24.99, 1.1661], [26.226, 1.2326], [27.529, 1.1655], [28.765, 1.3]], coins: [[30.135, 1.632], [31.837, 1.6476], [33.555, 1.65]], heal: [[35.275, 3.2871]], hurt: [[38.632, 1.8], [40.502, 1.8], [42.372, 1.8]], knockout: [[44.242, 3.7]], burn: [[48.012, 1.8965], [49.978, 1.8932]], buy: [[51.941, 1.6], [53.611, 1.6]], shuffle: [[55.281, 0.95], [56.301, 0.95]], throne: [[57.321, 4.7]], win: [[62.091, 3.7]], lose: [[65.861, 4.0739]], error: [[70.005, 0.42]], turn: [[70.495, 2.4986], [73.064, 2.5]], lock: [[75.634, 1.3], [77.004, 1.3]], page: [[78.374, 0.4986], [78.943, 0.5004], [79.513, 0.4961]], achievement: [[80.079, 3.8965]], drum: [[84.046, 2.1316], [86.248, 2.1811], [88.499, 2.1885]], throneSoft: [[90.757, 2.0], [92.827, 2.0]] };
const TUNED = new Set(["select", "strike", "pierce", "block", "coin", "coins", "heal", "hurt", "knockout", "buy", "throne", "throneSoft", "win", "lose", "turn", "lock", "achievement"]);      // these keep their pitch
const DUCK = { throne: [0.3, 2.8], throneSoft: [0.8, 0.6], win: [0.3, 1.1], knockout: [0.4, 1.6], lose: [0.35, 1.8], achievement: [0.6, 1.5] };   // music level, for how long
const VOICES = 18;

const url = name => new URL(`../audio/${name}.mp3`, import.meta.url).href;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, +x || 0));
// A hall's piece is three recordings of the same bars that fit on top of each other: calm is always there; then short strings and hand drums; then brass and war drums. [tension where it starts to sound, where it is all there]
const CLIMB = { stir: [0.06, 0.4], storm: [0.42, 0.8] }, SOON = 0.16;      // fetched this much before it is needed, let go this much after
const ease = (x, a, b) => { const u = clamp((x - a) / (b - a)); return Math.sin(u * Math.PI / 2); };
const curve = up => Float32Array.from({ length: 65 }, (_, i) => Math.sin((up ? i : 64 - i) / 64 * Math.PI / 2));
/** the moment within 90 ms of `from` where the sound and the same sound one period later agree best, to the sample: the loop joins there */
export function seam(buf, from, period) {
  if (buf.seam) return buf.seam; const sr = buf.sampleRate, P = Math.round(period * sr), a = Math.round(from * sr), b = Math.min(a + Math.round(0.09 * sr), buf.length - P - 3), ch = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  let best = a, least = Infinity; for (let i = a; i < b; i++) { let e = 0; for (const d of ch) for (let k = -1; k < 2; k++) e += Math.abs(d[i + k] - d[i + k + P]); if (e < least) { least = e; best = i; } }
  return buf.seam = best / sr;
}
const loudness = v => clamp(v) ** 1.25;

export function createAudio(app) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  const setting = (k, d) => { const v = app?.settings?.get?.(k); return typeof v === "number" ? v : d; };
  const quiet = f => (...a) => { try { return f(...a); } catch { /* the game goes on without sound */ } };
  let ctx = null, bus = null, duck = null, sfxBus = null, broken = !AC, stopped = false, asleep = 0;
  let wanted = null, place = null, level = 0, lift = 0, now = null, turn = 0, heard = { name: "", at: -99 };
  const files = new Map(), buffers = new Map(), voices = new Set(), last = {};

  // ---------- loading: the file once, decoded while it is in use ----------
  const join1 = parts => { const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer; };
  async function fetched(name, begun) { // begun: told of the first seconds as soon as they are here, or null if they never stood alone
    try {
      const r = await fetch(url(name), { priority: name === "sfx" ? "auto" : "high" }); if (!r.ok) throw new Error(r.status); if (!r.body?.getReader) return await r.arrayBuffer();
      const parts = [], from = r.body.getReader(); let n = 0, told = false; for (;;) { const { done, value } = await from.read(); if (done) return join1(parts); parts.push(value); n += value.length; if (!told && n >= START) { told = true; begun(join1(parts)); } }
    } finally { begun(null); }
  }
  const file = name => {
    if (!files.has(name)) { let begun; const start = new Promise(ok => begun = ok), p = fetched(name, begun); p.start = start; p.catch(() => files.delete(name)); files.set(name, p); }
    return files.get(name);
  };
  const decode = b => new Promise((ok, no) => { const q = ctx.decodeAudioData(b, ok, no); q?.catch?.(no); });
  const load = name => {
    if (!buffers.has(name)) {
      const p = file(name).then(b => decode(b.slice(0)));
      p.catch(() => buffers.delete(name)); buffers.set(name, p);
    }
    return buffers.get(name);
  };
  // what there is to begin with: the whole piece, or its first seconds while the rest is on its way
  const soonest = name => { const all = load(name); if (!LOOP[name]) return all; return Promise.race([all, file(name).start.then(b => b ? decode(b).then(d => { d.part = true; return d; }) : all).catch(() => all)]); };
  const ready = () => ctx && !broken && !stopped;

  // ---------- music ----------
  const glide = (param, v, at, tc) => { const t = Math.max(at, ctx.currentTime); param.cancelScheduledValues(t); param.setTargetAtTime(v, t, tc); };
  const sample = t => Math.ceil(t * ctx.sampleRate) / ctx.sampleRate;      // whole samples, so that recordings lie on each other exactly
  const heat = () => Math.max(level, lift);
  const want = { base: x => 1 - 0.4 * ease(x, 0.5, 0.9), ...Object.fromEntries(Object.entries(CLIMB).map(([k, [a, b]]) => [k, x => ease(x, a, b)])) };
  const loudSfx = () => 1.2 * loudness(setting("sfx", 0.8)) * (now?.name === "table" ? 1 + 0.35 * ease(heat(), 0.3, 0.9) : 1);      // the sounds stay clear of a loud orchestra
  const nextBar = m => { const t = ctx.currentTime, step = m.bar > 3.2 ? m.bar / 2 : m.bar, b = Math.ceil((t - m.t0) / step + 0.02); return Math.max(t, m.t0 + b * step); };

  function layer(m, key, name, v) { // a loop that joins the others exactly where they are
    const src = ctx.createBufferSource(), g = ctx.createGain(), [period] = LOOP[name], part = m.bufs[name].part; src.buffer = m.bufs[name]; if (!part) { src.loop = true; src.loopStart = seam(src.buffer, PAD - 0.1, period); src.loopEnd = src.loopStart + period; }
    g.gain.value = v; src.connect(g).connect(m.in); const t = sample(Math.max(m.t0, ctx.currentTime + 0.06)); let at = PAD + (t - m.t0) % period; if (!part && at >= src.loopEnd) at -= period; src.start(t, at);
    return m.layers[key] = { src, g, name, t };
  }
  async function whole(m, name) { // the rest has come: it takes over from the first seconds at the same place in the same sound
    try {
      const b = await load(name); if (now !== m || !ready()) { if (!(name in (now?.bufs || {}))) buffers.delete(name); return; } m.bufs[name] = b;
      const old = m.layers.base, l = layer(m, "base", name, 0), v = m.name === "table" ? want.base(heat()) : 1, t = l.t, p = old.g.gain; l.g.gain.setValueAtTime(0, t); l.g.gain.linearRampToValueAtTime(v, t + 0.05);
      p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(0, t + 0.05); old.src.stop(t + 0.1);
    } catch { setTimeout(quiet(() => { if (now === m) whole(m, name); }), 4000); }
  }
  async function join(m, key, name) { // fetch a layer, then let it in on a bar line
    if (m.layers[key]?.name === name || m.coming[key] === name) return; m.coming[key] = name;
    try {
      const b = await load(name); if (now !== m || !ready() || m.coming[key] !== name) { if (!(name in (now?.bufs || {}))) buffers.delete(name); return; } m.bufs[name] = b;
      const l = layer(m, key, name, 0); glide(l.g.gain, want[key](heat()), nextBar(m), 0.6);
    } catch { /* that layer stays silent */ } finally { if (m.coming[key] === name) delete m.coming[key]; }
  }
  function drop(m, key, at, tc) { const l = m.layers[key]; glide(l.g.gain, 0, at, tc); l.src.stop(at + 4); delete m.layers[key]; delete m.bufs[l.name]; buffers.delete(l.name); }
  function blend() { // who plays, for the tension there is
    const m = now; if (ctx) glide(sfxBus.gain, loudSfx(), ctx.currentTime, 0.3); if (!m || m.name !== "table" || !ready()) return; const x = heat(), at = nextBar(m), up = x >= (m.x ?? 0); m.x = x;
    if (x > 0.25) for (const n of ["victory", "defeat"]) file(n).catch(() => {});      // the end may be near: its music must be there on the beat
    for (const k in CLIMB) { const need = CLIMB[k][0]; if (x > need - SOON) join(m, k, `${m.place}-${k}`); else { delete m.coming[k]; if (m.layers[k] && x < need - SOON * 1.5) drop(m, k, at, 1.4); } }      // a minute of sound is large: a phone keeps what it plays
    for (const k in m.layers) glide(m.layers[k].g.gain, want[k](x), at, up ? 0.5 : 1.4);      // quick to rise, slow to settle
  }
  function leave(m, sec) {
    if (!m) return; const t = ctx.currentTime;
    try { m.out.gain.setValueCurveAtTime(curve(false), t, sec); } catch { m.out.gain.value = 0; }
    for (const k in m.layers) { m.layers[k].src.onended = null; try { m.layers[k].src.stop(t + sec + 0.05); } catch { /* not begun */ } }
    for (const n in m.bufs) if (!now || !(n in now.bufs)) buffers.delete(n);      // a minute of sound is large: keep only what plays
    setTimeout(quiet(() => m.in.disconnect()), (sec + 0.3) * 1000);
  }
  const opening = (name, where) => name === "table" ? `${where}-calm` : name === "campaign" ? `campaign-${where}` : name;      // the file a piece begins with
  async function follow() { // bring what plays into line with what is wanted
    if (!ready()) return; const name = setting("music", 0.5) > 0 ? wanted : null, where = place, mine = ++turn;
    if (!now && !name || now?.name === name && now.place === where) return blend();
    if (!name) { const m = now; now = null; return leave(m, FADE); }
    const first = opening(name, where);
    let b; try { b = await soonest(first); } catch { return; }
    if (mine !== turn || !ready()) { if (!(first in (now?.bufs || {})) && !(wanted === name && place === where)) buffers.delete(first); return; }
    const once = name === "victory" || name === "defeat", since = ctx.currentTime - heard.at, wait = name === "victory" && heard.name === "win" ? Math.max(0, PICKUP - 0.05 - 0.08 - since) : name === "defeat" && heard.name === "lose" ? Math.max(0, 1.9 - since) : 0;      // the recording starts 0.05 s before its first beat
    const m = { name, place: where, bar: LOOP[first]?.[1] ?? 2, in: ctx.createGain(), out: ctx.createGain(), t0: sample(ctx.currentTime + 0.08 + wait), layers: {}, coming: {}, bufs: { [first]: b } }, old = now; m.in.connect(m.out).connect(duck);
    if (once || !old) { m.in.gain.setValueAtTime(0, ctx.currentTime); m.in.gain.setValueAtTime(0, m.t0); m.in.gain.linearRampToValueAtTime(1, m.t0 + (once ? 0.02 : 0.25)); }
    else m.in.gain.setValueCurveAtTime(curve(true), m.t0, FADE);
    now = m; leave(old, once ? 0.7 : FADE);
    if (once) {
      const src = ctx.createBufferSource(); src.buffer = b; if (name === "victory") { src.loop = true; src.loopStart = seam(b, AFTER.at, AFTER.period); src.loopEnd = src.loopStart + AFTER.period; }
      src.connect(m.in); src.start(m.t0, PAD - 0.05); m.layers.base = { src, g: m.in, name };
    } else { layer(m, "base", first, name === "table" ? want.base(heat()) : 1); if (b.part) whole(m, first); }
    blend();
  }

  // ---------- sounds ----------
  function one(buf, name, at, { rate = 1, gain = 1, pan = 0 } = {}) {
    const all = SPRITE[name]; if (!all) return; let i = Math.floor(Math.random() * all.length); if (all.length > 1 && i === last[name]) i = (i + 1) % all.length; last[name] = i;
    if (voices.size >= VOICES) { const v = voices.values().next().value; voices.delete(v); v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.015); v.src.stop(ctx.currentTime + 0.1); }
    const src = ctx.createBufferSource(), g = ctx.createGain(), [s, d] = all[i], tuned = TUNED.has(name); src.buffer = buf;
    src.playbackRate.value = clamp(rate * (tuned ? 1 : 1 + (Math.random() - 0.5) * 0.07), 0.25, 4); g.gain.value = gain * (tuned ? 1 : 10 ** ((Math.random() - 0.5) * 2.4 / 20));
    let end = g; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; g.connect(end); }
    src.connect(g); end.connect(sfxBus); src.start(at, s + buf.shift, d + 0.02); const v = { src, g }; voices.add(v); src.onended = () => { voices.delete(v); end.disconnect(); };
  }
  let sprite = null;
  const sounds = () => load("sfx").then(b => { if (b.shift === undefined) { const d = b.getChannelData(0); let k = 0; for (let i = 0; i < b.sampleRate * 0.3; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; b.shift = k / b.sampleRate - TICK; } return sprite = b; });
  function play(name, { n = 1, pitch = 1 } = {}) {
    if (!sprite || !ready() || ctx.state !== "running" || document.hidden || setting("sfx", 0.8) <= 0 || !SPRITE[name]) return;
    const t = ctx.currentTime, size = clamp(n, 1, 12), more = size - 1; if (t - (last["@" + name] ?? -1) < 0.03) return; last["@" + name] = t;
    const o = { rate: pitch }; let who = name;
    if (name === "coin" && size > 1) who = "coins";
    if (who === "coins") { o.gain = 0.9 + 0.05 * Math.min(more, 6); for (let i = 0; i < Math.min(6, Math.round(more)); i++) one(sprite, "coin", t + 0.07 + i * (0.05 + Math.random() * 0.03), { rate: pitch * [1, 4 / 3, 3 / 2, 3 / 4][i % 4], gain: 0.55, pan: Math.random() * 0.8 - 0.4 }); }
    if (["strike", "pierce", "hurt", "block", "burn", "drum"].includes(name)) { o.gain = Math.min(1.7, 0.92 + 0.13 * more); if (!TUNED.has(name)) o.rate = pitch * (1 - 0.022 * Math.min(more, 5)); if (size >= 3 && name !== "drum" && name !== "burn") one(sprite, "drum", t + (name === "strike" ? 0.085 : 0.01), { rate: 0.94, gain: Math.min(0.9, 0.3 + 0.1 * more) }); }
    if (name === "throneSoft") o.gain = 0.42;      // a Throne everyone has met: well under the others
    one(sprite, who, t, o);
    const big = DUCK[name]; if (big) { glide(duck.gain, big[0], t, 0.05); duck.gain.setTargetAtTime(1, t + big[1], 0.5); }
    if (name === "win" || name === "lose") heard = { name, at: t };
  }

  // ---------- waking and sleeping ----------
  function open() {
    try { ctx = new AC({ latencyHint: "interactive" }); } catch { try { ctx = new AC(); } catch { broken = true; return; } }
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch { /* iPhone only: leave the silent switch and other music alone */ }
    const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -5; safe.knee.value = 4; safe.ratio.value = 12; safe.attack.value = 0.002; safe.release.value = 0.16; safe.connect(ctx.destination);
    bus = ctx.createGain(); duck = ctx.createGain(); sfxBus = ctx.createGain(); duck.connect(bus).connect(safe); sfxBus.connect(safe); bus.gain.value = 1.3 * loudness(setting("music", 0.5)); sfxBus.gain.value = loudSfx();
  }
  const resume = () => { clearTimeout(asleep); if (ctx && ctx.state !== "running" && ctx.state !== "closed") ctx.resume?.()?.catch?.(() => {}); };
  const arrived = () => wanted && !broken && setting("music", 0.5) > 0 ? file(opening(wanted, place)).then(() => {}, () => {}) : Promise.resolve();
  const wake = quiet(early => { // early: nobody has touched anything yet, so the sounds can wait for the music to arrive
    if (broken || document.hidden) return; const fresh = !ctx; if (fresh) open(); if (!ctx) return; resume();
    if (fresh || stopped) { stopped = false; follow(); const s = () => { if (!sprite && setting("sfx", 0.8) > 0) sounds().catch(() => {}); }; early === true ? arrived().then(s) : s(); }
    else if (!sprite && !buffers.has("sfx") && setting("sfx", 0.8) > 0) sounds().catch(() => {});
  });
  // a browser may hold all sound back until the first touch. By then everything is open, decoded and scheduled, its clock standing still: the touch only has to let it run.
  // stays attached, for a phone call or a locked screen can stop the sound and the next touch brings it back
  const nudge = quiet(() => { if (!ctx || ctx.state === "running") return; const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); });     // older iPhones want a sound inside the tap itself
  const touch = () => { if (stopped) return; wake(); nudge(); };
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) globalThis.addEventListener?.(e, touch, { capture: true, passive: true });
  const seen = quiet(() => { if (stopped) return; if (!ctx) { if (wanted) wake(true); return; } if (document.hidden) { clearTimeout(asleep); ctx.suspend?.()?.catch?.(() => {}); } else resume(); });
  globalThis.document?.addEventListener("visibilitychange", seen); globalThis.addEventListener?.("pagehide", quiet(() => ctx?.suspend?.()?.catch?.(() => {}))); globalThis.addEventListener?.("pageshow", seen);
  app?.settings?.on?.(quiet((k, v) => {
    if (!ctx || stopped) return;
    if (k === "sfx") { glide(sfxBus.gain, loudSfx(), ctx.currentTime, 0.03); if (v > 0 && !sprite) sounds().catch(() => {}); }
    if (k === "music") { glide(bus.gain, 1.3 * loudness(v), ctx.currentTime, 0.06); if ((v > 0 ? wanted : null) !== (now?.name ?? null)) follow(); }
  }));

  return {
    unlock: () => wake(),
    /** settles when the music that is wanted has been fetched, or can't be */
    arrived,
    /** "title" | "table" | "campaign" | "victory" | "defeat" | null; "tension" is the table at 0.8. where: which hall ("table" iron stone gold regent) or which campaign's map ("seat" walk kitchen) */
    music: quiet((t, where) => {
      const name = t === "tension" ? "table" : t || null; if (name && !TRACKS.includes(name)) return;
      lift = t === "tension" ? 0.8 : 0; wanted = name; place = PLACES[name]?.includes(where) ? where : PLACES[name]?.[0] ?? null;
      if (stopped || !ctx && name) return wake(true); if (ctx) follow();      // as soon as the page opens, where the browser lets it
    }),
    /** 0 calm … 1 deadly (js/tension.js): the orchestra comes in on the next bar line */
    intensity: quiet(x => { level = clamp(x); if (ctx) blend(); }),
    /** n: how much (coins, damage). pitch: speed, 1 as it is */
    play: quiet((name, o) => play(name, o || {})),
    /** fade out and sleep, until music() or unlock() is called again */
    stop: quiet(() => {
      stopped = true; wanted = null; turn++; if (!ctx) return; const m = now; now = null; leave(m, 0.4); for (const v of voices) v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      clearTimeout(asleep); asleep = setTimeout(quiet(() => { if (stopped) ctx.suspend?.()?.catch?.(() => {}); }), 650);
    }),
    get state() { return { track: now?.name ?? null, layers: now ? Object.fromEntries(Object.entries(now.layers).map(([k, l]) => [k, l.g.gain.value])) : {}, intensity: heat(), place: now?.place ?? null, context: ctx?.state ?? "none", voices: voices.size, broken, ctx, out: bus }; },
  };
}
