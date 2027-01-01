// Where everything on the table goes, for every size of screen: the one arrangement that the classic table (js/battle.js)
// and the tables of the new versions (v2/js/board.js) share. Only sums: nothing here touches the page.
const RATIO = 669 / 440, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// W, H the room · st, sb the unsafe edges above and below · rv the rivals' seats in order · seat yours, or -1 · watching you're out · noHand your hand is put away · plays you have a place for cards
// comp "A" choosing · "B" the reveal, cards on the table · "C" buying, the decks come forward · "D" the end
// bare: words are shown only while choosing, the decks make room while cards are on the table, and buying gets one large area of its own (L.shop), from the plates down to your hand
// Gives { shape, seat: {i: box + kind}, spot: {i: box}, decks: { at: [3 decks, removed pile], row, off }, hand, say, act, table, end, shop }
export function places({ W, H, st = 0, sb = 0, rv, seat, comp, watching = false, noHand = false, plays = true, bare = false }) {
  const shape = W / H < .95 ? "tall" : H < 560 ? "short" : "wide", mine = seat >= 0, L = { W, H, st, sb, shape, rv, n: rv.length, comp, watching, noHand, plays, bare, mine, me: seat, brief: false, seat: {}, spot: {} };
  ({ tall, short, wide })[shape](L); return L;
}
// the three decks, and beside them the smaller removed pile, in a row centred on cx, in the space y..y+h
function deckRow(comp, cx, y, w, h, { max = 100, gap = 14 } = {}) {
  const alone = comp === "C", k = alone ? 3 : 3.62, gaps = alone ? 2 : 3; let cw = Math.min(max, (h - 34) / RATIO, (w - gap * gaps - 8) / k); const row = cw < 44, at = [];
  if (row) {   // no room for piles: small cards with the number beside them
    cw = clamp((h - 6) / RATIO, 22, 36); const n = alone ? 3 : 4, bw = Math.min(84, (w - 24) / n), hh = Math.max(44, cw * RATIO), x0 = cx - (bw * n + 8 * (n - 1)) / 2;
    for (let i = 0; i < 4; i++) at.push({ x: x0 + Math.min(i, n - 1) * (bw + 8), y: y + (h - hh) / 2, w: bw, h: hh, cw });
  } else {
    const hh = cw * RATIO + 30, x0 = cx - (cw * k + gap * gaps) / 2, yy = y + Math.max(0, (h - hh) / 2);
    for (let i = 0; i < 3; i++) at.push({ x: x0 + i * (cw + gap), y: yy, w: cw, h: hh, cw });
    const s = cw * .62, sh = s * RATIO + 30; at.push({ x: alone ? at[2].x : at[2].x + cw + gap, y: yy + hh - sh, w: s, h: sh, cw: s });
  }
  return { at, row };
}
// an upright phone or tablet: rivals, decks, words, hand, then your plate with the main button beside it
function tall(L) {
  const { W, H, st, sb, rv, n, mine, noHand, comp, watching, bare, me: seat } = L, big = W >= 640, small = H < 720, long = H > 880, pad = big ? 28 : 8, gap = big ? 14 : 6, top = st + (small ? 48 : 54);
  const share = comp === "B" && !big && n > 3 && L.plays;   // a crowded phone: your cards take a place among the others'
  const cols = big ? (n <= 5 ? n : 3) : n <= 3 ? n : n === 4 && comp !== "B" ? 2 : 3, cells = n + (share && n % cols ? 1 : 0), rows = Math.ceil(cells / cols);
  const pw = Math.min((W - 2 * pad - gap * (cols - 1)) / cols, n === 1 ? (big ? 380 : 310) : big ? 232 : 190), kind = n === 1 ? "solo" : pw < 172 || !big && n > 3 ? "mini" : "side";
  const brief = !big && n > 3 && (comp === "B" || comp === "C" && small), ph = kind === "solo" ? (big ? 150 : small ? 104 : 126) : kind === "side" ? (big ? 112 : small ? 88 : 96) : big ? 152 : (small ? 90 : long ? 116 : 104) - (brief ? small ? 21 : 24 : 0);
  L.brief = brief;
  const meH = big ? 88 : 62, meY = H - sb - (big ? 20 : 8) - meH, meW = mine ? (big ? 330 : Math.min(214, (W - 2 * pad) * .55)) : 0, ah = big ? 60 : 54;
  L.seat[seat] = { x: pad, y: meY, w: meW, h: meH, kind: "me" };
  L.act = mine ? { x: pad + meW + 8, y: meY + (meH - ah) / 2, w: W - 2 * pad - meW - 8, h: ah } : { x: Math.max(pad, W / 2 - 210), y: meY, w: Math.min(W - 2 * pad, 420), h: ah };
  const say = bare && comp !== "A" ? 0 : big ? 96 : small ? (comp === "B" ? 58 : 68) : 74, bottom = mine || watching ? meY - 6 : H - sb - 14, spotW = Math.min(big ? 440 : 330, W - 2 * pad), myH = !L.plays ? 0 : share && n % cols ? -4 : (bare && comp === "B" ? clamp(H * .25, 104, 280) : clamp(H * .2, 104, 230)) + 20;
  const under = top + rows * ph + (rows - 1) * gap + (big && rows === 1 && n > 2 ? 34 : 0) + 8;
  let y = top, cell = ph;
  if (comp === "B") {   // the rivals' cards get the room the decks and the hand had
    L.say = { x: pad, y: bottom - say, w: W - 2 * pad, h: say };
    const myTop = L.say.y - myH - 4, avail = myTop - 8 - top; L.spot[seat] = { x: (W - spotW) / 2, y: myTop, w: spotW, h: myH };
    cell = Math.min((avail - gap * (rows - 1)) / rows, ph + 4 + Math.min(pw * (big ? 1.9 : n > 3 ? 1.1 : 1.3), big ? 260 : 190) * RATIO + 20); y = top + Math.max(0, avail - cell * rows - gap * (rows - 1)) * .3;
  } else {
    const free = bottom - under - say, hh = noHand ? 0 : comp === "C" ? (big ? 300 : bare && small ? clamp(free * .34, 112, 200) : clamp(free * .5, 150, 250)) : big ? 340 : clamp(Math.min(free - 124, 340), Math.min(204, free - 48), 340);
    L.hand = { x: pad, y: bottom - hh, w: W - 2 * pad, h: hh }; L.say = { x: pad, y: bottom - hh - say, w: W - 2 * pad, h: say }; L.spot[seat] = { x: (W - spotW) / 2, y: bottom - myH, w: spotW, h: myH };
  }
  if (bare && comp === "C") L.shop = { x: pad, y: under, w: W - 2 * pad, h: L.hand.y - 4 - under };
  L.hand ||= { x: pad, y: H + 10, w: W - 2 * pad, h: 240 };
  rv.forEach((i, k) => {
    const r = Math.floor(k / cols), inRow = r === rows - 1 ? cells - r * cols : cols, c = k - r * cols, arc = big && rows === 1 && n > 2 ? ((c - (cols - 1) / 2) / ((cols - 1) / 2)) ** 2 * 34 : 0;
    const x = (W - inRow * pw - (inRow - 1) * gap) / 2 + c * (pw + gap), yy = y + r * (cell + gap) + arc;
    L.seat[i] = { x, y: yy, w: pw, h: ph, kind }; L.spot[i] = { x, y: yy + ph + 4, w: pw, h: Math.max(60, cell - ph - 4 - arc) };
  });
  L.spot[seat].cell = 0;
  if (cells > n) { const r = rows - 1, inRow = cells - r * cols; L.spot[seat] = { x: (W - inRow * pw - (inRow - 1) * gap) / 2 + (inRow - 1) * (pw + gap), y: y + r * (cell + gap) + 24, w: pw, h: cell - 24, cell: 1 }; }
  const rb = comp === "B" ? y + rows * cell + (rows - 1) * gap + 8 : under, room = (comp === "B" && cells === n ? L.spot[seat].y : L.say.y - 4) - rb;
  L.decks = comp === "B" ? { ...deckRow(comp, W / 2, rb, W - 2 * pad, clamp(room, 60, 130), { max: 70 }), off: bare || room < 96 } : deckRow(comp, W / 2, rb, W - 2 * pad, Math.max(44, room), { max: comp === "C" ? (big ? 150 : long ? 116 : 104) : big ? 128 : long ? 100 : 84, gap: big ? 28 : 12 });
  L.end = { x: pad, y: rb, w: W - 2 * pad, h: (mine ? meY : H - sb) - rb - 8 }; if (comp === "D") { L.decks.off = true; L.say.y = H; }
  L.table = { x: -W * .3, y: top + ph * .55, w: W * 1.6, h: H * 1.25 };
}
function topRow(L, { x0, x1, y, gap, max, ph, kind, arc = 0, spotH }) {
  const { rv, n } = L, pw = Math.min(max, (x1 - x0 - gap * (n - 1)) / n), sx = (x0 + x1 - pw * n - gap * (n - 1)) / 2;
  rv.forEach((i, k) => { const t = n > 1 ? (k - (n - 1) / 2) / ((n - 1) / 2) : 0, yy = y + t * t * arc, x = sx + k * (pw + gap); L.seat[i] = { x, y: yy, w: pw, h: ph, kind }; L.spot[i] = { x, y: yy + ph + 5, w: pw, h: spotH }; });
}
// a phone on its side: your plate left, hand in the middle, words and button right
function short(L) {
  const { W, H, st, sb, n, noHand, comp, watching, bare, me: seat } = L, pad = 8, lw = clamp(W * .24, 176, 230), rw = clamp(W * .27, 200, 260), ph = 76, y0 = st + 6, base = H - sb - 8, top = y0 + ph + 6, meH = 124;
  const cx = lw + pad + 8, cw = W - lw - rw - 2 * pad - 16;
  topRow(L, { x0: pad + 50, x1: W - pad, y: y0, gap: 5, max: n === 1 ? 260 : 196, ph, kind: "slim", spotH: base - 142 - y0 - ph - 8 });
  L.seat[seat] = { x: pad, y: base - meH, w: lw, h: meH, kind: "mebox" }; L.act = { x: W - pad - rw, y: base - 52, w: rw, h: 52 };
  if (comp === "C") { const hh = noHand ? 0 : bare ? clamp((base - top) * .36, 92, 150) : clamp((base - top) * .42, 104, 170); L.shop = { x: cx, y: top, w: W - cx - pad, h: base - hh - top - 4 }; L.hand = { x: cx, y: base - hh, w: cw, h: hh }; L.decks = deckRow(comp, cx + cw / 2, top, cw, base - hh - top - 4, { max: 96, gap: 16 }); }
  else { L.hand = { x: cx, y: noHand ? H + 10 : top, w: cw, h: base - top }; L.decks = { ...deckRow(comp, pad + lw / 2, top + 16, lw, base - meH - top - 20, { max: 62, gap: 8 }), off: comp !== "A" }; }
  const sy = comp === "B" ? base - 128 : top + 28; L.say = { x: W - pad - rw, y: sy, w: rw, h: (comp === "B" && !watching ? base : L.act.y - 8) - sy };
  L.spot[seat] = { x: cx + 20, y: base - 136, w: cw - 40, h: 136 }; L.end = { x: cx, y: top, w: W - cx - pad, h: base - top }; if (comp === "D") L.say.y = H;
  L.table = { x: W * .06, y: y0 + ph * .5, w: W * .88, h: H * 1.3 };
}
// tablets on their side and laptops: the rivals arc round the far side of the table
function wide(L) {
  const { W, H, st, sb, n, noHand, comp, bare, me: seat } = L, pad = 20, lw = clamp(W * .2, 200, 262), rw = clamp(W * .235, 236, 310), ph = n === 1 ? 126 : 106, y0 = st + 14, base = H - sb - 16;
  const playH = bare && comp === "B" ? clamp(H * .29, 110, 260) : clamp(H * .2, 110, 190), cx = pad + lw + 16, cw = W - 2 * pad - lw - rw - 32, hh = clamp(H * .42, 240, 400) * (comp === "C" ? .8 : 1), meH = clamp(H * .2, 132, 160), sh = clamp(H * .2, 128, 168);
  topRow(L, { x0: pad + 56, x1: W - pad - 56, y: y0, gap: 14, max: n === 1 ? 330 : 236, ph, kind: n === 1 ? "solo" : "side", arc: n > 2 ? clamp(H * .075, 24, 70) : 0, spotH: playH });
  L.seat[seat] = { x: pad, y: base - meH, w: lw, h: meH, kind: "mebox" }; L.act = { x: W - pad - rw, y: base - 58, w: rw, h: 58 }; L.say = { x: W - pad - rw, y: L.act.y - 12 - sh, w: rw, h: sh };
  L.hand = { x: cx, y: base - hh, w: cw, h: hh }; const myH = Math.min(clamp(H * .3, 170, 240), hh); L.spot[seat] = { x: cx + 20, y: base - myH, w: cw - 40, h: myH };
  const bot = (comp === "B" ? L.spot[seat].y : L.hand.y) - 6, top = n % 2 && comp === "B" ? y0 + ph + playH + 12 : y0 + ph + 18;
  L.decks = deckRow(comp, W / 2, top, Math.min(W * .5, 620), Math.max(60, bot - top), { max: comp === "C" ? 128 : 104, gap: 26 }); if (bot - top < 96 || bare && comp === "B") L.decks.off = true; if (comp === "C") L.shop = { x: W / 2 - Math.min(W * .25, 320), y: top, w: Math.min(W * .5, 640), h: bot - top };
  if (noHand) L.hand.y = H + 10; if (comp === "D") { L.decks.off = true; L.say.y = H; }
  const ew = Math.min(760, W - 2 * (pad + lw + 16)); L.end = { x: (W - ew) / 2, y: y0 + ph + 30, w: ew, h: base - y0 - ph - 30 }; L.table = { x: W * .07, y: y0 + ph * .62, w: W * .86, h: H * 1.12 };
}
