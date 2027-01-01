// The shell: loads the parts, switches screens, starts games. Contract: docs/ARCHITECTURE.md
import ET from "./engine.js";
import { store, settings } from "./store.js";
import { LocalSession } from "./session.js";
import { createBackup } from "./backup.js";
import { follow } from "./tale.js";

// while a part is missing or broken, the rest of the game still runs
const nothing = new Proxy(function () {}, { get: (t, k) => k === "then" ? undefined : k === Symbol.toPrimitive ? () => "" : nothing, apply: () => undefined });
async function part(path) { try { return await import(path); } catch (e) { console.error("part failed:", path, e); return {}; } }
const $ = s => document.querySelector(s);

export const app = {
  ET, store, settings, session: null, screen: null, current: null, busy: false, byKey: false,
  scene: nothing, fx: nothing, audio: nothing, parts: {},
  // switch screen: each screen is (root, app, params) => optional cleanup function
  async go(name, params = {}) {
    const mount = SCREENS[name]; if (!mount) return console.error("no screen", name);
    if (typeof app.current === "function") try { app.current(); } catch (e) { console.error(e); }
    app.current = null; app.closeModal();
    const root = document.createElement("section"); root.className = "screen " + name; root.dataset.screen = name;
    $("#stage").replaceChildren(root); app.screen = name;
    try { app.current = await mount(root, app, params); } catch (e) { console.error("screen", name, e); app.toast("Something went wrong opening that."); }
  },
  // run a session on the battle screen. onEnd({session, winner, won}) decides what follows; default is the title
  play(session, { onEnd, onOver } = {}) {
    app.session?.leave(); app.session = session;
    follow(session); app.parts.records?.watch?.(session, app);
    session.on(e => { if (e.type === "choose" || e.type === "draw") app.save(); if (e.type === "over") { if (["quick", "campaign", "hotseat"].includes(session.mode)) store.set("save", null); app.parts.records?.record?.(session, app); onOver?.({ session, winner: e.winner }); } });
    return app.go("battle", { session, onEnd: onEnd || (() => app.quit()) });
  },
  // cfg as in LocalSession; fills in the player
  startLocal(cfg, opts) { const s = settings.all(); return app.play(new LocalSession({ player: { name: s.name, crest: s.crest }, ...cfg }), opts); },
  save() { const d = app.session?.serialize?.(); if (d) store.set("save", { mode: app.session.mode, ...d }); },
  hasSave() { const s = store.get("save"); return !!(s && s.g && s.g.v === ET.VERSION); },
  async resume() {
    const s = store.get("save"); if (!app.hasSave()) return;
    if (s.mode === "campaign") return app.parts.campaign.resume(app, s);
    if (s.mode === "hotseat") return app.parts.hotseat.resume(app, s);
    return app.play(new LocalSession(s.cfg, s.g));
  },
  quit() { app.session?.leave(); app.session = null; return app.go("title"); },
  toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; $("#toasts").append(t); setTimeout(() => t.remove(), 3300); },
  // modal(el | html, { dismiss }) -> promise of the data-close value of the button pressed (null if dismissed)
  modal(content, { dismiss = true, cls = "panel" } = {}) {
    app.closeModal();
    return new Promise(res => {
      const m = document.createElement("div"); m.id = "modal"; const box = document.createElement("div"); box.className = "box " + cls; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.tabIndex = -1;   // a click on its words keeps the keyboard in it
      typeof content === "string" ? (box.innerHTML = content) : box.append(content);
      const h = box.querySelector("h1,h2,h3"); if (h) box.setAttribute("aria-label", h.textContent.trim());
      const back = document.activeElement, stage = $("#stage"); m.append(box); document.body.append(m); stage.inert = true;   // the keyboard stays in the box
      const done = v => { if (app._close !== done) return; app._close = null; m.remove(); stage.inert = false; back?.focus?.({ preventScroll: true }); res(v); };
      app._close = done;
      let outside = false; m.addEventListener("pointerdown", e => { outside = e.target === m; });   // a drag that only ends outside (a slider, marking a name) doesn't close it
      m.addEventListener("click", e => { const b = e.target.closest("[data-close]"); if (b) done(b.dataset.close); else if (e.target === m && outside && dismiss) done(null); });
      m.addEventListener("keydown", e => { if (e.key === "Escape" && dismiss) { e.stopPropagation(); done(null); }
        if (e.key !== "Tab") return;
        const all = [...box.querySelectorAll("a[href],button,input,select,textarea,[tabindex='0']")].filter(x => !x.disabled && x.getClientRects().length), first = all[0], last = all.at(-1); if (!first) return e.preventDefault();
        if (e.shiftKey ? document.activeElement === first || document.activeElement === box || !box.contains(document.activeElement) : document.activeElement === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      });
      (box.querySelector("[autofocus],button,input") || box).focus?.({ preventScroll: true });
    });
  },
  closeModal() { app._close?.(null); },
  haptic(ms = 12) { if (settings.get("haptics")) try { navigator.vibrate?.(ms); } catch (e) {} },
  reduced: () => settings.get("reduceMotion") || matchMedia("(prefers-reduced-motion:reduce)").matches,
};
const SCREENS = {};
// byKey: the player moves with the keyboard. Only then is a card or deck focused for them: its bright ring would look like a choice
for (const [type, on] of [["keydown", true], ["pointerdown", false]]) addEventListener(type, e => { if (!on || ["Tab", "Enter", " "].includes(e.key)) app.byKey = on; }, true);

async function boot(data) {
  store.restore(data?.store);
  const backup = createBackup(store, { busy: () => !!app.session });
  const names = ["scene", "fx", "audio", "ai", "cards", "portraits", "battle", "menus", "campaign", "tutorial", "online", "hotseat", "codex", "records"];
  const mods = await Promise.all(names.map(n => part(`./${n}.js`)));
  names.forEach((n, i) => { app.parts[n] = mods[i]; Object.assign(SCREENS, mods[i].screens || {}); });
  app.scene = app.parts.scene.createScene?.($("#scene"), app) || nothing;
  app.fx = app.parts.fx.createFx?.($("#fx"), app) || nothing;
  app.audio = app.parts.audio.createAudio?.(app) || nothing;
  app.parts.ai.install?.(ET);
  const still = () => document.documentElement.classList.toggle("still", app.reduced()); still(); settings.on(still);
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") window.app = app;   // for tests
  // progress kept elsewhere is worth a short wait; if it comes later, it shows on the title then
  const early = await Promise.race([backup.ready.then(() => true), new Promise(r => setTimeout(r, store.at() ? 600 : 1200, false))]);
  await app.go("title");
  if (!early) backup.ready.then(took => { if (took && (app.screen === "campaign" || ["title", "records"].includes(app.screen) && !app._close)) app.go(app.screen); });   // the map holds the old progress, and would save it over the newer
  await Promise.race([app.audio.arrived?.(), new Promise(r => setTimeout(r, 6000))]);   // the music first
  app.parts.cards.preload?.();
}
// a new published version reloads open pages: keep what was saved
try { window.claude?.hot?.snapshot?.(() => ({ store: store.dump() })); } catch (e) {}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
