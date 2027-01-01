// Music and sounds: recordings made by tools/music (see its README), mixed here as the game is played.
// Loops: each file holds its loop plus 0.3 s of the same loop on either side, so a loop of exactly `period` seconds joins
// anywhere inside that margin. Whatever padding an encoder or decoder adds only shifts where in the margin it joins.

const PAD = 0.3, FADE = 1.2;
// file -> length of the loop in seconds. Table: 32 bars of four; the halls are 16 bars and go round twice.
const LOOP = { title: 117.8, campaign: 97.2, "table-calm": 92.8, "table-stir": 92.8, "table-drive": 92.8, "table-blaze": 92.8, "hall-iron": 46.4, "hall-stone": 46.4, "hall-gold": 46.4 };
const AFTER = { at: 27.87, period: 24 };            // victory: the quiet bars it settles into, and their length
const PICKUP = 1.2;                                 // the "win" sound is a fill that lands on the victory's first beat, this long after it starts
const BAR = 2.9, HALLS = ["iron", "stone", "gold"];
const TRACKS = ["title", "table", "campaign", "victory", "defeat"];
// the sprite opens with a tick at 0.1 s: finding it gives the decoder's offset. Then [start, length] for every variation (written by tools/music/sfx.py)
const TICK = 0.1;
const SPRITE = { tap: [[0.4, 0.262], [0.732, 0.267], [1.069, 0.2562], [1.395, 0.2668]], select: [[1.732, 0.5211], [2.323, 0.5486]], deselect: [[2.942, 0.3346], [3.347, 0.342]], deal: [[3.759, 0.3577], [4.187, 0.3676], [4.625, 0.3823], [5.077, 0.3937]], flip: [[5.541, 0.3974], [6.008, 0.4026], [6.481, 0.4105], [6.962, 0.398]], strike: [[7.43, 1.8354], [9.335, 1.799], [11.204, 1.7524], [13.026, 1.9929]], pierce: [[15.089, 2.0413], [17.2, 1.7733]], block: [[19.043, 1.774], [20.887, 1.7669], [22.724, 1.774]], coin: [[24.568, 1.3], [25.938, 1.3], [27.308, 1.2757], [28.654, 1.278]], coins: [[30.002, 1.5922], [31.664, 1.6524], [33.386, 1.614]], heal: [[35.07, 3.2883]], hurt: [[38.428, 1.8], [40.298, 1.7723], [42.14, 1.8]], knockout: [[44.01, 3.6331]], burn: [[47.713, 1.8891], [49.672, 1.8906]], buy: [[51.633, 1.6], [53.303, 1.6]], shuffle: [[54.973, 0.9287], [55.972, 0.9416]], throne: [[56.984, 4.6255]], win: [[61.68, 3.6877]], lose: [[65.438, 4.1178]], error: [[69.626, 0.4234]], turn: [[70.119, 2.4429], [72.632, 2.5575]], lock: [[75.259, 1.2697], [76.599, 1.3112]], page: [[77.98, 0.4452], [78.495, 0.4984], [79.063, 0.5141]], achievement: [[79.647, 3.8502]], drum: [[83.567, 2.2899], [85.927, 2.1156], [88.113, 2.129]] };
const TUNED = new Set(["select", "strike", "pierce", "block", "coin", "coins", "heal", "hurt", "knockout", "buy", "throne", "win", "lose", "turn", "lock", "achievement"]);      // these keep their pitch
const DUCK = { throne: [0.3, 2.8], win: [0.3, 1.1], knockout: [0.4, 1.6], lose: [0.35, 1.8], achievement: [0.6, 1.5] };   // music level, for how long
const VOICES = 18;

const url = name => new URL(`../audio/${name}.mp3`, import.meta.url).href;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, +x || 0));
// The stair: one guitar and recorders; then twelve-string and bass; then drums and strumming; then electric guitars and the solo. [tension where it starts to sound, where it is all there]
const CLIMB = { stir: [0.06, 0.34], drive: [0.32, 0.6], blaze: [0.58, 0.9] }, SOON = 0.16;      // fetched this much before it is needed, let go this much after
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
  let wanted = null, level = 0, lift = 0, hall = null, now = null, turn = 0, heard = { name: "", at: -99 };
  const files = new Map(), buffers = new Map(), voices = new Set(), last = {};

  // ---------- loading: the file once, decoded while it is in use ----------
  const file = name => {
    if (!files.has(name)) { const p = fetch(url(name)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); p.catch(() => files.delete(name)); files.set(name, p); }
    return files.get(name);
  };
  const load = name => {
    if (!buffers.has(name)) {
      const p = file(name).then(b => new Promise((ok, no) => { const q = ctx.decodeAudioData(b.slice(0), ok, no); q?.catch?.(no); }));
      p.catch(() => buffers.delete(name)); buffers.set(name, p);
    }
    return buffers.get(name);
  };
  const ready = () => ctx && !broken && !stopped;

  // ---------- music ----------
  const glide = (param, v, at, tc) => { const t = Math.max(at, ctx.currentTime); param.cancelScheduledValues(t); param.setTargetAtTime(v, t, tc); };
  const heat = () => Math.max(level, lift);
  const want = { base: x => 1 - 0.5 * ease(x, 0.55, 1), hall: x => 1 - 0.5 * ease(x, 0.5, 0.9), ...Object.fromEntries(Object.entries(CLIMB).map(([k, [a, b]]) => [k, x => ease(x, a, b)])) };
  const loudSfx = () => 1.2 * loudness(setting("sfx", 0.8)) * (now?.name === "table" ? 1 + 0.35 * ease(heat(), 0.3, 0.9) : 1);      // the sounds stay clear of a loud band
  const nextBar = m => { const t = ctx.currentTime, b = Math.ceil((t - m.t0) / BAR + 0.02); return Math.max(t, m.t0 + b * BAR); };

  function layer(m, key, name, v) { // a loop that joins the others exactly where they are
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = m.bufs[name]; src.loop = true; src.loopStart = seam(src.buffer, PAD - 0.1, LOOP[name]); src.loopEnd = src.loopStart + LOOP[name];
    g.gain.value = v; src.connect(g).connect(m.in); const t = Math.max(m.t0, ctx.currentTime + 0.06); let at = PAD + (t - m.t0) % LOOP[name]; if (at >= src.loopEnd) at -= LOOP[name]; src.start(t, at);
    return m.layers[key] = { src, g, name };
  }
  async function join(m, key, name) { // fetch a layer, then let it in on a bar line
    if (m.layers[key]?.name === name || m.coming[key] === name) return; m.coming[key] = name;
    try {
      const b = await load(name); if (now !== m || !ready() || m.coming[key] !== name) { if (!(name in (now?.bufs || {}))) buffers.delete(name); return; } m.bufs[name] = b;
      const old = m.layers[key]; if (old) { glide(old.g.gain, 0, nextBar(m), 0.5); old.src.stop(ctx.currentTime + BAR + 4); if (old.name !== name) { buffers.delete(old.name); delete m.bufs[old.name]; } }
      const l = layer(m, key, name, 0); glide(l.g.gain, want[key](heat()), nextBar(m), key === "hall" ? 0.9 : 0.6);
    } catch { /* that layer stays silent */ } finally { if (m.coming[key] === name) delete m.coming[key]; }
  }
  function drop(m, key, at, tc) { const l = m.layers[key]; glide(l.g.gain, 0, at, tc); l.src.stop(at + 4); delete m.layers[key]; if (!Object.values(m.layers).some(o => o.name === l.name)) { delete m.bufs[l.name]; buffers.delete(l.name); } }
  function blend() { // who plays, for the tension there is
    const m = now; if (ctx) glide(sfxBus.gain, loudSfx(), ctx.currentTime, 0.3); if (!m || m.name !== "table" || !ready()) return; const x = heat(), at = nextBar(m), up = x >= (m.x ?? 0); m.x = x;
    if (x > 0.25) for (const n of ["victory", "defeat"]) file(n).catch(() => {});      // the end may be near: its music must be there on the beat
    for (const k in CLIMB) { const need = CLIMB[k][0]; if (x > need - SOON) join(m, k, `table-${k}`); else { delete m.coming[k]; if (m.layers[k] && x < need - SOON * 1.5) drop(m, k, at, 1.4); } }      // a minute and a half of sound is large: a phone keeps what it plays
    for (const k in m.layers) glide(m.layers[k].g.gain, want[k](x), at, up ? 0.5 : 1.4);      // quick to rise, slow to settle
    if (hall) return void join(m, "hall", `hall-${hall}`); delete m.coming.hall; if (m.layers.hall) drop(m, "hall", at, 0.5);
  }
  function leave(m, sec) {
    if (!m) return; const t = ctx.currentTime;
    try { m.out.gain.setValueCurveAtTime(curve(false), t, sec); } catch { m.out.gain.value = 0; }
    for (const k in m.layers) { m.layers[k].src.onended = null; try { m.layers[k].src.stop(t + sec + 0.05); } catch { /* not begun */ } }
    for (const n in m.bufs) if (!now || !(n in now.bufs)) buffers.delete(n);      // a minute and a half of sound is large: keep only what plays
    setTimeout(quiet(() => m.in.disconnect()), (sec + 0.3) * 1000);
  }
  async function follow() { // bring what plays into line with what is wanted
    if (!ready()) return; const name = setting("music", 0.5) > 0 ? wanted : null, mine = ++turn;
    if (now?.name === name) return blend();
    if (!name) { const m = now; now = null; return leave(m, FADE); }
    const first = name === "table" ? "table-calm" : name;
    let b; try { b = await load(first); } catch { return; }
    if (mine !== turn || !ready()) { if (wanted !== name && now?.name !== name) buffers.delete(first); return; }
    const once = name === "victory" || name === "defeat", since = ctx.currentTime - heard.at, wait = name === "victory" && heard.name === "win" ? Math.max(0, PICKUP - 0.05 - 0.08 - since) : name === "defeat" && heard.name === "lose" ? Math.max(0, 1.9 - since) : 0;      // the recording starts 0.05 s before its first beat
    const m = { name, in: ctx.createGain(), out: ctx.createGain(), t0: ctx.currentTime + 0.08 + wait, layers: {}, coming: {}, bufs: { [first]: b } }, old = now; m.in.connect(m.out).connect(duck);
    if (once || !old) { m.in.gain.setValueAtTime(0, ctx.currentTime); m.in.gain.setValueAtTime(0, m.t0); m.in.gain.linearRampToValueAtTime(1, m.t0 + (once ? 0.02 : 0.5)); }
    else m.in.gain.setValueCurveAtTime(curve(true), m.t0, FADE);
    now = m; leave(old, once ? 0.7 : FADE);
    if (once) {
      const src = ctx.createBufferSource(); src.buffer = b; if (name === "victory") { src.loop = true; src.loopStart = seam(b, AFTER.at, AFTER.period); src.loopEnd = src.loopStart + AFTER.period; }
      src.connect(m.in); src.start(m.t0, PAD - 0.05); m.layers.base = { src, g: m.in, name };
    } else layer(m, "base", first, name === "table" ? want.base(heat()) : 1);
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
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);     // older iPhones want a sound inside the tap itself
  }
  const resume = () => { clearTimeout(asleep); if (ctx && ctx.state !== "running" && ctx.state !== "closed") ctx.resume?.()?.catch?.(() => {}); };
  const wake = quiet(() => {
    if (broken || document.hidden) return; const fresh = !ctx; if (fresh) open(); if (!ctx) return; resume();
    if (fresh || stopped) { stopped = false; if (setting("sfx", 0.8) > 0) sounds().catch(() => {}); follow(); }
    else if (!sprite && !buffers.has("sfx") && setting("sfx", 0.8) > 0) sounds().catch(() => {});
  });
  // stays attached, for a phone call or a locked screen can stop the sound and the next touch brings it back
  const touch = () => { if (!stopped) wake(); };
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) globalThis.addEventListener?.(e, touch, { capture: true, passive: true });
  const seen = quiet(() => { if (!ctx || stopped) return; if (document.hidden) { clearTimeout(asleep); ctx.suspend?.()?.catch?.(() => {}); } else resume(); });
  globalThis.document?.addEventListener("visibilitychange", seen); globalThis.addEventListener?.("pagehide", quiet(() => ctx?.suspend?.()?.catch?.(() => {}))); globalThis.addEventListener?.("pageshow", seen);
  app?.settings?.on?.(quiet((k, v) => {
    if (!ctx || stopped) return;
    if (k === "sfx") { glide(sfxBus.gain, loudSfx(), ctx.currentTime, 0.03); if (v > 0 && !sprite) sounds().catch(() => {}); }
    if (k === "music") { glide(bus.gain, 1.3 * loudness(v), ctx.currentTime, 0.06); if ((v > 0 ? wanted : null) !== (now?.name ?? null)) follow(); }
  }));

  return {
    unlock: wake,
    /** "title" | "table" | "campaign" | "victory" | "defeat" | null; "tension" is the table at 0.8 */
    music: quiet(t => {
      const name = t === "tension" ? "table" : t || null; if (name && !TRACKS.includes(name)) return;
      lift = t === "tension" ? 0.8 : 0; wanted = name;
      if (stopped) return wake(); if (ctx) follow(); else if (name && !broken && setting("music", 0.5) > 0) file(name === "table" ? "table-calm" : name).catch(() => {});      // fetched before the first touch, played after it
    }),
    /** 0 calm … 1 deadly (v2/js/tension.js): the band comes in on the next bar line */
    intensity: quiet(x => { level = clamp(x); if (ctx) blend(); }),
    /** the hall's own instrument, over the table music */
    hall: quiet(h => { const k = HALLS.includes(h) ? h : null; if (k === hall) return; hall = k; if (ctx) blend(); }),
    /** n: how much (coins, damage). pitch: speed, 1 as it is */
    play: quiet((name, o) => play(name, o || {})),
    /** fade out and sleep, until music() or unlock() is called again */
    stop: quiet(() => {
      stopped = true; wanted = null; turn++; if (!ctx) return; const m = now; now = null; leave(m, 0.4); for (const v of voices) v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      clearTimeout(asleep); asleep = setTimeout(quiet(() => { if (stopped) ctx.suspend?.()?.catch?.(() => {}); }), 650);
    }),
    get state() { return { track: now?.name ?? null, layers: now ? Object.fromEntries(Object.entries(now.layers).map(([k, l]) => [k, l.g.gain.value])) : {}, intensity: heat(), hall, context: ctx?.state ?? "none", voices: voices.size, broken, ctx, out: bus }; },
  };
}
