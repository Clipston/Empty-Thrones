// node train.mjs OUT.bin INIT|none EPOCHS LR files...
import fs from "node:fs";
import { inside as I } from "../../js/ai.js";
const [out, init, epochs, lr0] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5]], files = process.argv.slice(6);
const { MH, OH, TH, MI, OI, SIZES, PARAMS } = I;
const data = files.map(f => ({ i: new Int16Array(fs.readFileSync(f + ".i").buffer), v: new Float32Array(fs.readFileSync(f + ".v").buffer), h: new Int32Array(fs.readFileSync(f + ".h").buffer) }));
const S = []; data.forEach((d, k) => { for (let a = 0; a < d.h.length;) { S.push([k, a]); a += d.h[a + 1] + 3; } });
// hold out the tail (whole games) of each file
const val = [], tr = []; { let by = {}; for (const s of S) (by[s[0]] ||= []).push(s); for (const k in by) { const c = Math.floor(by[k].length * .95); by[k].forEach((s, i) => (i < c ? tr : val).push(s)); } }
const P = new Float32Array(PARAMS), G = new Float32Array(PARAMS), m1 = new Float32Array(PARAMS), m2 = new Float32Array(PARAMS);
const off = {}; { let a = 0; for (const k in SIZES) { off[k] = a; a += SIZES[k]; } }
if (init !== "none") P.set(new Float32Array(fs.readFileSync(init).buffer.slice(0)));
else for (const [k, n] of [["wm", 8], ["wo", 8], ["wt", MH + OH], ["wv", TH]]) for (let i = 0; i < SIZES[k]; i++) P[off[k] + i] = (Math.random() * 2 - 1) / Math.sqrt(n) * .8;
const hm = new Float32Array(MH), ho = [0, 1, 2, 3, 4].map(() => new Float32Array(OH)), mid = new Float32Array(MH + OH), top = new Float32Array(TH), gm = new Float32Array(MH + OH);
function step(s, train) {
  const d = data[s[0]], h = d.h, a = s[1]; let at = h[a]; const nl = h[a + 1], y = h[a + 2 + nl] / 60;
  const base = at; for (let k = 0; k < MH; k++) hm[k] = P[off.bm + k];
  let e = at + h[a + 2]; for (; at < e; at++) { const v = d.v[at]; for (let k = 0, j = off.wm + d.i[at] * MH; k < MH; k++, j++) hm[k] += P[j] * v; }
  for (let k = 0; k < MH; k++) mid[k] = hm[k] > 0 ? hm[k] : 0; for (let k = 0; k < OH; k++) mid[MH + k] = 0;
  for (let f = 1; f < nl; f++) { const o = ho[f - 1]; for (let k = 0; k < OH; k++) o[k] = P[off.bo + k]; e = at + h[a + 2 + f]; for (; at < e; at++) { const v = d.v[at]; for (let k = 0, j = off.wo + d.i[at] * OH; k < OH; k++, j++) o[k] += P[j] * v; } for (let k = 0; k < OH; k++) if (o[k] > 0) mid[MH + k] += o[k]; }
  let z = P[off.bv]; for (let t = 0, j = off.wt; t < TH; t++) { let x = P[off.bt + t]; for (let k = 0; k < MH + OH; k++, j++) x += P[j] * mid[k]; top[t] = x; if (x > 0) z += P[off.wv + t] * x; }
  const p = 1 / (1 + Math.exp(-z)), loss = -(y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9));
  if (!train) return loss;
  const g = p - y; G[off.bv] += g; gm.fill(0);
  for (let t = 0; t < TH; t++) if (top[t] > 0) { G[off.wv + t] += g * top[t]; const q = g * P[off.wv + t]; G[off.bt + t] += q; for (let k = 0, j = off.wt + t * (MH + OH); k < MH + OH; k++, j++) { G[j] += q * mid[k]; gm[k] += q * P[j]; } }
  at = base; for (let k = 0; k < MH; k++) if (hm[k] <= 0) gm[k] = 0; else G[off.bm + k] += gm[k];
  e = at + h[a + 2]; for (; at < e; at++) { const v = d.v[at]; for (let k = 0, j = off.wm + d.i[at] * MH; k < MH; k++, j++) G[j] += gm[k] * v; }
  for (let f = 1; f < nl; f++) { const o = ho[f - 1]; for (let k = 0; k < OH; k++) if (o[k] > 0) G[off.bo + k] += gm[MH + k]; e = at + h[a + 2 + f]; for (; at < e; at++) { const v = d.v[at]; for (let k = 0, j = off.wo + d.i[at] * OH; k < OH; k++, j++) if (o[k] > 0) G[j] += gm[MH + k] * v; } }
  return loss;
}
const score = () => { let t = 0; for (const s of val) t += step(s, false); return (t / val.length).toFixed(4); };
console.log("train", tr.length, "val", val.length, "start", score());
const B = 128; let n = 0; const total = epochs * tr.length / B;
for (let ep = 0; ep < epochs; ep++) {
  for (let i = tr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tr[i], tr[j]] = [tr[j], tr[i]]; }
  let t = 0; for (let i = 0; i + B <= tr.length; i += B) {
    G.fill(0); for (let k = 0; k < B; k++) t += step(tr[i + k], true); n++;
    const lr = lr0 * Math.min(1, n / 200) * (0.03 + 0.97 * (0.5 + 0.5 * Math.cos(Math.PI * n / total))), c1 = 1 - .9 ** n, c2 = 1 - .999 ** n;
    for (let j = 0; j < PARAMS; j++) { const g = G[j] / B; m1[j] = .9 * m1[j] + .1 * g; m2[j] = .999 * m2[j] + .001 * g * g; P[j] -= lr * (m1[j] / c1 / (Math.sqrt(m2[j] / c2) + 1e-8) + 1e-3 * P[j]); }
  }
  console.log("epoch", ep + 1, "train", (t / tr.length).toFixed(4), "val", score());
}
fs.writeFileSync(out, Buffer.from(P.buffer));
