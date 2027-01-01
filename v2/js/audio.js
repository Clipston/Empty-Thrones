// Music and sounds: recordings made by tools/music (see its README), mixed here as the game is played.
// Loops: each file holds its loop plus 0.3 s of the same loop on either side, so a loop of exactly `period` seconds joins
// anywhere inside that margin. Whatever padding an encoder or decoder adds only shifts where in the margin it joins.

const PAD = 0.3, FADE = 1.2;
// file -> length of the loop in seconds. Table: 48 bars of three; the halls are 24 bars and go round twice.
const LOOP = { title: 94, campaign: 87, "table-base": 94, "table-pulse": 94, "table-peril": 94, "hall-iron": 47, "hall-stone": 47, "hall-gold": 47 };
const AFTER = { at: 20.85, period: 18 };            // victory: the quiet bars it settles into, and their length
const BAR = 94 / 48, HALLS = ["iron", "stone", "gold"];
const TRACKS = ["title", "table", "campaign", "victory", "defeat"];
// the sprite opens with a tick at 0.1 s: finding it gives the decoder's offset. Then [start, length] for every variation (written by tools/music/sfx.py)
const TICK = 0.1;
const SPRITE = { tap: [[0.4, 0.1618], [0.632, 0.1632], [0.865, 0.1629], [1.098, 0.1509]], select: [[1.319, 0.1931], [1.582, 0.1912]], deselect: [[1.843, 0.2135], [2.126, 0.2056]], deal: [[2.402, 0.2671], [2.739, 0.2867], [3.096, 0.3079], [3.474, 0.281]], flip: [[3.825, 0.2954], [4.19, 0.3029], [4.563, 0.3159], [4.949, 0.3239]], strike: [[5.343, 1.2515], [6.664, 1.371], [8.105, 1.2861], [9.461, 1.2779]], pierce: [[10.809, 1.209], [12.088, 1.2937]], block: [[13.452, 1.3797], [14.902, 1.3697], [16.342, 1.3406]], coin: [[17.753, 0.3028], [18.126, 0.3075], [18.504, 0.3031], [18.877, 0.3117]], coins: [[19.259, 0.4938], [19.823, 0.5859], [20.479, 0.4804]], heal: [[21.029, 2.6227]], hurt: [[23.722, 1.2], [24.992, 1.1436], [26.206, 1.1072]], knockout: [[27.383, 2.3617]], burn: [[29.815, 1.2056], [31.091, 1.209]], buy: [[32.37, 0.4827], [32.923, 0.4916]], shuffle: [[33.485, 0.8203], [34.375, 0.8366]], throne: [[35.282, 3.7773]], win: [[39.129, 2.8122]], lose: [[42.011, 3.1447]], error: [[45.226, 0.2564]], turn: [[45.552, 1.7935], [47.416, 1.6049]], lock: [[49.091, 0.264], [49.425, 0.2664]], page: [[49.761, 0.4097], [50.241, 0.4494], [50.76, 0.4862]], achievement: [[51.316, 2.9519]], drum: [[54.338, 1.2865], [55.695, 1.2097], [56.975, 1.3056]] };
const TUNED = new Set(["heal", "throne", "win", "lose", "turn", "achievement"]);      // these keep their pitch
const DUCK = { throne: [0.35, 2.4], win: [0.4, 1.6], knockout: [0.45, 1.2], lose: [0.45, 1.6], achievement: [0.6, 1.3] };   // music level, for how long
const VOICES = 18;

const url = name => new URL(`../audio/${name}.mp3`, import.meta.url).href;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, +x || 0));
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
  const want = { base: x => 1 - 0.14 * x, pulse: x => ease(x, 0.1, 0.6), peril: x => ease(x, 0.42, 0.95), hall: () => 1 };
  const nextBar = m => { const t = ctx.currentTime, b = Math.ceil((t - m.t0) / BAR + 0.02); return Math.max(t, m.t0 + b * BAR); };

  function layer(m, key, name, v) { // a loop that joins the others exactly where they are
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = m.bufs[name]; src.loop = true; src.loopStart = seam(src.buffer, PAD - 0.1, LOOP[name]); src.loopEnd = src.loopStart + LOOP[name];
    g.gain.value = v; src.connect(g).connect(m.in); const t = Math.max(m.t0, ctx.currentTime + 0.06); let at = PAD + (t - m.t0) % LOOP[name]; if (at >= src.loopEnd) at -= LOOP[name]; src.start(t, at);
    return m.layers[key] = { src, g, name };
  }
  async function join(m, key, name) { // fetch a layer, then let it in on a bar line
    if (m.layers[key]?.name === name || m.coming[key] === name) return; m.coming[key] = name;
    try {
      const b = await load(name); if (now !== m || !ready() || m.coming[key] !== name) return; m.bufs[name] = b;
      const old = m.layers[key]; if (old) { glide(old.g.gain, 0, nextBar(m), 0.5); old.src.stop(ctx.currentTime + BAR + 4); if (old.name !== name) { buffers.delete(old.name); delete m.bufs[old.name]; } }
      const l = layer(m, key, name, 0); glide(l.g.gain, want[key](heat()), nextBar(m), key === "hall" ? 0.9 : 0.6);
    } catch { /* that layer stays silent */ } finally { if (m.coming[key] === name) delete m.coming[key]; }
  }
  function blend() { // who plays, for the tension there is
    const m = now; if (!m || m.name !== "table" || !ready()) return; const x = heat(), at = nextBar(m);
    if (x > 0.05) join(m, "pulse", "table-pulse"); if (x > 0.25) join(m, "peril", "table-peril");
    for (const k in m.layers) if (k !== "hall") glide(m.layers[k].g.gain, want[k](x), at, 0.65);
    if (hall) return void join(m, "hall", `hall-${hall}`); delete m.coming.hall; if (m.layers.hall) { const h = m.layers.hall; glide(h.g.gain, 0, at, 0.5); h.src.stop(at + 4); delete m.layers.hall; delete m.bufs[h.name]; buffers.delete(h.name); }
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
    const first = name === "table" ? "table-base" : name;
    let b; try { b = await load(first); } catch { return; }
    if (mine !== turn || !ready()) { if (wanted !== name && now?.name !== name) buffers.delete(first); return; }
    const once = name === "victory" || name === "defeat", since = ctx.currentTime - heard.at, wait = (name === "victory" && heard.name === "win") || (name === "defeat" && heard.name === "lose") ? Math.max(0, 1.1 - since) : 0;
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
    if (who === "coins") { o.gain = 0.9 + 0.05 * Math.min(more, 6); for (let i = 0; i < Math.min(6, Math.round(more)); i++) one(sprite, "coin", t + 0.07 + i * (0.05 + Math.random() * 0.03), { rate: pitch * (1 + 0.06 * ((i * 2) % 5) / 2), gain: 0.55, pan: Math.random() * 0.8 - 0.4 }); }
    if (["strike", "pierce", "hurt", "block", "burn", "drum"].includes(name)) { o.gain = Math.min(1.7, 0.92 + 0.13 * more); o.rate = pitch * (1 - 0.022 * Math.min(more, 5)); if (size >= 3 && name !== "drum" && name !== "burn") one(sprite, "drum", t + (name === "strike" ? 0.085 : 0.01), { rate: 0.94, gain: Math.min(0.9, 0.3 + 0.1 * more) }); }
    one(sprite, who, t, o);
    const big = DUCK[name]; if (big) { glide(duck.gain, big[0], t, 0.05); duck.gain.setTargetAtTime(1, t + big[1], 0.5); }
    if (name === "win" || name === "lose") heard = { name, at: t };
  }

  // ---------- waking and sleeping ----------
  function open() {
    try { ctx = new AC({ latencyHint: "interactive" }); } catch { try { ctx = new AC(); } catch { broken = true; return; } }
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch { /* iPhone only: leave the silent switch and other music alone */ }
    const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -5; safe.knee.value = 4; safe.ratio.value = 12; safe.attack.value = 0.002; safe.release.value = 0.16; safe.connect(ctx.destination);
    bus = ctx.createGain(); duck = ctx.createGain(); sfxBus = ctx.createGain(); duck.connect(bus).connect(safe); sfxBus.connect(safe); bus.gain.value = 1.3 * loudness(setting("music", 0.5)); sfxBus.gain.value = 1.2 * loudness(setting("sfx", 0.8));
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
    if (k === "sfx") { glide(sfxBus.gain, 1.2 * loudness(v), ctx.currentTime, 0.03); if (v > 0 && !sprite) sounds().catch(() => {}); }
    if (k === "music") { glide(bus.gain, 1.3 * loudness(v), ctx.currentTime, 0.06); if ((v > 0 ? wanted : null) !== (now?.name ?? null)) follow(); }
  }));

  return {
    unlock: wake,
    /** "title" | "table" | "campaign" | "victory" | "defeat" | null; "tension" is the table at 0.8 */
    music: quiet(t => {
      const name = t === "tension" ? "table" : t || null; if (name && !TRACKS.includes(name)) return;
      lift = t === "tension" ? 0.8 : 0; wanted = name;
      if (stopped) return wake(); if (ctx) follow(); else if (name && !broken && setting("music", 0.5) > 0) file(name === "table" ? "table-base" : name).catch(() => {});      // fetched before the first touch, played after it
    }),
    /** 0 calm … 1 deadly: layers come in on the next bar line, over about two seconds */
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
