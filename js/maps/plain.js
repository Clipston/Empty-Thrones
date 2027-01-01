import { seed, rn, hill, tree, ground, sheetOf, paper, stains } from "./pen.js";
export function plain(ids, legs) {
  const mk = (w, h, pos) => { const at = Object.fromEntries(ids.map((id, i) => [id, pos(i)])); return { w, h, at, roads: legs.map(l => l.map(id => at[id])) }; };
  const n = ids.length, sheets = { tall: mk(390, 200 + n * 130, i => [i % 2 ? 110 : 280, 120 + i * 130]), wide: mk(1200, 700, i => [110 + i * 980 / (n - 1), i % 2 ? 220 : 480]) };
  const draw = kind => { const S = sheets[kind]; seed(5); const { items, strew } = ground(S, []); strew(20, 14, 20, 20, S.w - 20, S.h - 20, (x, y) => rn() > .5 ? hill(x, y) : tree(x, y)); return sheetOf(S, paper(S) + stains(S.w, S.h, 8), items); };
  return { sheets, draw };
}
