// Title, new game, settings, results and the pause menu. Contract: docs/ARCHITECTURE.md
import { store } from "./store.js";
import { ROSTER, RIVALS, CRESTS } from "./roster.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const cap = s => s[0].toUpperCase() + s.slice(1);
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const attempt = (f, dflt) => { try { return f() ?? dflt; } catch (e) { console.error(e); return dflt; } };

/* ---------- small drawings ---------- */
const icon = (d, box = "0 0 24 24") => `<svg class="mn-ic" viewBox="${box}" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = {
  back: icon("M14.6 4.2 7 12l7.6 7.8 2.2-2.1L11.3 12l5.5-5.7z"),
  shuffle: icon("M3 6h4.2l9 10H18v-3l4 4.2-4 4.1v-3h-3L6 8.300H3zM3 18.300h4.200l2.3-2.5-1.6-1.800L6 16H3zM12.4 10l1.6 1.800L16.2 8.300H18v3L22 7.1 18 3v3h-3z"),
  pen: icon("M4 20l1.2-5L16.4 3.800a1.7 1.7 0 0 1 2.4 0l1.4 1.400a1.7 1.7 0 0 1 0 2.400L9 18.800z"),
  minus: icon("M4 10.400h16v3.200H4z"), plus: icon("M10.4 4h3.200v6.400H20v3.200h-6.400V20h-3.200v-6.400H4v-3.200h6.400z"),
  heart: icon("M12 21C4 15 2.5 11.5 2.5 8.300A4.9 4.9 0 0 1 12 6.700a4.9 4.9 0 0 1 9.5 1.600C21.5 11.5 20 15 12 21z"),
  gold: icon("M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 3.200a5.8 5.8 0 1 0 0 11.6 5.8 5.8 0 0 0 0-11.600z"),
  cards: icon("M9 2.500h9A1.5 1.5 0 0 1 19.5 4v13A1.5 1.5 0 0 1 18 18.500H9A1.5 1.5 0 0 1 7.5 17V4A1.5 1.5 0 0 1 9 2.500zM5.5 6v14.500H15V22H5a1.5 1.5 0 0 1-1.5-1.500V6z"),
  crown: icon("M4 19 2 7.500l5.2 4L12 4l4.8 7.5 5.2-4L20 19z"),
};
const stat = (app, k) => attempt(() => app.parts.cards.statIcon(k), IC[k]);
// a lord's face in a brass ring, or their crest; an initial if the drawings aren't there
function face(app, meta, mood = "calm", cls = "") {
  const P = app.parts.portraits || {};
  const art = attempt(() => P.face?.(meta, mood) || (meta.rosterId ? P.portrait?.(meta.rosterId, { mood }) : P.crest?.(meta.crest)), "")
    || `<b>${esc((meta.name || "?").replace(/^(Lady|Lord|Baron|Dame|Sir|The) /, "")[0])}</b>`;
  return `<span class="mn-face ${cls} f-${esc(meta.faction || "none")}">${art}</span>`;
}
const rosterMeta = id => ({ ...ROSTER[id], rosterId: id });

/* ---------- shared controls ---------- */
let uid = 0;
function choice({ legend, options, value, onPick, hideLegend }) {
  const n = "mn" + ++uid;
  const f = el(`<fieldset class="mn-choice"><legend class="${hideLegend ? "mn-sr" : ""}">${esc(legend)}</legend><div class="mn-seg">${options.map(([v, label]) =>
    `<label><input type="radio" name="${n}" value="${esc(v)}" ${String(v) === String(value) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div></fieldset>`);
  f.addEventListener("change", e => onPick(e.target.value));
  return f;
}
function slider({ label, value, onInput, onDone }) {
  const show = v => v ? Math.round(v * 100) + "%" : "Off";
  const r = el(`<label class="mn-slider"><span>${esc(label)}</span><output>${show(value)}</output><input type="range" min="0" max="1" step="0.05" value="${value}" aria-label="${esc(label)}"></label>`);
  const inp = r.querySelector("input"), out = r.querySelector("output"), paint = () => { inp.style.setProperty("--v", inp.value * 100 + "%"); out.textContent = show(+inp.value); inp.setAttribute("aria-valuetext", show(+inp.value)); };
  paint(); inp.addEventListener("input", () => { paint(); onInput(+inp.value); }); inp.addEventListener("change", () => onDone?.(+inp.value));
  return r;
}
function toggle({ label, hint, value, onFlip }) {
  const b = el(`<button type="button" class="mn-toggle" role="switch" aria-checked="${!!value}"><span>${esc(label)}${hint ? `<small>${esc(hint)}</small>` : ""}</span><i aria-hidden="true"></i></button>`);
  b.addEventListener("click", () => { const v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", v); onFlip(v); });
  return b;
}
// name and crest, saved as they change
function identity(app, onChange = () => {}) {
  const s = app.settings, n = "mn" + ++uid;
  const d = el(`<div class="mn-id">
    <label class="mn-name"><span>Your name</span><input type="text" maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(s.get("name"))}"></label>
    <fieldset class="mn-crests"><legend>Your crest</legend><div>${CRESTS.map(c => `<label><input type="radio" name="${n}" value="${c}" ${s.get("crest") === c ? "checked" : ""}>${face(app, { name: c, crest: c })}<span>${cap(c)}</span></label>`).join("")}</div></fieldset></div>`);
  const inp = d.querySelector("input[type=text]");
  inp.addEventListener("input", () => { s.set("name", inp.value.trim() || "Your lord"); onChange(); });
  inp.addEventListener("blur", () => { inp.value = s.get("name"); });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  d.querySelector("fieldset").addEventListener("change", e => { s.set("crest", e.target.value); app.audio.play("select"); onChange(); });
  return d;
}
const head = (title, app, to = () => app.go("title")) => {
  const h = el(`<header class="mn-head"><button type="button" class="mn-round" aria-label="Back">${IC.back}</button><h1>${esc(title)}</h1></header>`);
  h.querySelector("button").onclick = () => { app.audio.play("tap"); to(); };
  return h;
};

/* ---------- the saved game ---------- */
export function saveLine(app) {
  const s = store.get("save"); if (!app.hasSave() || !s) return "";
  const g = s.g, others = g.players.filter((p, i) => i && p.alive).map(p => p.name), all = others.length ? others : g.players.slice(1).map(p => p.name);
  if (s.mode === "hotseat") return `Round ${g.round}, ${g.players.length} lords on one device`;
  return `Round ${g.round} against ${all[0]}${all.length > 1 ? ` and ${all.length - 1} other${all.length > 2 ? "s" : ""}` : ""}`;
}
// starting another game replaces the saved one: ask first. Resolves true to go ahead.
export async function confirmDrop(app) {
  if (!app.hasSave()) return true;
  const a = await app.modal(`<div class="mn-ask"><h2>You have a game waiting</h2><p>${esc(saveLine(app))}. A new game will replace it.</p>
    <div class="mn-stack"><button class="btn primary" data-close="old">Continue that game</button><button class="btn" data-close="new">Start a new game</button></div></div>`);
  if (a === "old") app.resume();
  return a === "new";
}

/* ---------- title ---------- */
function title(root, app) {
  app.scene.set("title"); app.audio.music("title");
  const once = () => { app.audio.unlock(); app.audio.music("title"); };
  root.addEventListener("pointerdown", once, { once: true });
  const saved = app.hasSave(), novice = !store.get("tutorialDone") && !saved;
  const prog = attempt(() => app.parts.campaign?.progress?.(), null), won = prog && prog.total ? (prog.done >= prog.total ? "Won" : prog.done ? `${prog.done} of ${prog.total} won` : "") : "";
  const items = [
    saved && { id: "continue", label: "Continue", sub: saveLine(app), go: () => app.resume() },
    { id: "learn", label: "Learn to play", sub: novice ? "New here? Start with a short lesson" : "", go: () => app.go("tutorial") },
    { id: "campaign", label: "Campaign", sub: won, go: () => app.go("campaign") },
    { id: "quick", label: "Quick game", go: () => app.go("setup") },
    { id: "online", label: "Play online", hidden: true, go: () => app.go("online") },
    { id: "hotseat", label: "Pass and play", go: () => app.go("hotseat") },
  ].filter(Boolean);
  const lead = saved ? "continue" : novice ? "learn" : "campaign";
  if (lead !== "learn") items.push(items.splice(items.findIndex(i => i.id === "learn"), 1)[0]);
  const leadItem = items.splice(items.findIndex(i => i.id === lead), 1)[0]; items.unshift(leadItem);
  if (lead === "campaign" && !leadItem.sub) leadItem.sub = "Fight your way to the throne";
  root.innerHTML = `<div class="mn-title"><h1 class="mn-mark">${WORDMARK}</h1>
    <nav class="mn-menu" aria-label="Main menu">${items.map((it, i) => i === 0
      ? `<button type="button" class="mn-plaque" data-go="${it.id}"><span><b>${it.label}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span></button>`
      : `<button type="button" class="mn-item" data-go="${it.id}" ${it.hidden ? "hidden" : ""}><span>${it.label}${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span></button>`).join("")}
      <div class="mn-row"><button type="button" class="mn-item" data-go="codex"><span>Cards</span></button><button type="button" class="mn-item" data-go="records"><span>Records</span></button><button type="button" class="mn-item" data-go="settings"><span>Settings</span></button></div></nav></div>`;
  const nav = root.querySelector("nav");
  nav.addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    app.audio.unlock(); app.audio.play("tap"); app.haptic();
    const it = items.find(i => i.id === b.dataset.go); it ? it.go() : app.go(b.dataset.go);
  });
  nav.addEventListener("keydown", e => {
    const d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const bs = [...nav.querySelectorAll("button:not([hidden])")], i = bs.indexOf(document.activeElement); bs[(i + d + bs.length) % bs.length].focus(); e.preventDefault();
  });
  Promise.resolve(attempt(() => app.parts.online?.available?.(), false)).then(ok => { if (ok) nav.querySelector('[data-go="online"]').hidden = false; }, () => {});
}

/* ---------- new game: seating the lords ---------- */
const HABITS = { warden: "Likes to shield.", brute: "Likes to strike.", miser: "Likes gold." };
const LEVELS = [["squire", "Squire", "They make mistakes. Good for your first games."], ["knight", "Knight", "They play well and watch your gold."], ["king", "King", "They work out what you might hold, and rarely slip."]];
const pickSome = (from, n) => { const a = [...from]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
function setup(root, app) {
  app.scene.set("table"); app.audio.music("title");
  const last = store.get("setup", {});
  let rivals = (last.rivals || []).filter(id => RIVALS.includes(id)).slice(0, 5); if (!rivals.length) rivals = RIVALS.slice(0, 3);
  let level = LEVELS.some(l => l[0] === last.level) ? last.level : store.get("tutorialDone") ? "knight" : "squire";
  const wrap = el(`<div class="mn-setup"><div class="mn-table"><div class="mn-wood" aria-hidden="true"></div>
      <div class="mn-count" role="group" aria-label="How many rivals"><button type="button" class="mn-round" data-n="-1" aria-label="One rival fewer">${IC.minus}</button><p aria-live="polite"></p><button type="button" class="mn-round" data-n="1" aria-label="One rival more">${IC.plus}</button></div>
      <div class="mn-seats"></div><button type="button" class="mn-seat mn-you"></button></div>
    <div class="mn-side"><div class="mn-bench"><div class="mn-benchhead"><p class="mn-note" aria-live="polite">Tap a lord to seat them or send them away.</p><button type="button" class="mn-shuffle">${IC.shuffle}<span>Shuffle</span></button></div><div class="mn-lords">${RIVALS.map(id =>
      `<button type="button" data-id="${id}" aria-pressed="false" aria-label="${esc(ROSTER[id].name)}, ${esc(ROSTER[id].epithet)}">${face(app, rosterMeta(id))}<span>${esc(ROSTER[id].name.split(" ")[1])}</span></button>`).join("")}</div></div>
      <div class="mn-level"></div><button type="button" class="mn-plaque mn-start"><span><b>Start the game</b></span></button></div></div>`);
  root.append(head("Seat your rivals", app), wrap);
  const $ = s => wrap.querySelector(s), seats = $(".mn-seats"), note = $(".mn-note");
  const keep = () => store.set("setup", { rivals, level });
  const you = () => { const s = app.settings.all(); $(".mn-you").innerHTML = `${face(app, { name: s.name, crest: s.crest, you: true })}<span class="mn-tag">${esc(s.name)}${IC.pen}</span>`; $(".mn-you").setAttribute("aria-label", `You: ${s.name}. Change name and crest`); };
  const place = () => {
    const n = rivals.length, spread = [0, 0, 100, 124, 164, 204][n];
    rivals.forEach((id, i) => {
      let b = seats.querySelector(`[data-id="${id}"]`);
      if (!b) { b = el(`<button type="button" class="mn-seat" data-id="${id}" aria-label="Send ${esc(ROSTER[id].name)} away">${face(app, rosterMeta(id))}<span class="mn-tag">${esc(ROSTER[id].name.split(" ")[1])}</span></button>`); seats.append(b); if (!app.reduced()) b.animate([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); }
      const a = (-90 + (n > 1 ? -spread / 2 + spread * i / (n - 1) : 0)) * Math.PI / 180;
      b.style.setProperty("--x", Math.cos(a).toFixed(3)); b.style.setProperty("--y", Math.sin(a).toFixed(3));
    });
    for (const b of [...seats.children]) if (!rivals.includes(b.dataset.id)) b.remove();
    for (const b of wrap.querySelectorAll(".mn-lords button")) b.setAttribute("aria-pressed", rivals.includes(b.dataset.id));
    $(".mn-count p").innerHTML = `<b>${n}</b> ${n === 1 ? "rival" : "rivals"}`;
    $('[data-n="-1"]').disabled = n <= 1; $('[data-n="1"]').disabled = n >= 5; keep();
  };
  const say = id => { const r = ROSTER[id]; note.innerHTML = `<b>${esc(r.name)}, ${esc(r.epithet)}.</b> ${HABITS[r.persona] || ""}`; };
  const flip = id => {
    if (rivals.includes(id)) { if (rivals.length === 1) { note.textContent = "Somebody has to sit across from you."; return app.audio.play("error"); } rivals = rivals.filter(x => x !== id); note.textContent = `${ROSTER[id].name} leaves the table.`; app.audio.play("deselect"); }
    else { if (rivals.length >= 5) { note.textContent = "The table is full. Send someone away first."; return app.audio.play("error"); } rivals.push(id); say(id); app.audio.play("select"); }
    app.haptic(); place();
  };
  wrap.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.id) return flip(b.dataset.id);
    if (b.dataset.n) { const free = RIVALS.filter(x => !rivals.includes(x)); return flip(b.dataset.n > 0 ? pickSome(free, 1)[0] : rivals.at(-1)); }
    if (b.matches(".mn-shuffle")) { rivals = pickSome(RIVALS, rivals.length); seats.replaceChildren(); app.audio.play("shuffle"); note.textContent = "Tonight: " + list(rivals.map(id => ROSTER[id].name)) + "."; return place(); }
    if (b.matches(".mn-you")) {
      app.audio.play("tap"); const d = el(`<div class="mn-ask"><h2>Your lord</h2></div>`); d.append(identity(app, you), el(`<div class="mn-stack"><button class="btn primary" data-close="ok">Done</button></div>`));
      await app.modal(d); return you();
    }
    if (b.matches(".mn-start")) { app.audio.play("lock"); app.haptic(20); keep(); if (await confirmDrop(app)) app.startLocal({ mode: "quick", rivals: [...rivals], level }); }
  });
  const line = el(`<p class="mn-line" aria-live="polite"></p>`), told = () => line.textContent = LEVELS.find(l => l[0] === level)[2];
  $(".mn-level").append(choice({ legend: "How well they play", hideLegend: true, options: LEVELS, value: level, onPick: v => { level = v; told(); keep(); app.audio.play("tap"); } }), line); told();
  you(); place();
}

/* ---------- settings ---------- */
const speedOf = v => v < 0.8 ? 0.5 : v > 1.4 ? 2 : 1;
function settingsBody(app, { inGame } = {}) {
  const s = app.settings, box = el(`<div class="mn-settings"></div>`), group = (...x) => { const g = el(`<div class="mn-group"></div>`); g.append(...x); box.append(g); };
  if (!inGame) group(identity(app));
  group(
    slider({ label: "Music", value: s.get("music"), onInput: v => s.set("music", v) }),
    slider({ label: "Sounds", value: s.get("sfx"), onInput: v => s.set("sfx", v), onDone: () => app.audio.play("coin") }));
  group(
    choice({ legend: "Game speed", value: speedOf(s.get("speed")), options: [[0.5, "Slow"], [1, "Normal"], [2, "Fast"]], onPick: v => { s.set("speed", +v); app.audio.play("tap"); } }),
    ...[["confirmPlay", "Ask before playing cards", "One more tap, so no card slips out"], ["reduceMotion", "Less movement", "No shaking or flying cards"], ["haptics", "Vibration", "On phones that can"]].map(([k, label, hint]) =>
      toggle({ label, hint, value: s.get(k), onFlip: v => { s.set(k, v); app.audio.play("tap"); if (k === "haptics") app.haptic(30); } })));
  if (!inGame) {
    const r = el(`<div class="mn-reset"></div>`), idle = () => {
      r.innerHTML = `<button type="button" class="btn quiet">Erase saved progress</button>`;
      r.firstElementChild.onclick = () => {
        r.innerHTML = `<p>This erases your saved game, campaign, records and deeds. Your settings stay. It can't be undone.</p><div><button type="button" class="btn">Keep it all</button><button type="button" class="btn danger">Erase it</button></div>`;
        const [no, yes] = r.querySelectorAll("button"); no.onclick = () => { idle(); r.firstElementChild.focus(); }; no.focus();
        r.scrollIntoView({ block: "end" });
        yes.onclick = () => { erase(); idle(); app.toast("Everything is erased. The hall is yours again."); };
      };
    };
    idle(); r.classList.add("mn-group-bare"); box.append(r);
  }
  return box;
}
function erase() {
  const keys = new Set(Object.keys(store.dump()));
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("empty-thrones/")) keys.add(k.slice(14)); } } catch (e) {}
  for (const k of keys) if (k !== "settings") store.set(k, null);
}
function settingsScreen(root, app, { back = "title" } = {}) {
  app.scene.set("quiet"); app.audio.music("title");
  root.append(head("Settings", app, () => app.go(back)), settingsBody(app));
}

/* ---------- results ---------- */
// "had 17 gold with The Chest Throne" -> a sentence about whoever did it
function howLine(w, subject, you) {
  const how = String(w.how || "won"), many = (w.ids || []).length > 1;
  if (many) return /most gold/.test(how) ? `${subject} had the same gold when the last lords fell together.` : `${subject} reached the goal at once, with the same gold.`;
  return `${subject} ${you ? how.replace(/^was\b/, "were") : how}.`;
}
function results(root, app, params = {}) {
  const session = params.session || app.session, g = session?.g, w = params.winner || g?.winner;
  if (!g || !w) return void app.go("title");
  const ids = w.ids?.length ? w.ids : [w.id], meta = i => session.meta?.(i) || { name: g.players[i].name }, name = i => meta(i).name || g.players[i].name;
  const me = session.mode === "hotseat" ? -1 : session.seat >= 0 ? session.seat : (session.metas || []).findIndex(m => m?.you);
  const watching = me < 0, won = !watching && ids.includes(me), tie = ids.length > 1, good = won || watching;
  document.querySelector("#toasts")?.replaceChildren();   // the deeds are listed below: no need to say them twice
  app.scene.set(good ? "victory" : "defeat"); app.audio.music(good ? "victory" : "defeat");
  const heading = tie ? (won ? "You share the throne" : `${list(ids.map(name))} share the throne`) : won ? "The throne is yours" : `${name(ids[0])} takes the throne`;
  const how = howLine(w, tie ? (won ? (ids.length > 2 ? "You all" : `You and ${name(ids.find(i => i !== me))}`) : ids.length > 2 ? "They all" : "They both") : won ? "You" : name(ids[0]), won);
  const lost = !watching && !won ? (g.players[me]?.alive ? " You were still standing." : " You fell along the way.") : "";
  const order = [...g.players].sort((a, b) => ids.includes(b.id) - ids.includes(a.id) || b.alive - a.alive || b.h - a.h || b.g - a.g);
  const owned = p => p.hand.length + p.deck.length + p.disc.length;
  const deeds = [].concat(attempt(() => app.parts.records?.lastDeeds?.(), []) || []);
  const again = { quick: ["Play again", "Change lords"], campaign: ["Back to the campaign"], hotseat: ["Play again"], online: ["Back to the table"] }[session.mode] || ["Play a quick game"];
  root.classList.add(good ? "won" : "lost");
  root.innerHTML = `<div class="mn-results"><div class="mn-poster">
      <div class="mn-throned n${Math.min(ids.length, 3)}">${ids.slice(0, 3).map(i => face(app, meta(i), "smug", "big")).join("")}<i class="mn-crown">${CROWN}</i></div>
      <h1>${esc(heading)}</h1><p>${esc(how + lost)}</p></div>
    <div class="mn-after">${deeds.length ? `<div class="mn-deeds">${deeds.map(d => `<p>${attempt(() => app.parts.records.seal(d.id), IC.crown)}<span><b>${esc(d.name || d.title || d)}</b>${d.text || d.desc ? ` ${esc(d.text || d.desc)}` : ""}</span></p>`).join("")}</div>` : ""}
      <div class="sheet mn-ledger"><h2>After ${g.round} ${g.round === 1 ? "round" : "rounds"}</h2><table><thead class="mn-sr"><tr><th>Lord</th><th>Hearts</th><th>Gold</th><th>Cards owned</th></tr></thead><tbody>${order.map(p =>
        `<tr class="${p.alive || ids.includes(p.id) ? "" : "out"} ${ids.includes(p.id) ? "win" : ""}"><th scope="row"><div>${face(app, meta(p.id), p.alive || ids.includes(p.id) ? "calm" : "out")}<span>${esc(name(p.id))}${p.id === me ? `<small>You${p.alive ? "" : ", out"}</small>` : p.alive ? "" : "<small>Out</small>"}</span></div></th><td><span class="h">${stat(app, "heart")}${p.h}</span></td><td><span class="g">${stat(app, "gold")}${p.g}</span></td><td><span class="c">${stat(app, "cards")}${owned(p)}</span></td></tr>`).join("")}</tbody></table></div>
      <div class="mn-end"><button type="button" class="mn-plaque" data-do="0"><span><b>${again[0]}</b></span></button><div>${again[1] ? `<button type="button" class="btn" data-do="1">${again[1]}</button>` : ""}<button type="button" class="btn" data-do="title">Title</button></div></div></div></div>`;
  if (won) attempt(() => app.fx.confetti());
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-do]"); if (!b) return; app.audio.play("tap"); app.haptic();
    if (b.dataset.do === "title") return app.quit();
    if (b.dataset.do === "1") { session.leave?.(); app.session = null; return app.go("setup"); }
    if (session.mode === "quick" && session.cfg) { const { seed, player, ...cfg } = session.cfg; return app.startLocal(cfg); }
    session.leave?.(); app.session = null; app.go({ campaign: "campaign", hotseat: "hotseat", online: "online" }[session.mode] || "setup");
  });
  return () => app.fx.clear?.();
}

/* ---------- pause ---------- */
export async function openPause(app) {
  const mode = app.session?.mode, kept = ["quick", "campaign", "hotseat"].includes(mode);
  const s = app.session, here = app.screen, g = s?.g, ask = v => app.modal(v);
  while (app.session === s && app.screen === here) {   // the game can move on, or end, under an open sheet
    const ended = !!document.querySelector(".bt-end");
    const a = await ask(`<div class="mn-ask mn-pause"><h2>Paused</h2>${g ? `<p>Round ${g.round}</p>` : ""}<div class="mn-stack">
      <button class="btn primary" data-close="resume">Back to the game</button><button class="btn" data-close="rules">Rules</button><button class="btn" data-close="settings">Settings</button><button class="btn" data-close="leave">Leave the game</button></div>
      <p class="mn-line">${ended ? "The game is over." : kept ? "Your game is saved. Continue it from the title." : mode === "online" ? "If you leave, a computer lord takes your seat." : mode === "tutorial" ? "You can take the lesson again from the title." : ""}</p></div>`);
    app.audio.play("tap");
    if (a === "settings") { const d = el(`<div class="mn-ask"><h2>Settings</h2></div>`); d.append(settingsBody(app, { inGame: true }), el(`<div class="mn-stack"><button class="btn primary" data-close="ok">Done</button></div>`)); await ask(d); continue; }
    if (a === "rules") { const r = attempt(() => app.parts.codex?.openRules?.(app), null); if (r?.then) { await r; continue; } return; }
    if (a === "leave") {
      if (mode === "online" && !ended) { const sure = await ask(`<div class="mn-ask"><h2>Leave the table?</h2><p>A computer lord takes your seat and the others play on.</p><div class="mn-stack"><button class="btn primary" data-close="stay">Stay</button><button class="btn danger" data-close="go">Leave</button></div></div>`); if (sure !== "go") continue; }
      return app.quit();
    }
    return;
  }
}

export { identity, settingsBody };
export const screens = { title, setup, settings: settingsScreen, results };

/* ---------- the wordmark: IM Fell English SC letters as outlines, struck in brass ---------- */
const CROWN_D = "M-92 0L-108-104L-58-54L-34-132L0-62L34-132L58-54L108-104L92 0C40 14-40 14-92 0zM-78-24C-40-13 40-13 78-24L76-13C38-3-38-3-76-13zM-108-104m-13 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0zM-34-134m-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0zM34-134m-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0zM108-104m-13 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0z";
const CROWN = `<svg viewBox="-125 -152 250 164" aria-hidden="true"><path fill-rule="evenodd" d="${CROWN_D}"/></svg>`;
const EMPTY = "M8 -9l0-2 2-3 7-3 7-1 16-1 7-5 4-5 1-7 0-9 2-3-3-15-1-17 3-14 3-8-1-2-2-1 1-25-1-15-1-4 1-11-2-18-4-6-7-5-12 0-14-5-3-4-1-4 1-3 2-1 3-1 11 0 5 0 4 2 14 0 29 4 15-4 7 1 4-2 3 1 1 1 7 0 13-2 3 0 3 2 27 1 13 2 2 2 1 4 3 28 1 12-3 0-4-3-11-16-6-12-11-2-3-4-2-1-10 1-10-1-12-2-14 1-5 3-4 5-2 12 0 29-1 2-1 4 0 14 2 7 3 7 4 5 25 1 7-2 10 0 7-4 6-5 8-21 2-3 3 0 2 3 0 16-2 5-1 3 2 25-1 10 2 7 0 4-2 4-1 1-5 1-2-1-2-3 0-7-4-7-1-6-1-2-5-2-10-3-16-3-16-2-6 0-3 3-2 3-3 10 2 48 1 3 3 5 5 5 5 3 7 3 13 1 3 1 35-1 12-4 6-5 15-16 3-5 5-9 4-1 1 1 1 3-8 27-2 14-2 3-5 3-20 2-7-2-10 1-5-1-23 2-45-2-19 2-16-1-17 4-7-1-5-3-4-4zM383 -1l-15 1-9 0-5-5-3-3 1-3 2-1 14-6 3-2 2-3 0-16 2-4 0-3-3-6-2-10 0-12-4-23-2 0-3 1-3 5-12 29-7 9-2 13-3 5 0 8-2 12-3 8-3 4-2 1-3 1-5-5-4-6-3-5-3-17-4-4-1-8-4-10-5-6-3-10-7-13-5-3-2 2-4 22-2 24-2 7 0 13 8 7 9 2 2 1 1 2 1 5-4 3-7-1-15 1-21 0-6 0-4-2-2-2 0-4 1-3 3-3 16-6 5-10 2-2-3-3 0-2 4-28 2-19 4-23-1-7-5-6-13-1-6-2-1-2 0-3 3-4 4-3 4-1 2 0 4 2 5-2 7 0 19 2 5 3 4 8 7 21 4 8 1 8 4 7 2 10 2 7 9 14 4 9 2-1 1-3-2-6 0-3 10-12 2-12 11-19 11-37 3-2 4-1 35-4 4 2 7 2 1 2 0 3-2 4-9 3-12 0-2 3 2 34 0 33 4 9 4 17 23 11 4 4 1 4-1 3-3 3-6 3-27-1zM455 -5l0-3 2-2 3-1 8-2 2-3 3-9 2-17 0-26 1-16-3-32-3-3-11-10-1-3 0-4 7-3 11-1 23-1 5 1 11 1 24 5 14 6 10 14 2 5 2 15 0 2-4 11-5 7-17 11-7 3-18-1-11-1-4 3 0 25 1 3 1 4-2 10 4 4 11 0 6 1 2 2 0 3-2 6-4 1-55 0-6-2zM501 -72l3 3 7-2 14 0 8-6 2-7 3-4 1-4-3-18-2-5-3-4-5-4-8-4-9 1-6 2-1 0zM666 -2l-9 3-7-1-9 2-6 0-1-1 1-5 2-4 5-3 8-3 5-5 0-13-2-7-1-6 2-8-2-4 1-11-1-4 3-6-3-3 0-17-1-3 0-17-3-1-9-1-6-2-3 0-8 5-12 2-3 3-1 4-2 2-3 1-7 6-4-2 1-15 1-7 2-6 4-3 3-1 11 2 25-3 10 1 13-1 2 2 11 0 5-1 11 1 3 1 3-1 5-3 5-2 23 1 8 9 1 7-1 4 0 15-1 0-3 0-8-5-16-13-6-2-15-1-11 7-1 4 1 1 2 8 4 29 1 20 1 11-1 13 0 8 3 6 15 5 2 2 0 4-1 2-2 3-7 2-4 0-3-2-7 0-10-3zM829 -2l-6 0-12 2-11-3-6 0-1-1 1-6 2-3 6-3 10-2 1-2 1-4-1-7 3-10-3-6 1-7-6-16-7-8-9-16-5-5-1-6-19-16-9-4-1-2-1-3 1-3 2-1 7-1 14 1 3 1 10-1 9 2 10-1 6 1 1 3 0 2-8 11-1 3 10 17 1 9 4 4 2 7 8 5 3 0 2-7 8-12 4-13 1-5 0-4-7-12 1-4 2-2 4-2 5 0 5-1 12 2 13 0 5 3 1 3-2 2-11 6-5 5-4 2-5 6-4 3-3 7-6 7-2 10-7 9-1 15-3 8 1 18 6 10 9 7 0 2 0 4-3 2-8 3-12-3z";
const THRONES = "M71 -9l0-3 2-3 5-4 5-1 16 1 6-1 7-3 6-4 5-5 3-6 2-5 0-10 4-31 0-2-2-9-1-54 0-38 1-10 0-14 1-2 0-23-4-11-2-2-2-1-5-1-11 3-8-1-13-4-23 2-13 4-15 7-11 19-6 7-5 2-8-1-2-1 0-4 4-16 0-14 4-9 6-27 3-7 5-4 6 0 6 3 18 14 5 4 31 5 6 0 15-4 12 1 6 3 1 0 24-5 6 1 9 2 14 0 56-4 7 0 8 2 5-3 6-7 16-9 4-1 2 1 5 6 0 32 2 24-1 11-3 2-4 0-4-2-5-5-9-13-12-9-4-4-7 1-48-4-6 1-14-1-3 3-1 19 1 21 0 39-3 15 3 25-1 7 0 39-2 10 1 18 2 14 4 11 4 5 27 7 10-1 4 1 3 3 2 5 0 5-1 4-6 3-9 1-3-1-6-3-5-1-13 2-20-4-11 3-20 0-12 3-11-2-18 4-10 1-10-2zM336 4l-16-3-12 3-8 0-8-2-2-2-1-6 2-3 4-2 10-4 3-2 3-10 6-13 0-17-2-13 1-2 2-3 1-2-4-10 1-7-1-7 2-7-1-19 1-9-2-11-23-7-6-4-1-5 1-8 2-3 2-1 15-2 15 2 11-3 6 2 7-2 11 4 15 1 5 3 2 7 0 2-2 2-9 7-5 5-7-2-2 3-1 19-1 9 0 13 2 7 2 1 2 1 18-2 7 2 8 0 10-4 11 4 8 0 14-2 4-3 1-4 0-21-2-8 3-8 0-4-14-8-5 0-2-1-9-9-1-3 2-3 6-6 6-2 7 1 54 2 5 1 4 3 0 5-1 4-15 11-6 3-1 2 0 10-1 7-1 2 0 13-2 5-1 10 1 9 0 23 2 10 0 13-3 10 2 4 2 8 19 9 4 4 0 4-1 1-6 0-12 4-11 1-38 0-5-1-4-2-2-2-1-3 0-3 2-3 4-4 9-2 7-8 1-21-1-8 4-14 0-4-6-5-9 0-23 1-2 0-2-1-16 0-20 2-8 4-1 2 1 11-1 20 2 8 0 6 4 7 2 3 14 3 2 1 2 2-1 7-5 5-7 3-3 0-9-3zM522 -9l3-5 5-3 8-3 8 1 4-4 2-5 0-13 4-13 0-2-2-5 0-5-3-21 3-16-1-10 2-12-2-23-4-7-6-6-4-1-10-2-4-2-2-3 2-4 4-2 12 0 13-3 2 0 5 3 23 1 12-1 15 0 10 2 21 5 6 2 5 3 5 6 6 11 1 13-1 7-3 5-13 13-4 1-10 5-7 2-1 3 1 6 2 6 4 5 6 5 11 12 8 15 10 13 17 13 13 2 5 2 4 4 1 2 0 2-3 5-4 4-3 1-16 0-5-2-9-2-14 0-7-3-4-4-3-4-5-12-3-4-2-8-14-20-15-17-6-4-6-1-2 0-1 1 0 5-1 9 0 14-1 6 0 5 3 8-1 8 2 3 10 2 3 2 2 6-1 4-3 2-4 1-31 0-19 3-3 2-3 0-4 0-6-4-3-1zM581 -120l4 18 5 4 5 3 7 1 3-1 21-14 1-2 2-14-1-9-2-6-3-7-3-5-9-9-4-2-17 1-5 5-3 8 0 21zM733 -43l-1-7-4-4-4-13-4-7 1-11 0-15 1-3 1-9 5-6-1-5 6-9 11-10 7-12 12-9 14-9 5-3 12-1 12-4 11-2 46 12 10 5 4 2 6 6 3 1 2 0 1 1 2 7 4 5 1 7 5 5 0 12 6 12 1 6 1 24-4 17-9 13-5 8-15 18-10 8-3 4-8 2-22 10-21-1-17-3-8-2-5-4-12-3-7-4-11-9zM779 -31l0 2 2 3 7 4 10 8 5 3 9 1 8 0 6-2 11 0 8-5 7-7 4-3 6-7 5-7 2-4 1-7 2-19 0-14-2-11-1-10-1-4-2-3-13-31-8-7-16-7-11 0-6-2-12 0-13 6-16 11-1 6-3 4-5 9 0 6-2 7 2 14-2 6 0 4 5 17 2 24 4 6zM957 0l-8-1-7-1 0-1-1-3 2-5 4-3 7-1 10 0 7-8 1-15-1-16 0-4 1-2-1-45 2-7 0-8-6-20-3-5-13-11-11-5-5-4-2-4 0-6 3-2 5 0 5-2 3-1 18 3 10 1 5 3 7 8 16 14 3 0 3 7 9 9 5 8 16 13 7 8 10 14 19 18 8 9 3 1 3 0 5-4 2-2 0-1-3-19 1-18-2-4 0-6-1-3 0-19-2-11-1-3-3-1-9 1-7 0-8-1-5-3-2-3 1-12 2-5 5-2 22 3 7-1 6-2 24 0 4 2 9 0 2 3 1 9-2 4-14 11-6 1-6 12 1 8-1 5-1 14-1 4-1 32 1 6 3 11 1 25 4 12 0 20-4 3-4 0-6-3-5-4-12-13-2-4-13-14-9-11-6-6-8-12-14-10-6-7-7-6-24-25-4-4-3-1-4 2-1 6 2 11 0 17 1 18 1 7 0 13 4 17 0 11 1 1 23 3 1 3 0 5-2 4-9 2-6 0-13-4zM1171 -9l1-4 3-4 13-8 5-4 3-5 2-6-1-15 1-14-2-17 2-17-4-24 1-11-3-9-16-16 1-4 2-4 3-3 5-2 12-4 5-1 16 3 15-1 10 2 12 1 38-3 4-1 5 3 3 4 3 5 2 14 1 13-1 2-3 2-3 1-5-1-9-7-6-1-3-3-7-7-13-1-8-3-7 0-6 2-5 5-3 6-2 9 1 6 0 3-3 15 0 8 3 2 5 1 9 0 9-1 6-5 7-7 2-4 0-7 2-3 7-1 4 0 2 2 3 5 0 7-1 4-3 7-1 5 3 7 1 14 2 8-1 8-6 6-4 0-2-6-6-10-7-8-4-3-7-1-8 2-6-1-3 2-6 7-1 9 5 32 7 10 3 3 5 1 26-2 5-3 7-2 9-5 5-2 11-11 4-3 5-1 6 0 2 2 1 3-1 10-4 9-5 7-2 7-2 4-7 6-13 1-7 0-7-1-6-1-24 2-25 1-10-2-7 3-11-3-12 3-7-1-4-2-4-4zM1356 -28l0-5 2-4 2-2 3 0 4 2 3 3 3 4 1 5 5 4 2 4 3 3 6 0 4 1 3 2 12 0 7-1 4-3 8-10 4-11-1-13-2-3-4-10-6-3-6-5-34-21-5-6-9-14-1-5 0-24 4-17 2-3 8-5 12-12 2-1 12-3 10-2 33 1 9 7 5 7 1 3-1 5 0 10-2 5-2 6-7 0-1-2-3-6-6-6-4-2-5-8-15-4-6 0-10 11-2 5-1 7 0 8 2 5 10 14 5 2 10 3 9 8 12 6 3 6 10 10 4 3 2 3 1 7 0 16-1 3 0 11-1 5-4 4-2 9-4 4-8 9-4 3-10 1-16 7-20 0-8-3-14-3-7-3-5-5-3-5-2-6z";
const WORDMARK = `<svg viewBox="20 120 1560 520" role="img" aria-label="Empty Thrones"><defs>
<linearGradient id="wmG" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="4"><stop offset="0" stop-color="#fff3c4"/><stop offset=".34" stop-color="#ecc56a"/><stop offset=".56" stop-color="#b98230"/><stop offset=".64" stop-color="#8a5a1c"/><stop offset=".72" stop-color="#d6a54a"/><stop offset="1" stop-color="#7a4f18"/></linearGradient>
<linearGradient id="wmH" gradientUnits="userSpaceOnUse" x1="0" y1="-215" x2="0" y2="4"><stop offset="0" stop-color="#f4ead2"/><stop offset=".5" stop-color="#b9ab90"/><stop offset=".62" stop-color="#7d7160"/><stop offset=".72" stop-color="#b5a78b"/><stop offset="1" stop-color="#6f6250"/></linearGradient>
<linearGradient id="wmC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".6" stop-color="#d09b40"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient><filter id="wmB" x="-3%" y="-10%" width="106%" height="125%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="5" result="b"/><feSpecularLighting in="b" surfaceScale="7" specularConstant="1.05" specularExponent="17" lighting-color="#fff2cc" result="s"><feDistantLight azimuth="250" elevation="38"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s"/>
<feDiffuseLighting in="b" surfaceScale="6" diffuseConstant="1.25" lighting-color="#fff" result="d"><feDistantLight azimuth="250" elevation="52"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in" result="m"/><feComposite in="m" in2="s" operator="arithmetic" k2="1" k3=".75"/></filter>
<filter id="wmS" x="-10%" y="-20%" width="120%" height="150%"><feGaussianBlur stdDeviation="16"/></filter>
<path id="wmT" d="${THRONES}"/><path id="wmE" d="${EMPTY}"/>
</defs>
<g filter="url(#wmS)" opacity=".85" fill="#000" transform="translate(0 22)"><use href="#wmT" x="58" y="600"/><use href="#wmE" x="392" y="352"/></g>
<g fill="#2a1807" stroke="#2a1807" stroke-width="16" stroke-linejoin="round"><use href="#wmT" x="58" y="614"/><use href="#wmE" x="392" y="362"/><use href="#wmT" x="58" y="610"/><use href="#wmE" x="392" y="359"/><use href="#wmT" x="58" y="605"/><use href="#wmE" x="392" y="356"/><use href="#wmT" x="58" y="600"/><use href="#wmE" x="392" y="352"/><g transform="translate(1432 404) rotate(9)"><path d="${CROWN_D}"/><path d="${CROWN_D}" transform="translate(0 12)"/></g></g><g filter="url(#wmB)"><g transform="translate(58 600)" fill="url(#wmG)" stroke="url(#wmG)" stroke-width="5"><use href="#wmT"/></g><g transform="translate(392 352)" fill="url(#wmH)" stroke="url(#wmH)" stroke-width="5"><use href="#wmE"/></g>
<g fill="#c9a24b"><g transform="translate(1432 404) rotate(9)"><path fill="url(#wmC)" fill-rule="evenodd" d="${CROWN_D}"/></g></g></g></svg>`;
