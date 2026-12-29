// Pass and play: one device goes round 2 to 6 people, computers can take the other seats. Contract: docs/ARCHITECTURE.md
import ET from "./engine.js";
import { Session } from "./session.js";
import { ROSTER, RIVALS, CRESTS } from "./roster.js";

const clone = o => structuredClone(o);
const MIN_PEOPLE = 2, MAX_LORDS = 6;

/* ---------- the game ---------- */
// cfg: { lords: [{ human: true, name, crest } | { human: false, rosterId, level }], seed? }
// Hands stay secret: `seat` is -1 (watching) whenever more than one person may be looking.
export class HotseatSession extends Session {
  constructor(cfg, saved) {
    super("hotseat");
    this.cfg = cfg; this.seat = -1;
    this.metas = cfg.lords.map(l => l.human ? { name: l.name, crest: l.crest, bot: false } : { ...ROSTER[l.rosterId], rosterId: l.rosterId, bot: true });
    if (saved) { this.g = saved; return; }
    this.g = ET.newGame(this.metas.map(m => m.name), { seed: cfg.seed ?? Math.floor(Math.random() * 2 ** 32) });
    this.g.players.forEach((p, i) => { const l = cfg.lords[i]; p.human = !!l.human; if (!l.human) p.ai = { level: l.level || "knight", persona: ROSTER[l.rosterId].persona }; });
  }
  meta(i) { return this.metas[i] && { ...this.metas[i], you: i === this.seat }; }
  // good all through the choosing: nobody's choice is in `g` until the reveal, so a restored game starts the round over
  serialize() { return this.g.phase === "choose" ? { cfg: this.cfg, g: clone(this.g) } : null; }
  people() { return this.g.players.filter(p => p.alive && p.human); }
  async start() {
    await this.emit("start");
    while (!this.dead && this.g.phase !== "over") await this.turn();
  }
  async look(seat) { if (this.seat !== seat) { this.seat = seat; await this.emit("seat"); } }
  // hand the device to a lord; the last person in the game keeps it
  async give(p) {
    if (this.people().length > 1) { await this.look(-1); await this.emit("handoff", { seat: p.id }); }
    if (!this.dead) await this.look(p.id);
  }
  // each person in turn, in secret; then everyone looks on, unless only one person is left to look
  async askAll(kind, event, who) {
    const got = {};
    for (const p of who) {
      await this.give(p); if (this.dead) return got;
      const w = this.waitFor(kind); await this.emit(event); got[p.id] = await w;
      if (this.dead) return got;
    }
    if (this.people().length !== 1) await this.look(-1);
    return got;
  }
  botPlay(p) { return (ET.hooks.play || ET.botChoose)(this.g, p); }
  async turn() {
    const g = this.g, people = this.people();
    const mine = await this.askAll("play", "choose", people);
    if (!this.dead && !people.length) await this.emit("spectate");
    if (this.dead) return;
    const plays = []; for (const p of g.players) if (p.alive) plays[p.id] = p.human ? mine[p.id] : this.botPlay(p);
    const before = clone(g);
    ET.resolveCards(g, plays);
    await this.emit("reveal", { before, reveal: g.reveal });
    if (this.dead) return;
    if (g.phase === "over") { await this.look(-1); return this.emit("over", { winner: g.winner }); }
    const want = await this.askAll("buy", "buy", this.people().filter(p => this.canBuy(p.id)));
    if (this.dead) return;
    const b2 = clone(g);
    ET.buyAll(g, p => want[p.id] || null);
    // two people can want the last card of a deck: the one who missed out keeps their gold
    const missed = this.people().filter(p => want[p.id] && !g.buyLog.some(b => b.id === p.id)).map(p => ({ id: p.id, name: p.name, fac: want[p.id] }));
    await this.emit("bought", { before: b2, log: clone(g.buyLog), missed });
    if (this.dead) return;
    const b3 = clone(g);
    ET.endRound(g);
    await this.emit("draw", { before: b3 });
  }
}
export const resume = (app, save) => app.play(new HotseatSession(save.cfg, save.g));

/* ---------- the setup screen ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const attempt = (f, dflt) => { try { return f() || dflt; } catch (e) { return dflt; } };
const cap = s => s[0].toUpperCase() + s.slice(1);
const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const BACK = ic("M14.6 4.2 7 12l7.6 7.8 2.2-2.1L11.3 12l5.5-5.7z"), CROSS = ic("M6.300 4.500 12 10.200l5.700-5.700 1.800 1.800L13.800 12l5.700 5.700-1.800 1.800L12 13.800l-5.700 5.700-1.800-1.800L10.200 12 4.500 6.300z"),
  PLUS = ic("M10.600 4h2.800v6.600H20v2.800h-6.600V20h-2.800v-6.600H4v-2.800h6.600z"), PEN = ic("M4 20l1.200-5L16.400 3.800a1.700 1.700 0 0 1 2.400 0l1.400 1.400a1.700 1.700 0 0 1 0 2.400L9 18.800z");
const LEVELS = ["squire", "knight", "king"];
const tidy = s => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 18);

function style() {
  if (document.querySelector("link[data-hotseat]")) return;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.hotseat = ""; l.href = new URL("../css/hotseat.css", import.meta.url).href;
  return new Promise(res => { l.onload = l.onerror = res; setTimeout(res, 1500); document.head.append(l); });
}

export async function hotseat(root, app) {
  await style();
  app.scene.set("table"); app.audio.music("title");
  const free = (kind, all) => all.find(x => !lords.some(l => l[kind] === x)) || all[0];
  // every lord keeps both sides, so switching between person and computer loses nothing typed
  const lords = [];
  const add = (human, o = {}) => lords.push({ human, name: "", crest: free("crest", CRESTS), rosterId: free("rosterId", RIVALS), level: "knight", ...o });
  const last = app.store.get("hotseat", null);
  if (Array.isArray(last) && last.length >= MIN_PEOPLE && last.length <= MAX_LORDS) for (const l of last) add(!!l.human, { name: tidy(l.name), ...(CRESTS.includes(l.crest) && { crest: l.crest }), ...(RIVALS.includes(l.rosterId) && { rosterId: l.rosterId }), ...(LEVELS.includes(l.level) && { level: l.level }) });
  else { const n = app.settings.get("name"); add(true, { name: n === "Your lord" ? "" : tidy(n), crest: app.settings.get("crest") }); add(true); }

  root.innerHTML = `<div class="hs"><header class="hs-head"><button type="button" class="hs-round" data-do="back" aria-label="Back">${BACK}</button><h1>Pass and play</h1></header>
    <p class="hs-how">One device, passed from lord to lord. Everyone picks in secret, then you watch the cards turn over together.</p>
    <div class="hs-roll sheet"><ol class="hs-list"></ol><button type="button" class="hs-add" data-do="add">${PLUS}<span>Add a lord</span></button></div>
    <footer class="hs-foot"><p class="hs-note" role="status" aria-live="polite"></p><button type="button" class="btn primary hs-start" data-do="start">Start the game</button></footer></div>`;
  const $ = s => root.querySelector(s), list = $(".hs-list"), note = $(".hs-note"), start = $(".hs-start");
  const keep = () => app.store.set("hotseat", lords);
  const called = (l, i) => l.human ? l.name || `Lord ${i + 1}` : ROSTER[l.rosterId].name;
  const art = l => { const P = app.parts.portraits, m = l.human ? { name: l.name || "?", crest: l.crest } : { ...ROSTER[l.rosterId], rosterId: l.rosterId };
    return attempt(() => P.face(m, "calm"), "") || attempt(() => l.human ? P.crest(l.crest) : P.portrait(l.rosterId, { mood: "calm" }), "") || `<b>${esc(l.human ? l.crest[0].toUpperCase() : m.name.split(" ").at(-1)[0])}</b>`; };
  const ring = l => `<span class="hs-ring f-${l.human ? "none" : ROSTER[l.rosterId].faction}">${art(l)}</span>`;
  const seg = (i, key, legend, opts, val) => `<fieldset class="hs-seg"><legend>${legend}</legend>${opts.map(([v, t]) => `<label><input type="radio" name="hs-${key}-${i}" data-key="${key}" value="${v}" ${v === val ? "checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>`;

  const row = (l, i) => { const nm = esc(called(l, i)); return `<li class="hs-row ${l.human ? "person" : "computer"}" data-i="${i}">
      <button type="button" class="hs-face" data-do="face" aria-label="${l.human ? `Change the crest of ${nm}, now the ${l.crest}` : `Choose another lord instead of ${nm}`}">${ring(l)}<i>${PEN}</i></button>
      <div class="hs-who">${l.human ? `<input type="text" class="hs-name" maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Name of lord ${i + 1}" placeholder="Lord ${i + 1}" value="${esc(l.name)}">`
        : `<p class="hs-npc"><b>${nm}</b><span>${esc(ROSTER[l.rosterId].epithet)}</span></p>`}
        ${lords.length > MIN_PEOPLE ? `<button type="button" class="hs-x" data-do="remove" aria-label="Remove ${nm}">${CROSS}</button>` : ""}</div>
      <div class="hs-opts">${seg(i, "kind", `Who plays ${nm}`, [["person", "Person"], ["computer", "Computer"]], l.human ? "person" : "computer")}
        ${l.human ? "" : seg(i, "level", `How well ${nm} plays`, LEVELS.map(v => [v, cap(v)]), l.level)}</div></li>`; };
  // why the game can't start yet, or ""
  const trouble = () => {
    if (lords.filter(l => l.human).length < MIN_PEOPLE) return "Pass and play needs two people or more.";
    const names = lords.map((l, i) => called(l, i)), twice = names.find((n, i) => names.some((m, j) => j < i && m.toLowerCase() === n.toLowerCase()));
    return twice ? `Two lords are called ${twice}. Give one another name.` : "";
  };
  const tell = () => {
    const t = trouble(), n = lords.filter(l => l.human).length, c = lords.length - n;
    note.textContent = t || `${n} people${c ? ` and ${c} computer${c > 1 ? "s" : ""}` : ""}. ${called(lords.find(l => l.human), lords.findIndex(l => l.human))} goes first.`;
    note.classList.toggle("bad", !!t); start.disabled = !!t;
  };
  const draw = focus => {
    list.innerHTML = lords.map(row).join(""); $(".hs-add").hidden = lords.length >= MAX_LORDS;
    tell(); keep(); if (focus) $(focus)?.focus({ preventScroll: true });
  };
  // every crest and every computer lord sits once: taking one that's in use swaps the two
  const chooseFace = async i => {
    const l = lords[i], key = l.human ? "crest" : "rosterId", all = l.human ? CRESTS : RIVALS;
    const v = await app.modal(`<div class="hs-pick"><h2>${l.human ? "Choose a crest" : "Choose a lord"}</h2><div class="hs-grid">${all.map(x => { const by = lords.findIndex(o => o !== l && o.human === l.human && o[key] === x), t = { ...l, [key]: x };
      return `<button type="button" data-close="${x}" aria-pressed="${l[key] === x}" ${l[key] === x ? "autofocus" : ""}>${ring(t)}<b>${esc(l.human ? cap(x) : ROSTER[x].name)}</b>${by >= 0 ? `<small>${l.human ? esc(called(lords[by], by)) : "Seated"}</small>` : ""}</button>`; }).join("")}</div><button type="button" class="btn quiet" data-close="">Keep this one</button></div>`);
    if (!v || !root.isConnected || v === l[key]) return;
    const other = lords.find(o => o !== l && o[key] === v); if (other) other[key] = l[key];
    l[key] = v; app.audio.play("select"); draw(`[data-i="${i}"] .hs-face`);
  };
  const go = async () => {
    if (trouble()) return;
    app.audio.play("lock"); app.haptic(20); keep();
    const ask = app.parts.menus?.confirmDrop; if (ask && !(await ask(app))) return;
    app.play(new HotseatSession({ lords: lords.map((l, i) => l.human ? { human: true, name: called(l, i), crest: l.crest } : { human: false, rosterId: l.rosterId, level: l.level }) }));
  };

  root.addEventListener("click", e => {
    const b = e.target.closest("[data-do]"); if (!b) return;
    const i = +b.closest("[data-i]")?.dataset.i;
    if (b.dataset.do === "start") return go();
    if (b.dataset.do === "remove") { lords.splice(i, 1); app.audio.play("deselect"); return draw(".hs-add"); }
    app.audio.play("tap"); app.haptic();
    if (b.dataset.do === "back") return app.go("title");
    if (b.dataset.do === "face") return chooseFace(i);
    if (b.dataset.do === "add") { add(lords.filter(l => l.human).length < MIN_PEOPLE); draw(); const r = list.lastElementChild; r.classList.add("new"); r.scrollIntoView({ block: "nearest", behavior: app.reduced() ? "auto" : "smooth" }); r.querySelector("input:checked").focus({ preventScroll: true }); }
  });
  root.addEventListener("change", e => {
    const { key } = e.target.dataset, li = e.target.closest("[data-i]"); if (!key || !li) return;
    const i = +li.dataset.i, l = lords[i]; app.audio.play("tap");
    if (key === "level") { l.level = e.target.value; return keep(); }
    l.human = e.target.value === "person"; draw(`[data-i="${i}"] [data-key="kind"]:checked`);
  });
  root.addEventListener("input", e => { if (e.target.matches(".hs-name")) { const i = +e.target.closest("[data-i]").dataset.i; lords[i].name = tidy(e.target.value); tell(); keep(); } });
  root.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches(".hs-name")) e.target.blur(); });
  draw();
}
export const screens = { hotseat };
