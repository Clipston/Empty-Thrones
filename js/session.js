// A session is one game in progress: it owns the engine state and the order things happen in.
// The battle screen only draws events and sends back the player's choices, so every mode
// (quick, campaign, hot seat, online, tutorial) looks the same to it. See docs/ARCHITECTURE.md.
import ET from "./engine.js";
import { ROSTER } from "./roster.js";

const clone = o => structuredClone(o);

export class Session {
  constructor(mode) { this.mode = mode; this.g = null; this.seat = 0; this.metas = []; this.fns = new Set(); this.dead = false; this.fast = false; this.ask = null; }
  meta(i) { return this.metas[i]; }
  on(fn) { this.fns.add(fn); return () => this.fns.delete(fn); }
  // awaited: a listener that returns a promise (an animation) holds the game until it's done
  async emit(type, data = {}) { for (const fn of [...this.fns]) { if (this.dead) return; try { await fn({ type, g: this.g, ...data }); } catch (e) { console.error("session listener", type, e); } } }
  // wait for the player: resolves when the screen calls submitPlay / submitBuy
  waitFor(kind) { return new Promise(res => { this.ask = { kind, res }; }); }
  answer(kind, v) { const a = this.ask; if (!a || a.kind !== kind) return false; this.ask = null; a.res(v); return true; }
  submitPlay(play) { return this.answer("play", play); }   // { idxs, picks }
  submitBuy(fac) { return this.answer("buy", fac || null); }   // a faction, or null for no purchase
  canBuy(seat = this.seat) { const p = this.g.players[seat]; return !!p && p.alive && this.g.phase === "buy" && p.g >= ET.BUY && ET.FACTIONS.some(f => this.g.decks[f].length); }
  serialize() { return null; }
  leave() { this.dead = true; this.fns.clear(); this.ask = null; }
}

// One human (seat 0) against bots. Used by quick play and the campaign.
// cfg: { mode, rivals: [roster ids], level: "squire"|"knight"|"king", start: [{h,g}…], player: {name, crest}, seed?, battle? }
export class LocalSession extends Session {
  constructor(cfg, saved) {
    super(cfg.mode || "quick");
    this.cfg = cfg; this.battle = cfg.battle || null;
    const pl = cfg.player;
    this.metas = [{ name: pl.name, crest: pl.crest, you: true, bot: false }, ...cfg.rivals.map(id => ({ ...ROSTER[id], rosterId: id, bot: true }))];
    if (saved) this.g = saved;
    else {
      const seed = cfg.seed ?? Math.floor(Math.random() * 2 ** 32);
      this.g = ET.newGame(this.metas.map(m => m.name), { seed, start: cfg.start });
      this.g.players.forEach((p, i) => { p.human = i === 0; if (i) p.ai = { level: cfg.level || "knight", persona: ROSTER[cfg.rivals[i - 1]].persona }; });
    }
  }
  serialize() { return this.g.phase === "choose" ? { cfg: this.cfg, g: clone(this.g) } : null; }
  async start() {
    await this.emit("start");
    while (!this.dead && this.g.phase !== "over") await this.turn();
  }
  botPlay(p) { return (ET.hooks.play || ET.botChoose)(this.g, p); }
  async turn() {
    const g = this.g, me = g.players[0];
    let mine = null;
    if (me.alive) { const w = this.waitFor("play"); await this.emit("choose"); mine = await w; } else await this.emit("spectate");
    if (this.dead) return;
    const plays = []; for (const p of g.players) if (p.alive) plays[p.id] = p.human ? mine : this.botPlay(p);
    const before = clone(g);
    ET.resolveCards(g, plays);
    await this.emit("reveal", { before, reveal: g.reveal });
    if (this.dead) return;
    if (g.phase === "over") return this.emit("over", { winner: g.winner });
    let fac = null;
    if (this.canBuy()) { const w = this.waitFor("buy"); await this.emit("buy"); fac = await w; }
    if (this.dead) return;
    const b2 = clone(g);
    ET.buyAll(g, () => fac);
    await this.emit("bought", { before: b2, log: clone(g.buyLog) });
    if (this.dead) return;
    const b3 = clone(g);
    ET.endRound(g);
    await this.emit("draw", { before: b3 });
  }
}
