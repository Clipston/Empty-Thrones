// Music and sounds, all synthesised. `createAudio(app)` is the game's audio; `buildEngine(ctx)` builds the same graph on
// any BaseAudioContext, which is how dev tests render it offline.
// Three layers: BANK (samples computed in plain JS: plucked strings, bells, blades, drums, choir),
// instruments (a few short-lived nodes per note), and SFX / TRACKS (what is played).

// ---------- small helpers ----------
const TAU = Math.PI * 2, SR = 44100, LOW = 22050;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return PC[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12 * (+m[3] + 1); };
const hz = m => 440 * 2 ** ((m - 69) / 12);
// "D4:2 A4 _:.5" -> [{ m, at, d }], lengths in beats, _ is a rest
const phrase = s => { let at = 0; const out = []; for (const w of s.trim().split(/[\s|]+/)) { const [n, d = "1"] = w.split(":"); if (n !== "_") out.push({ m: midi(n), at, d: +d }); at += +d; } out.beats = at; return out; };

// ---------- the sample bank: name -> { sr, data } ----------
const rnd = () => Math.random() * 2 - 1;
function norm(d, peak = 0.9) { let m = 0, dc = 0; for (const x of d) dc += x; dc /= d.length; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i] -= dc)); const k = peak / (m || 1); for (let i = 0; i < d.length; i++) d[i] *= k; return d; }
function fadeEnds(d, a, b) { for (let i = 0; i < a; i++) d[i] *= i / a; for (let i = 0; i < b; i++) d[d.length - 1 - i] *= i / b; return d; }

// Karplus-Strong string, tuned with an allpass; soft = how many times the pluck noise is smoothed
function pluck(m, { ring, damp, soft, pick, len, body }) {
  const f = hz(m), P = SR / f, S = damp, n = Math.floor(P - S - 0.1), fr = P - S - n, c = (1 - fr) / (1 + fr);
  const N = Math.floor(SR * len), out = new Float32Array(N), line = new Float32Array(n), g = 10 ** (-3 / (f * ring));
  for (let i = 0; i < n; i++) line[i] = rnd();
  for (let k = 0; k < soft; k++) { let p = line[n - 1]; for (let i = 0; i < n; i++) { const x = line[i]; line[i] = (x + p) / 2; p = x; } }
  const src = line.slice(), off = Math.max(1, Math.round(n * pick)); let mean = 0;
  for (let i = 0; i < n; i++) mean += (line[i] = src[i] - 0.9 * src[(i + off) % n]);
  for (let i = 0; i < n; i++) line[i] -= mean / n;
  let j = 0, x1 = 0, l1 = 0, a1 = 0;
  for (let i = 0; i < N; i++) {
    const x = line[j], l = (1 - S) * x + S * x1, a = c * l + l1 - c * a1; x1 = x; l1 = l; a1 = a;
    line[j] = a * g; out[i] = a; if (++j === n) j = 0;
  }
  norm(out, 0.8);
  if (body) for (const [bf, ba, bt] of [[108, 0.5, 0.09], [212, 0.35, 0.06], [395, 0.2, 0.035]]) for (let i = 0, e = Math.min(N, SR * bt * 3); i < e; i++) out[i] += body * ba * Math.sin(TAU * bf * i / SR) * Math.exp(-i / SR / bt * 2.5);
  return { sr: SR, data: fadeEnds(norm(out, 0.8), 24, Math.floor(SR * 0.25)) };
}
// struck object: a sum of decaying partials [hz, level, seconds to -60 dB], with a noise tick at the front
function modal(modes, len, { sr = SR, tick = 0, tickMs = 4, drop = 0, dropT = 0.03, peak = 0.9 } = {}) {
  const N = Math.floor(sr * len), out = new Float32Array(N);
  for (const [f, a, t60] of modes) {
    if (f > sr * 0.45) continue;
    const k = 6.908 / t60 / sr, end = Math.min(N, Math.ceil(t60 * 1.3 * sr)); let ph = 0;
    for (let i = 0; i < end; i++) { ph += TAU * f * (drop ? 1 + drop * Math.exp(-i / sr / dropT) : 1) / sr; out[i] += a * Math.sin(ph) * Math.exp(-i * k); }
  }
  if (tick) { let p = 0; const e = Math.min(N, Math.floor(sr * tickMs * 0.006)); for (let i = 0; i < e; i++) { const x = rnd(); out[i] += tick * (x - p) * 0.7 * Math.exp(-i / sr / (tickMs / 1000)); p = x * 0.6; } }
  return { sr, data: fadeEnds(norm(out, peak), 12, Math.floor(sr * Math.min(0.1, len / 4))) };
}
function ifft(re, im) { // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, cs = new Float64Array(h), sn = new Float64Array(h); for (let k = 0; k < h; k++) { cs[k] = Math.cos(TAU * k / len); sn[k] = Math.sin(TAU * k / len); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const a = i + k, b = a + h, xr = re[b] * cs[k] - im[b] * sn[k], xi = re[b] * sn[k] + im[b] * cs[k]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; }
  }
}
// many players on one note: each harmonic is smeared over a narrow band, so three seconds loop without a seam or a beat
function ensemble(m, { amp, cents }) {
  const N = 65536, re = new Float64Array(N), im = new Float64Array(N), f0 = hz(m);
  for (let h = 1; h * f0 < LOW * 0.42; h++) {
    const f = h * f0, a = amp(h, f), sig = Math.max(0.5, f0 * (2 ** (cents / 1200) - 1) * h ** 0.85 * N / LOW), mid = f * N / LOW, w = Math.ceil(sig * 3.2);
    if (a < 1e-4) continue;
    for (let b = Math.max(1, Math.floor(mid - w)); b <= mid + w && b < N / 2; b++) { const g = a / Math.sqrt(sig) * Math.exp(-(((b - mid) / sig) ** 2) / 2), p = Math.random() * TAU; re[b] += g * Math.cos(p); im[b] += g * Math.sin(p); }
  }
  ifft(re, im);
  let s = 0; for (let i = 0; i < N; i++) s += re[i] * re[i]; const k = 0.18 / Math.sqrt(s / N), d = new Float32Array(N);
  for (let i = 0; i < N; i++) d[i] = clamp(re[i] * k, -1, 1);
  return { sr: LOW, data: d };
}
const hump = (f, c, w) => Math.exp(-(((f - c) / w) ** 2));
const strew = (list, d = 0.04) => list.map(([f, a, t]) => [f * (1 + rnd() * d), a * (0.8 + Math.random() * 0.4), t]);

const BANK = {
  noise() { const d = new Float32Array(SR * 2); for (let i = 0; i < d.length; i++) d[i] = rnd() * 0.8; return { sr: SR, data: d }; },
  lute: m => pluck(m, { ring: clamp(3.4 - (m - 38) * 0.035, 1.3, 3.4), damp: 0.32, soft: 2, pick: 0.17, len: 2.4, body: 0.5 }),
  harp: m => pluck(m, { ring: clamp(5.5 - (m - 38) * 0.05, 2.2, 5.5), damp: 0.2, soft: m < 60 ? 7 : 4, pick: 0.42, len: 3.4, body: 0.15 }),
  choir: m => ensemble(m, { cents: 17, amp: (h, f) => (0.05 + hump(f, 520, 210) + 0.55 * hump(f, 940, 260) + 0.16 * hump(f, 2550, 420) + 0.08 * hump(f, 3300, 420)) / h ** 0.7 * (h === 1 ? 1.5 : 1) }),
  gurdy: m => ensemble(m, { cents: 7, amp: (h, f) => (0.35 + hump(f, 480, 260) + 0.7 * hump(f, 1150, 380) + 0.35 * hump(f, 2300, 600)) / h ** 0.85 * (h % 2 ? 1 : 0.8) }),
  bell: () => modal([[73.4, 0.55, 7.5], [146.8, 0.7, 5], [147.5, 0.25, 4.6], [176.2, 0.75, 3.8], [220.6, 0.3, 2.6], [293.4, 1, 3], [294.3, 0.3, 2.8], [369, 0.22, 1.7], [391, 0.25, 1.6], [441, 0.3, 1.4], [588, 0.35, 1.2], [784, 0.22, 0.8], [1002, 0.16, 0.55], [1290, 0.1, 0.4], [1660, 0.07, 0.3]], 6, { sr: LOW, tick: 0.12, tickMs: 5 }),
  sword: () => modal(strew([[1130, 0.35, 0.9], [1710, 0.5, 1.3], [2390, 0.75, 1.5], [2417, 0.4, 1.3], [3180, 0.9, 1.2], [3950, 0.55, 1.05], [4010, 0.35, 0.9], [4870, 0.6, 0.8], [5960, 0.45, 0.6], [7240, 0.35, 0.45], [8630, 0.25, 0.32], [10400, 0.16, 0.22]], 0.025), 1.7, { tick: 2.6, tickMs: 7 }),
  iron: () => modal(strew([[172, 0.9, 0.34], [283, 1, 0.42], [437, 0.8, 0.36], [618, 0.7, 0.3], [905, 0.5, 0.24], [1340, 0.42, 0.2], [1985, 0.3, 0.15], [2870, 0.18, 0.1]]), 0.7, { tick: 1.4, tickMs: 5 }),
  coin: () => modal(strew([[2350, 0.35, 0.3], [3420, 1, 0.5], [3466, 0.4, 0.42], [5230, 0.7, 0.4], [7050, 0.5, 0.28], [9400, 0.32, 0.18], [11900, 0.16, 0.1]], 0.02), 0.7, { tick: 0.7, tickMs: 1.5 }),
  wood: () => modal(strew([[395, 1, 0.075], [920, 0.55, 0.05], [1540, 0.35, 0.035], [2480, 0.2, 0.022]]), 0.16, { tick: 0.5, tickMs: 1.6 }),
  drum: () => modal([[82, 1, 0.75], [131, 0.42, 0.42], [176, 0.3, 0.32], [217, 0.18, 0.24], [262, 0.12, 0.18]], 1.1, { tick: 0.35, tickMs: 9, drop: 0.28, dropT: 0.03 }),
  rim: () => modal([[236, 0.5, 0.16], [385, 0.8, 0.13], [560, 0.6, 0.1], [812, 0.45, 0.07], [1250, 0.25, 0.05]], 0.3, { tick: 1, tickMs: 6 }),
  bigdrum: () => modal([[47, 1, 1.7], [75, 0.5, 0.9], [101, 0.35, 0.65], [139, 0.2, 0.4], [188, 0.12, 0.3]], 2.2, { tick: 0.3, tickMs: 14, drop: 0.7, dropT: 0.045 }),
  crackle() { // fire: random snaps of different size over a soft flutter
    const N = Math.floor(SR * 1.5), d = new Float32Array(N); let lp = 0, fl = 0;
    for (let i = 0; i < N; i++) { fl += (Math.random() - fl) * 0.0009; lp += (rnd() - lp) * 0.09; d[i] = lp * fl * 0.5; }
    for (let k = 0; k < 85; k++) { const at = Math.floor(Math.random() ** 0.8 * (N - 1500)), a = 0.12 + Math.random() ** 4 * 0.9, f = 900 + Math.random() * 4200, t = 0.0012 + Math.random() * 0.005; for (let i = 0; i < 1400; i++) d[at + i] += a * (0.5 * Math.sin(TAU * f * i / SR) + 0.5 * rnd()) * Math.exp(-i / SR / t); }
    return { sr: SR, data: fadeEnds(norm(d), 1500, 14000) };
  },
  riffle() { // two halves of a pack falling together, then the push
    const N = Math.floor(SR * 0.8), d = new Float32Array(N); let t = 0.02;
    for (let k = 0; k < 26; k++) { t += 0.0215 - k * 0.00035 + Math.random() * 0.005; const at = Math.floor(t * SR), a = 0.35 + 0.5 * Math.sin(Math.PI * (k + 1) / 27) + Math.random() * 0.15, f = 700 + Math.random() * 500; let p = 0; for (let i = 0; i < 700 && at + i < N; i++) { p += (rnd() - p) * 0.55; d[at + i] += a * (p * 0.8 + 0.35 * Math.sin(TAU * f * i / SR)) * Math.exp(-i / SR / 0.0032); } }
    return { sr: SR, data: fadeEnds(norm(d), 60, 800) };
  },
  paper() { // a leaf turning: rough, uneven noise that opens and settles
    const N = Math.floor(SR * 0.55), d = new Float32Array(N); let a = 0, to = 0, lp = 0;
    for (let i = 0; i < N; i++) { if (i % 260 === 0) to = Math.random() ** 2; a += (to - a) * 0.006; const x = i / N, x0 = rnd(); lp += (x0 - lp) * 0.35; d[i] = (x0 - lp * 0.7) * (0.25 + a) * Math.sin(Math.PI * x ** 0.7) ** 1.5; }
    return { sr: SR, data: fadeEnds(norm(d), 200, 900) };
  },
};
const VARIANTS = { sword: 2, iron: 2, coin: 3, wood: 2, crackle: 2, riffle: 2, paper: 2 };
const STEP = { lute: [38, 4, 86], harp: [38, 4, 86], choir: [45, 7, 73], gurdy: [38, 7, 59] };
const nearest = (kind, m) => { const [a, s, b] = STEP[kind]; return clamp(a + s * Math.round((m - a) / s), a, b); };
const make = key => { const [k, a] = key.split(":"); return BANK[k](k in STEP ? +a : undefined); };
// worth having ready before the first tap, most wanted first
const WARM = ["noise", "wood:0", "wood:1", "gurdy:38", "gurdy:45", "gurdy:52", "choir:52", "choir:59", "choir:66", "harp:62", "harp:66", "harp:70", "harp:74", "harp:58", "harp:54", "harp:50", "harp:46", "harp:42", "harp:38",
  "lute:38", "lute:42", "lute:46", "lute:50", "lute:54", "lute:58", "lute:62", "bell", "drum", "rim", "bigdrum", "coin:0", "coin:1", "coin:2", "sword:0", "sword:1", "iron:0", "iron:1", "riffle:0", "riffle:1", "paper:0", "paper:1", "crackle:0", "crackle:1", "choir:45", "choir:73", "harp:78", "harp:82"];
const ready = new Map();   // computed before there is a context to hold them

function hall(ctx) { // a stone hall: short gap, a few hard reflections, then a tail that darkens as it dies
  const sr = ctx.sampleRate, N = Math.floor(sr * 2.1), b = ctx.createBuffer(2, N, sr), pre = Math.floor(sr * 0.016);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0, hp = 0;
    for (let i = pre; i < N; i++) { const t = (i - pre) / sr, k = 0.62 * Math.exp(-t * 1.5) + 0.05; lp += (rnd() - lp) * k; hp += (lp - hp) * 0.012; d[i] = (lp - hp) / Math.sqrt(k) * Math.exp(-t * 2.9) * Math.min(1, t * 60 + 0.1); }
    for (const [ms, a] of [[17, 0.9], [23, -0.7], [31, 0.6], [41, -0.5], [53, 0.45], [71, 0.35]]) d[Math.floor(sr * (ms + c * 2.3 + Math.random()) / 1000)] += a * 1.4;
    for (let i = 0; i < sr * 0.2; i++) d[N - 1 - i] *= i / (sr * 0.2);
  }
  return b;
}

// ---------- the graph ----------
const VOL = v => clamp(+v || 0, 0, 1) ** 1.25;
export function buildEngine(ctx, { music: musicVol = 0.5, sfx: sfxVol = 0.8 } = {}) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q = 0.7, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  const panner = (p, to) => { if (!ctx.createStereoPanner) return gain(1, to); const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };

  // master: rumble filter -> compressor -> soft ceiling (nothing can pass 0.97)
  const shaper = ctx.createWaveShaper(), curve = new Float32Array(4097);
  for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); }
  shaper.curve = curve; shaper.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 10; comp.attack.value = 0.003; comp.release.value = 0.22;
  comp.connect(gain(0.5 * 0.88, shaper));                  // 0.5 for the shaper's range; the compressor's own make-up gain does the rest
  const master = filt("highpass", 24, 0.7, comp);
  const conv = ctx.createConvolver(); conv.buffer = hall(ctx); conv.connect(gain(0.9, master));
  const bus = v => ({ dry: gain(v, master), wet: gain(v, conv) });
  const sfxBus = bus(VOL(sfxVol)), musBus = bus(VOL(musicVol));
  const duckDry = gain(1, musBus.dry), duckWet = gain(1, musBus.wet);
  const setBus = (b, v) => { for (const n of [b.dry, b.wet]) { n.gain.cancelScheduledValues(ctx.currentTime); n.gain.setTargetAtTime(VOL(v), ctx.currentTime, 0.04); } };
  const duck = (to, hold) => { const t = ctx.currentTime; for (const n of [duckDry, duckWet]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(to, t, 0.08); n.gain.setTargetAtTime(1, t + hold, 0.7); } };

  const bufs = new Map();
  function buf(key) {
    let b = bufs.get(key); if (b) return b;
    const { sr, data } = ready.get(key) || make(key); ready.delete(key);
    b = ctx.createBuffer(1, data.length, sr); b.getChannelData(0).set(data); bufs.set(key, b); return b;
  }
  const any = k => k in VARIANTS ? `${k}:${Math.floor(Math.random() * VARIANTS[k])}` : k;

  // A group owns every source that sounds inside it; when the last one ends its nodes are let go
  const stats = { live: 0, peak: 0, made: 0 };
  function group(onEmpty) { return { live: new Set(), later: [], sealed: false, onEmpty }; }
  function own(grp, src, t0, t1, nodes, offset) {
    grp.live.add(src); stats.made++; stats.peak = Math.max(stats.peak, ++stats.live);
    src.onended = () => { src.onended = null; stats.live--; src.disconnect(); for (const n of nodes) n.disconnect(); grp.live.delete(src); if (grp.sealed && !grp.live.size) grp.onEmpty?.(); };
    offset === undefined ? src.start(t0) : src.start(t0, offset); src.stop(t1);
  }

  // ---------- instruments: ch = { in: node, grp } ----------
  // a bank sample, struck once
  function hit(ch, key, t, { rate = 1, g = 1, pan = 0, lp = 0, dur = 0 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = buf(any(key)); s.playbackRate.value = rate;
    const out = pan ? panner(pan, ch.in) : null, a = gain(g, out || ch.in), f = lp ? filt("lowpass", lp, 0.5, a) : null; s.connect(f || a);
    let end = t + s.buffer.duration / rate;
    if (dur && t + dur < end) { end = t + dur; a.gain.setValueAtTime(g, t); a.gain.setValueAtTime(g, t + dur * 0.3); a.gain.linearRampToValueAtTime(0, end); }
    own(ch.grp, s, t, end + 0.02, [a, f, out].filter(Boolean));
  }
  function string(ch, kind, m, t, g, o = {}) { const b = nearest(kind, m); hit(ch, `${kind}:${b}`, t, { ...o, rate: 2 ** ((m - b) / 12 + rnd() * 0.0015), g }); }
  // a held note from the ensemble samples: two readings of it, left and right
  function pad(ch, kind, m, t, dur, g, { a = 1, r = 1.2, width = 0.55, swell = 0 } = {}) {
    if (t + dur <= ctx.currentTime + 0.1) return; if (t < ctx.currentTime) { dur -= ctx.currentTime - t; t = ctx.currentTime; }
    a = Math.min(a, dur * 0.6); const e = gain(0, ch.in), b = nearest(kind, m), end = t + dur + r;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a);
    if (swell) for (let x = t + a, up = false; x + swell < t + dur; x += swell, up = !up) e.gain.linearRampToValueAtTime(up ? g : g * 0.72, x + swell);
    else e.gain.setValueAtTime(g, t + Math.max(a, dur));
    e.gain.linearRampToValueAtTime(0, end);
    [-1, 1].forEach((side, i) => {
      const s = ctx.createBufferSource(); s.buffer = buf(`${kind}:${b}`); s.loop = true; s.playbackRate.value = 2 ** ((m - b + side * 0.03) / 12);
      const p = panner(side * width, e); s.connect(p); own(ch.grp, s, t, end + 0.03, i ? [p, e] : [p], Math.random() * 2.8);
    });
  }
  // filtered noise with a moving centre
  function swish(ch, t, dur, { f0 = 1500, f1 = f0, q = 1, g = 0.3, type = "bandpass", at = 0.35, pan = 0 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = buf("noise"); s.loop = true; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const p = panner(pan, ch.in), a = gain(0, p), f = filt(type, f0, q, a); s.connect(f);
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + dur * at); a.gain.setTargetAtTime(0, t + dur * at, dur * (1 - at) / 4); a.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    own(ch.grp, s, t, t + dur + 0.08, [f, a, p], Math.random() * 1.9);
  }
  // a falling sine: the weight under a blow
  function thump(ch, t, f0, f1, dur, g) {
    const o = ctx.createOscillator(), a = gain(0, ch.in); o.connect(a);
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.4);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.004); a.gain.setTargetAtTime(0, t + 0.012, dur / 5); a.gain.linearRampToValueAtTime(0, t + dur);
    own(ch.grp, o, t, t + dur + 0.02, [a]);
  }
  // iron bending: a rough, sinking tone heard through two resonances
  function groan(ch, t, dur, f0, f1, g) {
    const a = gain(0, ch.in), o = ctx.createOscillator(), m = ctx.createOscillator(), md = gain(f0 * 0.16, o.frequency); o.type = "sawtooth"; m.type = "triangle"; m.connect(md);
    const fs = [[5.2, 5], [12.5, 8]].map(([k, q]) => { const f = filt("bandpass", f0 * k, q, a); o.connect(f); f.frequency.setValueAtTime(f0 * k, t); f.frequency.exponentialRampToValueAtTime(f1 * k * 1.2, t + dur); return f; });
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + dur * 0.18); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    m.frequency.setValueAtTime(34, t); m.frequency.exponentialRampToValueAtTime(9, t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + dur * 0.22); a.gain.setValueAtTime(g, t + dur * 0.6); a.gain.linearRampToValueAtTime(0, t + dur);
    own(ch.grp, o, t, t + dur + 0.02, [...fs, a]); own(ch.grp, m, t, t + dur + 0.02, [md]);
  }
  // Blown and bowed lines are one player per phrase, so notes join up. notes: [{ m, at, d }] in beats.
  const WAVE = { recorder: [1, 0.09, 0.2, 0.03, 0.055, 0.012, 0.015], viol: [1, 0.72, 0.6, 0.5, 0.3, 0.32, 0.22, 0.16, 0.18, 0.11, 0.09, 0.08, 0.05, 0.05, 0.03], horn: [0.75, 1, 0.85, 0.62, 0.45, 0.3, 0.2, 0.13, 0.08, 0.05, 0.03] };
  const BLOW = {
    recorder: { on: 0.028, off: 0.05, glide: 0.007, vib: 9, rate: 4.7, breath: 0.16, lp: 5200, legato: 0.93 },
    viol: { on: 0.11, off: 0.13, glide: 0.022, vib: 11, rate: 5.2, breath: 0.035, lp: 1900, legato: 1 },
    horn: { on: 0.03, off: 0.07, glide: 0.004, vib: 4, rate: 4.4, breath: 0.03, lp: 900, legato: 0.86 },
  };
  const waves = {};
  function wave(k) { if (!waves[k]) { const im = new Float32Array(WAVE[k].length + 1); WAVE[k].forEach((v, i) => { im[i + 1] = v; }); waves[k] = ctx.createPeriodicWave(new Float32Array(im.length), im); } return waves[k]; }
  function line(ch, kind, notes, t0, beat, g, { up = 0, grace = 0 } = {}) {
    const B = BLOW[kind], ns = notes.filter(n => t0 + n.at * beat >= ctx.currentTime - 0.01); if (!ns.length) return;
    const last = ns[ns.length - 1], start = Math.max(ctx.currentTime, t0 + ns[0].at * beat), end = t0 + (last.at + last.d) * beat + B.off * 8;
    const a = gain(0, ch.in), f = filt("lowpass", B.lp, 0.6, a), o = ctx.createOscillator(); o.setPeriodicWave(wave(kind)); o.connect(f);
    const v = ctx.createOscillator(), vd = gain(0, o.detune); v.frequency.value = B.rate * (0.95 + Math.random() * 0.1); v.connect(vd);
    const br = ctx.createBufferSource(), bg = gain(B.breath, a), bf = filt("bandpass", 2200, 0.8, bg); br.buffer = buf("noise"); br.loop = true; br.connect(bf);
    a.gain.setValueAtTime(0, start); o.frequency.setValueAtTime(hz(ns[0].m + up), start);
    ns.forEach((n, i) => {
      const t = Math.max(start, t0 + n.at * beat), d = n.d * beat, fr = hz(n.m + up), hold = t + d * B.legato, lv = g * (n.v || 1) * (0.92 + Math.random() * 0.12);
      if (grace && d > 0.7 && Math.random() < grace) { o.frequency.setTargetAtTime(hz(n.m + up + (n.m % 12 === 4 || n.m % 12 === 11 ? 1 : 2)), t, B.glide); o.frequency.setTargetAtTime(fr, t + 0.075, B.glide); }
      else if (i) o.frequency.setTargetAtTime(fr, t, B.glide);
      bf.frequency.setTargetAtTime(clamp(fr * 2.6, 900, 4500), t, 0.02);
      a.gain.setTargetAtTime(lv, t, B.on); if (d > 1.2) a.gain.setTargetAtTime(lv * 0.82, t + d * 0.5, d * 0.2);
      if (kind === "horn") { f.frequency.setTargetAtTime(B.lp * 2.6, t, 0.03); f.frequency.setTargetAtTime(B.lp * 1.5, t + 0.12, 0.15); }
      const next = ns[i + 1], tied = next && next.at - (n.at + n.d) < 0.01;
      a.gain.setTargetAtTime(tied ? lv * (kind === "viol" ? 0.6 : 0.25) : 0, tied ? hold - (B.legato === 1 ? 0.05 : 0) : hold, tied ? 0.016 : B.off);
      vd.gain.setTargetAtTime(0, t, 0.02); if (d > 0.75) vd.gain.setTargetAtTime(B.vib, t + 0.3, 0.3);
    });
    a.gain.linearRampToValueAtTime(0, end);
    own(ch.grp, o, start, end + 0.03, [f, a]); own(ch.grp, v, start, end + 0.03, [vd]); own(ch.grp, br, start, end + 0.03, [bf, bg], Math.random() * 1.9);
  }
  const I = { hit, string, pad, swish, thump, groan, line };

  // ---------- sounds ----------
  const MAX = 28, voices = [], lastAt = {};
  function drop(v) { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }
  function steal(v) { const t = ctx.currentTime; drop(v); v.in.gain.cancelScheduledValues(t); v.in.gain.setTargetAtTime(0, t, 0.012); for (const s of v.grp.live) try { s.stop(t + 0.08); } catch (e) {} }
  function play(name, { n, pitch = 1, at = 0 } = {}) {
    const S = SFX[name]; if (!S) return false;
    const t = ctx.currentTime + Math.max(0, at) + 0.004; if (!at && t - (lastAt[name] ?? -9) < 0.028) return false; lastAt[name] = t; // two of the same in one frame are one
    const v = { in: gain(S.g * (0.93 + Math.random() * 0.14)), big: S.big }, send = gain(S.wet ?? 0.15, sfxBus.wet); v.in.connect(sfxBus.dry); v.in.connect(send);
    v.grp = group(() => { v.in.disconnect(); send.disconnect(); drop(v); });
    S.f({ ...bound(v), t, n: clamp(Number(n) || S.n || 1, 1, 12), k: clamp(+pitch || 1, 0.25, 4) * (1 + rnd() * (S.vary ?? 0.03)) });
    v.grp.sealed = true; voices.push(v);
    const count = () => voices.reduce((s, x) => s + x.grp.live.size, 0);
    while (count() > MAX && voices.length > 1) steal(voices.find(x => x !== v && !x.big) || voices.find(x => x !== v));
    if (S.duck) duck(S.duck[0], S.duck[1]);
    return true;
  }
  const bound = ch => { const o = {}; for (const k in I) o[k] = (...a) => I[k](ch, ...a); return o; };

  // ---------- music ----------
  let cur = null; const insts = new Set();
  function start(name, { delay = 0, fade = 1.2 } = {}) {
    const T = TRACKS[name], beat = 60 / T.bpm, bar = beat * T.beats, now = ctx.currentTime, dry = gain(0, duckDry), wet = gain(0, duckWet);
    // table and tension share one clock and one harmony, so either can take over mid-phrase
    const kin = cur && T.kin && TRACKS[cur.name].kin === T.kin ? cur : null;
    const t0 = kin ? kin.t0 : now + 0.12 + delay, x = { name, T, t0, bar, next: 0, dead: false, from: 0, to: 0, a: now, b: now, live: true };
    if (kin) x.next = Math.max(0, Math.floor((now - t0) / bar / 8) * 8);
    x.grp = group(); x.grp.sealed = false; const chans = {}, strips = [];
    for (const k in T.mix) { const [g, pan, send, lp] = T.mix[k], out = panner(pan, dry), s = gain(send, wet), i = gain(g, out); i.connect(s); let inn = i; if (lp) inn = filt("lowpass", lp, 0.5, i); strips.push(out, s, i, inn); chans[k] = { in: inn, grp: x.grp }; }
    x.play = i => {
      const at = t0 + i * bar, soon = t => t >= ctx.currentTime - 0.005, hum = () => Math.random() * 0.012;
      T.bar({
        i, beat, bar, at, once: (k, f) => { x.memo ??= {}; if (!(k in x.memo)) x.memo[k] = f(); return x.memo[k]; },
        str: (c, kind, m, b, v) => { const t = at + b * beat + hum(); if (soon(t)) string(chans[c], kind, m, t, v * (0.86 + Math.random() * 0.24)); },
        hit: (c, key, b, v, o = {}) => { const t = at + b * beat + hum() * 0.5; if (soon(t)) hit(chans[c], key, t, { ...o, rate: (o.rate || 1) * (1 + rnd() * 0.012), g: v * (0.85 + Math.random() * 0.25) }); },
        pad: (c, kind, m, b, d, v, o) => pad(chans[c], kind, m, at + b * beat, d * beat, v, o),
        line: (c, kind, notes, v, o) => line(chans[c], kind, notes, at, beat, v, o),
      });
    };
    x.fade = (to, secs) => {
      const t = ctx.currentTime, v = x.level(); x.from = v; x.to = to; x.a = t; x.b = t + secs;
      for (const g of [dry, wet]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(to, t + secs); }
    };
    x.level = () => { const t = ctx.currentTime; return t >= x.b ? x.to : x.from + (x.to - x.from) * (t - x.a) / (x.b - x.a); };
    x.kill = () => { x.dead = true; insts.delete(x); for (const s of [...x.grp.live]) try { s.stop(); } catch (e) {} for (const n of [...strips, dry, wet]) n.disconnect(); };
    x.fade(1, fade); insts.add(x); return x;
  }
  function music(name, { fade = 1.5, delay = 0 } = {}) {
    if (name && !TRACKS[name]) return;
    if ((cur && cur.name) === (name || null)) return;
    const old = cur, back = [...insts].find(x => x.name === name && !x.dead);
    const nu = !name ? null : back || start(name, { delay, fade: fade * 0.75 });
    if (old) { old.live = false; old.fade(0, fade); }
    if (back) { back.live = true; back.fade(1, fade * 0.75); }
    cur = nu; tick();
  }
  // write out every bar that starts within `ahead` seconds; called from a timer
  function tick(ahead = 1.1) {
    const now = ctx.currentTime;
    for (const x of [...insts]) {
      if (!x.live) { if (now >= x.b) x.kill(); continue; }
      if (x.t0 + (x.next + 1) * x.bar < now - 2 * x.bar) x.next = Math.max(x.next, Math.floor((now - x.t0) / x.bar / 8) * 8);   // the timer slept: pick up at this phrase
      while (x.t0 + x.next * x.bar < now + ahead) { const i = x.next++; x.play(i); }
    }
  }
  return { ctx, play, music, tick, buf, stats, setMusic: v => setBus(musBus, v), setSfx: v => setBus(sfxBus, v), get track() { return cur?.name || null; }, voices, insts };
}

// ---------- what each sound is made of ----------
// g level, wet hall amount, vary random pitch, big: not dropped first when many sound, duck [music level, seconds]
const D4 = midi("D4");
const card = (V, t, g = 1) => { V.swish(t, 0.1, { f0: 1500 * V.k, f1: 3600 * V.k, q: 0.8, g: 0.32 * g }); V.hit("wood", t + 0.075, { rate: 1.25 * V.k, g: 0.2 * g, lp: 2600 }); };
const ting = (V, t, g, k, pan = 0) => { V.hit("coin", t, { rate: k, g, pan }); V.hit("coin", t + 0.035 + Math.random() * 0.02, { rate: k * 1.012, g: g * 0.35, pan }); };
const SFX = {
  tap: { g: 0.71, wet: 0.06, vary: 0.05, f: V => V.hit("wood", V.t, { rate: V.k, g: 0.95, lp: 3200 }) },
  select: { g: 0.5, wet: 0.08, f: V => { V.swish(V.t, 0.09, { f0: 1300, f1: 3200, g: 0.22 }); V.hit("wood", V.t + 0.045, { rate: 1.32 * V.k, g: 0.75, lp: 4200 }); } },
  deselect: { g: 0.5, wet: 0.08, f: V => { V.swish(V.t, 0.1, { f0: 2800, f1: 1100, g: 0.2 }); V.hit("wood", V.t + 0.05, { rate: 0.94 * V.k, g: 0.65, lp: 2600 }); } },
  deal: { g: 0.7, wet: 0.1, vary: 0.08, f: V => card(V, V.t) },
  flip: { g: 0.42, wet: 0.12, vary: 0.06, f: V => { V.swish(V.t, 0.11, { f0: 900 * V.k, f1: 3000 * V.k, q: 0.9, g: 0.35 }); V.swish(V.t + 0.1, 0.05, { f0: 4200, f1: 1800, q: 0.7, g: 0.42, at: 0.1 }); V.hit("wood", V.t + 0.108, { rate: 0.9 * V.k, g: 0.5, lp: 2400 }); } },
  strike: {
    g: 0.71, wet: 0.3, f: V => {
      const p = clamp(V.n, 1, 6) - 1, t = V.t + 0.05, k = V.k * (1.06 - p * 0.035);
      V.swish(V.t, 0.09, { f0: 1200, f1: 5200, q: 1.2, g: 0.22, at: 0.8 });
      V.hit("sword", t, { rate: k, g: 0.5 + p * 0.1 }); V.hit("iron", t, { rate: 1.25 * k, g: 0.32 + p * 0.09 });
      V.swish(t, 0.05, { f0: 5200, f1: 2600, q: 0.5, g: 0.4 + p * 0.05, at: 0.05 }); V.thump(t, 150 - p * 8, 48 - p * 2, 0.2 + p * 0.05, 0.36 + p * 0.06);
      if (p >= 2) V.hit("sword", t + 0.012, { rate: k * 0.74, g: 0.12 + p * 0.03, lp: 5200 });
      if (p >= 3) V.hit("bigdrum", t, { rate: 1.3, g: 0.16 + p * 0.04 });
    },
  },
  pierce: { g: 0.7, wet: 0.28, f: V => { const t = V.t + 0.055; V.swish(V.t, 0.075, { f0: 2600, f1: 9000, q: 1.6, g: 0.45, at: 0.75 }); V.hit("sword", t, { rate: 1.5 * V.k, g: 0.36, dur: 0.6 }); V.swish(t, 0.12, { f0: 8000, f1: 3500, q: 1.4, g: 0.3, at: 0.06 }); V.thump(t + 0.01, 190, 75, 0.13, 0.3 + 0.03 * V.n); } },
  block: { g: 0.8, wet: 0.24, f: V => { V.hit("iron", V.t, { rate: 1.05 * V.k, g: 1, lp: 4200 }); V.hit("iron", V.t + 0.014, { rate: 1.9 * V.k, g: 0.55, lp: 4200 }); V.thump(V.t, 125, 58, 0.24, 0.4); V.hit("sword", V.t, { rate: 0.55 * V.k, g: 0.16, lp: 3000, dur: 0.5 }); } },
  coin: { g: 0.5, wet: 0.16, vary: 0.09, f: V => ting(V, V.t, 0.5, V.k) },
  coins: {
    g: 0.46, wet: 0.18, n: 4, vary: 0.05, f: V => {
      const c = Math.min(10, V.n); let t = V.t; V.swish(V.t, 0.12 + c * 0.03, { f0: 5200, f1: 7600, q: 0.8, g: 0.04 });
      for (let i = 0; i < c; i++) { const k = V.k * (0.88 + Math.random() * 0.3), g = 0.42 * (0.7 + Math.random() * 0.4), pan = rnd() * 0.5; i < 3 ? ting(V, t, g, k, pan) : V.hit("coin", t, { rate: k, g, pan }); t += 0.05 + Math.random() * 0.035 + i * 0.002; }
    },
  },
  heal: { g: 0.39, wet: 0.45, vary: 0, f: V => { const ns = [0, 3, 7, 10, 12, 15, 19].slice(0, 4 + Math.min(3, V.n)); ns.forEach((s, i) => V.string("harp", D4 + s, V.t + i * 0.075 + Math.random() * 0.01, 0.42 + i * 0.03)); V.pad("choir", D4, V.t, 0.45, 0.22, { a: 0.35, r: 0.8 }); V.pad("choir", D4 + 7, V.t + 0.1, 0.4, 0.16, { a: 0.35, r: 0.8 }); } },
  hurt: { g: 1.01, wet: 0.2, f: V => { V.hit("drum", V.t, { rate: 0.8 * V.k, g: 0.75 + 0.05 * Math.min(4, V.n) }); V.swish(V.t + 0.03, 0.26, { f0: 950 * V.k, f1: 380, q: 1.4, g: 0.75, at: 0.18 }); V.hit("rim", V.t, { rate: 0.8 * V.k, g: 0.4, lp: 2200 }); V.swish(V.t + 0.03, 0.2, { f0: 2100 * V.k, f1: 1100, q: 2.5, g: 0.24, at: 0.2 }); } },
  // a war drum close by: the skin, its body, and a short answer from the hall
  drum: { g: 1, wet: 0.3, vary: 0.012, f: V => { V.hit("bigdrum", V.t, { rate: 1.15 * V.k, g: 0.75, dur: 1.1 }); V.hit("drum", V.t, { rate: 1.32 * V.k, g: 0.5 }); V.hit("rim", V.t, { rate: 0.78 * V.k, g: 0.95, lp: 3000 }); V.hit("wood", V.t + 0.002, { rate: 0.6 * V.k, g: 0.5, lp: 1800 }); V.swish(V.t, 0.08, { f0: 1300 * V.k, f1: 500 * V.k, q: 0.6, g: 0.9, at: 0.04 }); } },
  knockout: {
    g: 1.13, wet: 0.4, big: true, duck: [0.45, 1.3], f: V => {
      V.hit("bigdrum", V.t, { rate: V.k, g: 0.95 }); V.hit("iron", V.t, { rate: 0.6 * V.k, g: 0.35, lp: 2000 });
      V.groan(V.t + 0.1, 1.15, 112 * V.k, 44 * V.k, 0.6); V.groan(V.t + 0.22, 0.95, 171 * V.k, 63 * V.k, 0.28);
      V.hit("iron", V.t + 1.02, { rate: 0.75 * V.k, g: 0.32, lp: 2600 }); V.hit("iron", V.t + 1.16, { rate: 0.9 * V.k, g: 0.16, lp: 2600 }); V.hit("drum", V.t + 1.02, { rate: 0.7, g: 0.35 });
    },
  },
  burn: { g: 0.50, wet: 0.12, vary: 0.06, f: V => { V.hit("crackle", V.t, { rate: V.k, g: 0.85 }); V.swish(V.t, 1, { f0: 320, f1: 900, q: 0.6, g: 0.22, at: 0.25 }); } },
  buy: { g: 0.38, wet: 0.16, vary: 0.05, f: V => { ting(V, V.t, 0.42, V.k); ting(V, V.t + 0.085, 0.36, V.k * 0.92); card(V, V.t + 0.2, 1.2); } },
  shuffle: { g: 0.31, wet: 0.1, vary: 0.05, f: V => { V.hit("riffle", V.t, { rate: V.k, g: 0.75, lp: 6500 }); V.swish(V.t + 0.56, 0.16, { f0: 1100, f1: 2600, q: 0.8, g: 0.3 }); V.hit("wood", V.t + 0.71, { rate: 0.85, g: 0.35, lp: 1800 }); } },
  throne: {
    g: 1.01, wet: 0.5, vary: 0.002, big: true, duck: [0.35, 2.6], f: V => {
      V.hit("bell", V.t, { rate: V.k, g: 0.62 }); V.hit("bell", V.t + 0.02, { rate: V.k * 2, g: 0.13 }); V.hit("bigdrum", V.t, { rate: 0.9, g: 0.55 });
      [[50, 0.26], [57, 0.24], [62, 0.24], [69, 0.17]].forEach(([m, g], i) => V.pad("choir", m, V.t + 0.12 + i * 0.09, 1.7, g, { a: 1.1, r: 1.5 }));
    },
  },
  win: {
    g: 0.71, wet: 0.35, vary: 0, big: true, duck: [0.2, 2.6], f: V => {
      const b = 0.17; [["D4:1 D4 D4 A4:3 G4:1.5 A4:1.5 D5:6", 0.17], ["A3:1 A3 A3 F#4:3 E4:1.5 E4:1.5 F#4:6", 0.12], ["D3:1 D3 D3 D3:3 C3:1.5 A2:1.5 D3:6", 0.15]].forEach(([s, g]) => V.line("horn", phrase(s), V.t, b, g));
      V.hit("drum", V.t, { g: 0.5 }); V.hit("drum", V.t + 3 * b, { g: 0.6 }); V.hit("bigdrum", V.t + 9 * b, { g: 0.55 });
      V.hit("bell", V.t + 9 * b, { rate: 2, g: 0.34 }); V.hit("bell", V.t + 9 * b, { rate: 4, g: 0.12 }); V.hit("bell", V.t + 9 * b + 0.3, { rate: 3, g: 0.12 });
    },
  },
  lose: { g: 0.60, wet: 0.35, vary: 0, big: true, duck: [0.2, 3], f: V => { V.line("viol", phrase("A3:1 G3:.5 F3:1 E3:.5 D3:2.4"), V.t, 0.62, 0.3); V.line("viol", phrase("D3:1.5 Bb2:1 A2:.5 D2:2.4"), V.t, 0.62, 0.2); V.hit("bigdrum", V.t, { g: 0.4 }); V.hit("bigdrum", V.t + 1.86, { rate: 0.85, g: 0.6 }); } },
  error: { g: 0.42, wet: 0.05, f: V => { V.hit("wood", V.t, { rate: 0.52 * V.k, g: 0.8, lp: 900 }); V.hit("wood", V.t + 0.095, { rate: 0.46 * V.k, g: 0.7, lp: 800 }); } },
  turn: { g: 0.40, wet: 0.4, vary: 0.002, f: V => { V.hit("bell", V.t, { rate: 3 * V.k, g: 0.3, lp: 2600, dur: 1.8 }); V.hit("bell", V.t + 0.14, { rate: 4 * V.k, g: 0.17, lp: 2600, dur: 1.6 }); } },
  lock: { g: 0.37, wet: 0.14, f: V => { V.hit("iron", V.t, { rate: 2.3 * V.k, g: 0.35, dur: 0.12 }); V.swish(V.t + 0.02, 0.06, { f0: 2200, f1: 3400, q: 3, g: 0.12 }); V.hit("iron", V.t + 0.085, { rate: 1.5 * V.k, g: 0.6, lp: 4200, dur: 0.3 }); V.hit("wood", V.t + 0.088, { rate: 0.6, g: 0.5, lp: 1500 }); } },
  page: { g: 0.13, wet: 0.08, vary: 0.08, f: V => V.hit("paper", V.t, { rate: V.k, g: 0.7, lp: 7000 }) },
  achievement: { g: 0.38, wet: 0.4, vary: 0, f: V => { [[74, 0], [76, 0.11], [81, 0.22], [86, 0.36]].forEach(([m, t], i) => V.string("harp", m, V.t + t, 0.5 + i * 0.05)); V.hit("bell", V.t + 0.36, { rate: 4, g: 0.24, dur: 2 }); V.hit("bell", V.t + 0.36, { rate: 6, g: 0.1, dur: 1.4 }); V.hit("coin", V.t + 0.37, { rate: 1.12, g: 0.1 }); } },
};

// ---------- the tunes ----------
// D dorian for the hall; the campaign road is a fourth away in A. Every phrase is eight bars.
const CH = {}; for (const [n, r, th, f = 7] of [["Dm", 2, 3], ["D", 2, 4], ["C", 0, 4], ["G", 7, 4], ["Gm", 7, 3], ["Am", 9, 3], ["A", 9, 4], ["F", 5, 4], ["Bb", 10, 4], ["Em", 4, 3]]) CH[n] = { r, th, f };
const chords = s => s.trim().split(/\s*\|\s*/).map(b => b.split(" ").map(c => CH[c]));       // "Dm | F C" : two chords share the bar
const lowRoot = (c, from = 38) => from + ((c.r - from) % 12 + 12) % 12;                         // the root at or above `from`
const spread = (c, from) => { const b = lowRoot(c, from); return [b, b + 7, b + 12, b + 12 + c.th, b + 19, b + 24, b + 24 + c.th]; };
const voices3 = (c, from) => [c.r, c.r + c.th, c.r + c.f].map(x => from + ((x - from) % 12 + 12) % 12).sort((a, b) => a - b);  // close chord, so parts move by step
const bars = (ns, a, b, per) => ns.filter(n => n.at >= a * per && n.at < b * per).map(n => ({ ...n, at: n.at - a * per }));

const TITLE = {
  A: { ch: chords("Dm | Am | C | Am | Dm | C | F C | Dm"), mel: phrase("D4:2 A4:2 | C5:1.5 B4:.5 A4:2 | G4:1.5 A4:.5 F4 E4 | E4:3 _ | D4:2 A4:2 | C5 D5 E5:1.5 D5:.5 | C5 A4 G4 E4 | D4:3 _") },
  A2: { ch: chords("Dm | Am | C | G | Dm | Am | F C | Dm"), mel: phrase("D4 E4:.5 F4:.5 A4:2 | C5 B4:.5 C5:.5 A4:2 | G4 F4:.5 G4:.5 E4 C4 | D4:3 _ | A4:2 D5:2 | E5:1.5 D5:.5 C5 B4 | A4 G4:.5 F4:.5 E4 C4 | D4:3 _") },
  B: { ch: chords("Bb | C | F | G | Bb | C | A | Dm"), mel: phrase("F5:2 E5 D5 | E5:1.5 D5:.5 C5:2 | D5:1.5 C5:.5 A4:2 | G4 A4 B4:2 | D5:2 F5:2 | E5 D5 C5 G4 | A4:2 B4 C#5 | D5:3 _") },
};
const HALL = {
  A: { ch: chords("Dm | C | Dm | Am | Dm | G | C | Dm"), mel: phrase("A4:1.5 G4:.5 F4 E4 | E4:2 G4:2 | F4 E4 D4:2 | E4:3 _ | A4:1.5 B4:.5 A4 F4 | G4:2 B4:2 | C5 B4:.5 A4:.5 G4 E4 | D4:3 _") },
  A2: { ch: chords("Dm | C | Dm | Am | F | G | Am C | Dm"), mel: phrase("D4 F4 A4:2 | G4:1.5 F4:.5 E4:2 | F4 G4:.5 A4:.5 A4:2 | C5 B4 A4:2 | C5:1.5 A4:.5 F4 A4 | B4 A4:.5 G4:.5 D4:2 | C4 E4 G4 E4 | D4:3 _") },
  B: { ch: chords("F | C | G | Dm | Bb | F | G | Am"), mel: phrase("A4:2 C5:2 | E5:1.5 D5:.5 C5:2 | D5 C5:.5 B4:.5 G4:2 | A4:3 _ | D5:2 Bb4:2 | C5 A4 F4:2 | G4 A4:.5 B4:.5 D5:2 | C5 B4 A4:2") },
  C: { ch: chords("Am | Am | G | Dm | Am | C | G | Dm"), mel: phrase("E5:2 C5 A4 | B4 C5 A4:2 | B4:1.5 A4:.5 G4 D4 | F4 E4 D4:2 | E4 A4 C5:2 | G4:2 E4 G4 | B4 A4 G4 E4 | D4:3 _") },
};
// p phrase, lead who has the tune, walk lute pattern set (0 = lute rests), choir. Twelve phrases: about five minutes before it comes round.
const HALL_FORM = [["A", "", 1, 0], ["A2", "harp", 1, 0], ["B", "", 2, 1], ["A", "recorder", 1, 0], ["A2", "", 0, 1], ["C", "harp", 2, 0], ["A", "", 1, 0], ["A2", "recorder", 2, 1], ["B", "harp", 0, 1], ["A", "", 2, 0], ["C", "recorder", 1, 1], ["A", "harp", 0, 0]]
  .map(([p, lead, walk, choir]) => ({ p, lead, walk, choir }));
const WALK = [null,
  [[[0, 0], [1, 1], [2, 2], [3, 1]], [[0, 0], [1, 2], [2, 3], [3, 2]], [[0, 0], [1, 1], [2, 2], [3, 3]], [[0, 0], [1, 1], [2, 3], [2.5, 2], [3, 1]]],
  [[[0, 0], [1, 2], [1.5, 3], [2, 4], [3, 2]], [[0, 0], [1, 1], [2, 3], [3, 2]], [[0, 0], [1.5, 2], [2, 1], [3, 3], [3.5, 2]], [[0, 0], [1, 2], [2, 1], [3, 2]]]];
const ROAD = {
  A: { ch: chords("Am | Em | Am | Em | Am | C | G | Am"), mel: phrase("A4:2 B4 C5:2 D5 | E5:3 D5:2 B4 | C5:2 B4 A4:2 G4 | E4:5 _ | A4:2 B4 C5:2 D5 | E5:2 G5 E5:2 D5 | B4:2 A4 G4:2 B4 | A4:5 _") },
  A2: { ch: chords("Am | D | C | G | Am | G | Em | Am"), mel: phrase("E5:2 D5 C5:2 A4 | D5:2 E5 F#5:2 D5 | E5:3 C5:3 | B4:5 _ | C5:2 D5 E5:2 C5 | D5:2 C5 B4:2 G4 | A4:2 B4 G4:2 E4 | A4:5 _") },
  B: { ch: chords("C | C | G | G | F | C | G | Em"), mel: phrase("G5:3 E5:2 D5 | E5:3 C5:3 | D5:2 E5 D5:2 B4 | G4:3 B4:3 | A4:2 C5 F5:3 | E5:2 D5 C5:3 | B4:2 C5 D5:2 B4 | E5:5 _") },
  C: { ch: chords("Am | Am | G | Em | F | C | G | Am"), mel: phrase("A3:3 E4:3 | C4:2 B3 A3:3 | G3:2 B3 D4:3 | E4:5 _ | F4:2 E4 C4:3 | G4:2 E4 C4:3 | D4:2 C4 B3:2 G3 | A3:5 _") },
};
const ROAD_FORM = [["A", "", "harp", 0], ["A", "recorder", "", 1], ["A2", "recorder", "", 1], ["B", "recorder", "harp", 2], ["A", "recorder", "", 1], ["C", "", "harp", 0], ["C", "viol", "harp", 0], ["B", "", "harp", 1], ["A2", "recorder", "", 2], ["A", "", "harp", 1]]
  .map(([p, lead, harp, drum]) => ({ p, lead, harp, drum }));
const TRIUMPH = {
  F: { ch: chords("D | C | D | G | D | G | C | D"), mel: phrase("D4 D4:.5 D4:.5 A4:2 | G4 A4:.5 G4:.5 E4:2 | F#4 A4 D5:2 | B4:1.5 C5:.5 D5 B4 | A4 D5:.5 E5:.5 F#5:2 | G5 F#5:.5 E5:.5 D5:2 | E5 C5 D5 E5 | D5:4") },
  A: { ch: chords("D | C | G | D | D | G | C | D"), mel: phrase("D4:2 A4:2 | C5:1.5 B4:.5 G4:2 | B4 A4 G4 E4 | F#4:3 _ | D4:2 A4:2 | B4 C5 D5:2 | C5 A4 G4 E4 | D4:3 _") },
  B: { ch: chords("G | D | C | G | G | D | C | D"), mel: phrase("D5:2 B4:2 | A4:3 F#4 | G4 A4 C5:2 | B4:3 _ | D5:2 G5:2 | F#5 E5 D5:2 | E5 D5 C5 E4 | F#4:3 _") },
};
const LAMENT = { ch: chords("Dm | C | Bb | A | Dm | Gm | A | Dm"), mel: phrase("A4:3 G4 | G4:1.5 F4:.5 E4:2 | F4:2 E4 D4 | E4:4 | D4 F4 A4:2 | Bb4:2 G4 F4 | E4:2 C#4:2 | D4:4") };

// the chord sounding at a beat, when two share a bar
const chordAt = (cs, b, beats) => cs[cs.length > 1 && b >= beats / 2 ? 1 : 0];
const choir = (b, cs, beats, from, v, o) => cs.forEach((c, k) => voices3(c, from).forEach(m => b.pad("choir", "choir", m, k * beats / cs.length, beats / cs.length, v, { a: 1.1, r: 1.3, ...o })));

// mix: channel -> [level, pan, hall send, lowpass?]
export const TRACKS = {
  title: {
    bpm: 56, beats: 4, mix: { drone: [0.34, 0, 0.3, 700], choir: [0.42, 0, 0.6, 1800], harp: [0.6, -0.25, 0.45], lead: [0.1, 0.15, 0.7], drum: [0.55, 0, 0.5], bell: [0.34, 0.1, 0.8] },
    bar(b) {
      // four bars alone in the hall, then A A' B A, and a second time round with the harp carrying it
      const i = b.i % 72, intro = i % 36 < 4, turn = i >= 36, k = i % 36 - 4, sec = intro ? -1 : k >> 3, j = intro ? i % 36 : k % 8, P = intro ? { ch: [CH.Dm] } : TITLE[["A", "A2", "B", "A"][sec]], cs = P.ch[j % P.ch.length];
      if (i % 4 === 0) { b.pad("drone", "gurdy", 38, 0, 16.5, 0.5, { a: 2.5, r: 2.5, swell: 4.3 }); b.pad("drone", "gurdy", 45, 0, 16.5, 0.28, { a: 3.5, r: 2.5, swell: 3.1 }); }
      if (intro) { if (j === 0) b.hit("bell", "bell", 0, 0.8); if (j) [[0, 50], [1, 57], [2, j === 2 ? 65 : 62]].forEach(([at, m]) => b.str("harp", "harp", m, at, 0.45)); if (j === 2) b.hit("bell", "bell", 2, 0.35, { rate: 1.5 }); return; }
      const arp = j === 7 ? [0, 1, 2, 4] : j % 2 ? [0, 1, 2, 3, 4, 3, 2] : [0, 1, 2, 4, 3, 2];
      arp.forEach((d, q) => { const c = chordAt(cs, q * 0.5, 4); if (q === 0 || Math.random() < 0.93) b.str("harp", "harp", spread(c, 45)[d], q * 0.5, q ? 0.3 : 0.5); });
      const lead = turn ? sec === 1 || sec === 3 : true;
      if (j === 0 && lead) b.line("lead", "recorder", P.mel, sec === 3 ? 0.85 : 1, { grace: 0.22 });
      if (turn && (sec === 0 || sec === 2)) for (const n of bars(P.mel, j, j + 1, 4)) b.str("harp", "harp", n.m, n.at, 0.75);
      if (sec > 0) choir(b, cs, 4, sec === 2 ? 55 : 50, sec === 2 ? 0.34 : 0.24);
      if (sec === 2 || (turn && sec === 3)) { b.hit("drum", "bigdrum", 0, j % 2 ? 0.4 : 0.7); if (j % 4 === 3) { b.hit("drum", "drum", 3, 0.3); b.hit("drum", "drum", 3.5, 0.4); } }
      if (sec === 2 && j === 0) b.hit("bell", "bell", 0, 0.5);
    },
  },
  table: {
    bpm: 76, beats: 4, kin: "hall", mix: { drone: [0.2, 0, 0.25, 600], choir: [0.26, 0, 0.5, 1100], lute: [0.4, -0.2, 0.22, 2600], harp: [0.36, 0.25, 0.4], lead: [0.045, 0.2, 0.7], drum: [0.3, 0, 0.3, 900] },
    bar(b) {
      const S = HALL_FORM[(b.i >> 3) % HALL_FORM.length], P = HALL[S.p], j = b.i % 8, cs = P.ch[j];
      if (j === 0) { b.pad("drone", "gurdy", 38, 0, 32.5, 0.5, { a: 2, r: 2.5, swell: 5.2 }); b.pad("drone", "gurdy", 45, 0, 32.5, 0.22, { a: 3, r: 2.5, swell: 3.7 }); }
      if (S.walk) { const pat = j === 7 ? [[0, 0], [1, 1], [2, 2]] : WALK[S.walk][(j + (j >> 2)) % 4]; for (const [at, d] of pat) if (at === 0 || Math.random() < 0.94) b.str("lute", "lute", spread(chordAt(cs, at, 4), 38)[d], at, at === 0 ? 0.75 : at % 1 ? 0.35 : 0.5); }
      else { b.str("harp", "harp", spread(cs[0], 38)[0], 0, 0.6); b.str("harp", "harp", spread(chordAt(cs, 2, 4), 38)[j % 2 ? 3 : 2], 2, 0.4); }
      if (S.lead === "harp") for (const n of bars(P.mel, j, j + 1, 4)) b.str("harp", "harp", n.m, n.at, n.d >= 1 ? 0.6 : 0.42);
      if (S.lead === "recorder" && j === 0) b.line("lead", "recorder", P.mel, 1, { grace: 0.15 });
      if (S.choir) choir(b, cs, 4, 50, 0.26);
      if (S.walk === 2) b.hit("drum", "drum", 0, 0.4);
    },
  },
  tension: {
    bpm: 76, beats: 4, kin: "hall", mix: { drone: [0.26, 0, 0.25, 800], choir: [0.34, 0, 0.5, 1300], low: [0.42, -0.15, 0.18, 1500], bow: [0.14, 0.2, 0.4], harp: [0.38, 0.25, 0.4], drum: [0.55, 0, 0.3], rim: [0.36, 0.25, 0.3, 4200], bell: [0.2, 0, 0.7] },
    bar(b) {
      const s = (b.i >> 3) % HALL_FORM.length, S = HALL_FORM[s], P = HALL[S.p], j = b.i % 8, cs = P.ch[j];
      if (j === 0) { b.pad("drone", "gurdy", 38, 0, 32.5, 0.55, { a: 1.2, r: 2.5, swell: 2.6 }); b.pad("drone", "gurdy", 45, 0, 32.5, 0.3, { a: 1.6, r: 2.5, swell: 3.9 }); if (s % 2 === 0) b.hit("bell", "bell", 0, 0.7); }
      // three, three, two: the ground under everything
      [0, 0, 1, 0, 2, 0, 1, j % 4 === 3 ? 2 : 1].forEach((d, q) => b.str("low", "lute", spread(chordAt(cs, q / 2, 4), 38)[d], q / 2, q === 0 ? 0.85 : q === 3 || q === 6 ? 0.68 : 0.42));
      b.hit("drum", "drum", 0, 0.9); b.hit("drum", "drum", 1.5, 0.6); b.hit("drum", "drum", 3, 0.66);
      [0.5, 1, 2, 2.5, 3.5].forEach(q => { if (Math.random() < 0.8) b.hit("rim", "rim", q, q === 2 ? 0.7 : 0.4); });
      if (j === 7) [3.25, 3.5, 3.75].forEach((q, n) => b.hit("drum", "drum", q, 0.35 + n * 0.12, { rate: 1.15 }));
      if (s % 3 !== 0) choir(b, cs, 4, 45, 0.26);
      if (s % 3 === 1 && j === 0) b.line("bow", "viol", P.mel, 1, { up: -12 });
      if (s % 3 === 2) for (const n of bars(P.mel, j, j + 1, 4)) if (n.d >= 1) b.str("harp", "harp", n.m, n.at, 0.6);
    },
  },
  campaign: {
    bpm: 196, beats: 6, mix: { drone: [0.2, 0, 0.25, 800], lute: [0.45, -0.25, 0.2, 3400], harp: [0.4, 0.25, 0.35], lead: [0.08, 0.12, 0.5], bow: [0.11, -0.1, 0.5], drum: [0.52, 0, 0.25], rim: [0.38, 0.2, 0.25, 4800], choir: [0.28, 0, 0.5, 1200] },
    bar(b) {
      const s = (b.i >> 3) % ROAD_FORM.length, S = ROAD_FORM[s], P = ROAD[S.p], j = b.i % 8, cs = P.ch[j], c = cs[0], v = spread(c, 40);
      if (j === 0) { b.pad("drone", "gurdy", 45, 0, 48.5, 0.5, { a: 1.5, r: 2, swell: 2.45 }); b.pad("drone", "gurdy", 52, 0, 48.5, 0.25, { a: 2, r: 2, swell: 3.1 }); }
      const pat = j === 7 ? [[0, 0], [2, 1], [3, 2]] : j % 2 ? [[0, 0], [2, 2], [3, 1], [5, 2]] : [[0, 0], [2, 1], [3, 2], [4, 3], [5, 2]];
      for (const [at, d] of pat) b.str("lute", "lute", v[d], at, at === 0 ? 0.75 : at === 3 ? 0.55 : 0.36);
      if (j === 0 && S.lead) b.line(S.lead === "viol" ? "bow" : "lead", S.lead, P.mel, 1, { grace: S.lead === "viol" ? 0 : 0.18 });
      if (S.harp) for (const n of bars(P.mel, j, j + 1, 6)) b.str("harp", "harp", n.m + (S.p === "C" ? 12 : 0), n.at, S.lead ? 0.4 : 0.65);
      if (S.drum) { b.hit("drum", "drum", 0, 0.7); b.hit("drum", "drum", 3, 0.4, { rate: 1.1 }); b.hit("rim", "rim", 2, 0.45); b.hit("rim", "rim", 5, 0.55); if (S.drum > 1) { b.hit("rim", "rim", 4, 0.35); if (j % 4 === 3) b.hit("drum", "drum", 5, 0.4, { rate: 1.2 }); } }
      if (S.p === "B" || s === 6) choir(b, cs, 6, 52, 0.22, { a: 0.7, r: 0.8 });
    },
  },
  victory: {
    bpm: 92, beats: 4, mix: { drone: [0.22, 0, 0.25, 800], choir: [0.42, 0, 0.6, 2000], harp: [0.42, -0.2, 0.4], lead: [0.072, 0.15, 0.65], horn: [0.17, 0.1, 0.4], horn2: [0.12, -0.25, 0.4], drum: [0.6, 0, 0.35], bell: [0.28, 0, 0.7] },
    bar(b) {
      const first = b.i < 8, s = first ? 0 : (b.i - 8 >> 3) % 6, P = first ? TRIUMPH.F : TRIUMPH[["A", "A", "B", "A", "B", "A"][s]], j = b.i % 8, cs = P.ch[j], v = spread(cs[0], 38);
      if (j === 0) { b.pad("drone", "gurdy", 38, 0, 32.5, 0.45, { a: first ? 0.3 : 2, r: 2, swell: 5.2 }); b.pad("drone", "gurdy", 45, 0, 32.5, 0.25, { a: first ? 0.3 : 2, r: 2, swell: 3.9 }); }
      if (first) {
        if (j === 0) { b.line("horn", "horn", P.mel, 1); b.line("horn2", "horn", P.ch.flatMap((c, q) => { const r = lowRoot(c[0], 50); return [{ m: r, at: q * 4, d: 1 }, { m: r, at: q * 4 + 1, d: 0.5 }, { m: r, at: q * 4 + 1.5, d: 0.5 }, { m: r + 7, at: q * 4 + 2, d: 2 }]; }), 1); }
        choir(b, cs, 4, 54, 0.34, { a: 0.3, r: 0.6 }); b.hit("drum", "bigdrum", 0, 0.7); [1, 1.5, 2, 3].forEach(q => b.hit("drum", "drum", q, q === 2 ? 0.65 : 0.4));
        if (j % 4 === 0 || j === 7) b.hit("bell", "bell", 0, 0.8, { rate: 2 }); [0, 2, 4, 6].forEach((d, q) => b.str("harp", "harp", v[d], q * 0.25, 0.5)); return;
      }
      (j === 7 ? [0, 1, 2, 4] : [0, 1, 2, 3, 4, 3, 2]).forEach((d, q) => b.str("harp", "harp", v[d], q * 0.5, q ? 0.3 : 0.5));
      if (s % 3 === 1 && j === 0) b.line("lead", "recorder", P.mel, 1, { grace: 0.2 });
      if (s % 3 === 2 || s === 3) for (const n of bars(P.mel, j, j + 1, 4)) b.str("harp", "harp", n.m, n.at, 0.65);
      if (s % 2 === 0) choir(b, cs, 4, 50, 0.24); if (j === 0) b.hit("bell", "bell", 0, 0.3, { rate: 2 });
    },
  },
  defeat: {
    bpm: 54, beats: 4, mix: { drone: [0.36, 0, 0.35, 520], choir: [0.36, 0, 0.7, 900], harp: [0.55, -0.2, 0.6, 2400], bow: [0.17, 0.05, 0.55], bow2: [0.15, -0.2, 0.55], drum: [0.5, 0, 0.5], bell: [0.24, 0.1, 0.9, 1500] },
    bar(b) {
      const j = b.i % 8, song = b.i % 40 < 8, first = b.i < 8;
      if (b.i % 4 === 0) { b.pad("drone", "gurdy", 38, 0, 16.5, 0.5, { a: b.i ? 3 : 1, r: 3, swell: 4.1 }); b.pad("drone", "gurdy", 45, 0, 16.5, 0.24, { a: 3, r: 3, swell: 3.3 }); }
      if (song) { // the lament; when it comes round again it is only the harp that remembers it
        const cs = LAMENT.ch[j], r = lowRoot(cs[0], 45);
        if (j === 0 && first) { b.line("bow", "viol", LAMENT.mel, 1, { up: -12 }); b.line("bow2", "viol", LAMENT.ch.map((c, q) => ({ m: lowRoot(c[0], 38), at: q * 4, d: 4 })), 1); }
        if (!first) for (const n of bars(LAMENT.mel, j, j + 1, 4)) if (n.d >= 1) b.str("harp", "harp", n.m, n.at, 0.5);
        choir(b, cs, 4, 45, first ? 0.26 : 0.2); if (first && j % 2 === 0) b.hit("drum", "bigdrum", 0, 0.6); b.str("harp", "harp", r, 0, 0.4); return;
      }
      const drop = [[[0, 62], [2, 57]], [], [[1, 65], [3, 64]], [[1, 62]], [], [[0, 57], [2, 60]], [[0, 62]], []][j]; for (const [at, m] of drop) b.str("harp", "harp", m, at, 0.36);
      if (b.i % 16 === 8) b.hit("bell", "bell", 0, 0.6); if (b.i % 16 >= 12) [50, 57].forEach(m => b.pad("choir", "choir", m, 0, 4, 0.2, { a: 2, r: 2 }));
    },
  },
};
export const NAMES = { sounds: Object.keys(SFX), tracks: Object.keys(TRACKS) };

// ---------- the game's audio ----------
export function createAudio(app) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext, get = (k, d) => { const v = app?.settings?.get?.(k); return typeof v === "number" ? v : d; };
  let E = null, ctx = null, wanted = null, timer = 0, asked = 0, broken = !AC, heard = { name: "", at: -99 };
  const safe = f => (...a) => { try { return f(...a); } catch (e) { if (!safe.said) { safe.said = true; console.warn("audio:", e); } } };
  const hidden = () => document.visibilityState === "hidden";
  const running = () => ctx && ctx.state === "running";

  // work the samples out in spare moments, so the first tap and the first note are not held up
  const queue = [...WARM], idle = globalThis.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 60);
  const warm = safe(() => { const k = queue.shift(); if (!k) return; if (E) E.buf(k); else if (!ready.has(k)) ready.set(k, make(k)); idle(warm); });
  if (!broken) setTimeout(() => idle(warm), 400);

  // the music that should be on now, given the setting and what has just sounded
  function follow() {
    if (!E) return;
    const w = get("music", 0.5) > 0 ? wanted : null; let delay = 0;
    const since = ctx.currentTime - heard.at; if (w === "victory" && heard.name === "win" && since < 2.8) delay = 2.8 - since; if (w === "defeat" && heard.name === "lose" && since < 3) delay = 3 - since;   // let the fanfare finish
    if (w !== E.track) E.music(w, { delay }); beat();
  }
  function beat() { if (!timer && E && (E.track || E.insts.size) && !hidden()) timer = setInterval(safe(() => { if (running()) E.tick(); if (!E.track && !E.insts.size) { clearInterval(timer); timer = 0; } }), 200); }
  const unlock = safe(() => {
    if (broken || hidden() || running()) return;
    if (!ctx) {
      try { ctx = new AC({ latencyHint: "interactive" }); } catch (e) { try { ctx = new AC(); } catch (e2) { broken = true; return; } }
      try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) {}      // iPhone: respect the silent switch, don't stop the person's own music
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);   // older iOS wants a sound inside the tap
      E = buildEngine(ctx, { music: get("music", 0.5), sfx: get("sfx", 0.8) }); setTimeout(follow, 0);
    }
    asked = performance.now(); ctx.resume?.()?.catch?.(() => {});
  });
  // stays attached: a phone call or a locked screen can stop the context, and the next touch brings it back
  const gesture = () => { if (navigator.userActivation?.isActive !== false) unlock(); };
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(e, gesture, { capture: true, passive: true });
  const seen = safe(() => { if (!ctx) return; if (hidden()) { clearInterval(timer); timer = 0; ctx.suspend?.()?.catch?.(() => {}); } else { asked = performance.now(); ctx.resume?.()?.catch?.(() => {}); beat(); } });
  document.addEventListener("visibilitychange", seen); addEventListener("pagehide", seen); addEventListener("pageshow", seen);
  app?.settings?.on?.(safe((k, v) => { if (!E) return; if (k === "sfx") E.setSfx(v); if (k === "music") { E.setMusic(v); follow(); } }));

  return {
    unlock,
    music: safe(t => { if (t && !TRACKS[t]) return; wanted = t || null; follow(); }),
    // n: size (hits, coins, hearts). pitch: speed of the sound, 1 as it is, 2 an octave up
    play: safe((name, opts) => {
      if (!E || hidden() || get("sfx", 0.8) <= 0 || !(running() || performance.now() - asked < 600)) return;   // while asleep, sounds are missed rather than saved up
      if (E.play(name, opts || {})) heard = name === "win" || name === "lose" ? { name, at: ctx.currentTime } : heard;
    }),
    get engine() { return E; },
  };
}
