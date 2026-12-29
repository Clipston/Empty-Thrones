// What this player keeps on this device. localStorage may be missing or throw, so everything also lives in memory.
const KEY = "empty-thrones/";
const mem = {};
const read = k => { if (k in mem) return mem[k]; try { const s = localStorage.getItem(KEY + k); if (s != null) return (mem[k] = JSON.parse(s)); } catch (e) {} return undefined; };
const put = (k, v) => { mem[k] = structuredClone(v ?? null); try { v == null ? localStorage.removeItem(KEY + k) : localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} };
const watchers = new Set();
export const store = {
  get(k, dflt) { const v = read(k); return v === undefined || v === null ? dflt : structuredClone(v); },
  set(k, v) { if (k === "at") return; put(k, v); put("at", Date.now()); for (const f of watchers) f(k); },
  // for js/backup.js: when anything last changed here, everything kept here, and taking over a newer copy
  at: () => read("at") || 0,
  all() { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(KEY)) read(k.slice(KEY.length)); } } catch (e) {} return structuredClone(mem); },
  adopt(d, at) { for (const k in d) if (k !== "at") put(k, d[k]); put("at", at); for (const k in settings.all()) for (const f of subs) f(k, settings.get(k)); },
  watch(f) { watchers.add(f); return () => watchers.delete(f); },
  // a republish reloads open pages: carry memory across even where localStorage is blocked
  dump: () => structuredClone(mem),
  restore(d) { if (d) for (const k in d) if (read(k) === undefined) mem[k] = d[k]; },
};
const DEFAULTS = { name: "Your lord", crest: "stag", music: 0.5, sfx: 0.8, speed: 1, reduceMotion: false, haptics: true, confirmPlay: false };
export const settings = {
  all: () => ({ ...DEFAULTS, ...store.get("settings", {}) }),
  get: k => settings.all()[k],
  set(k, v) { store.set("settings", { ...settings.all(), [k]: v }); for (const f of subs) f(k, v); },
  on(f) { subs.add(f); return () => subs.delete(f); },
};
const subs = new Set();
