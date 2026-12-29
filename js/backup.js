// A private copy of the player's progress in the page's shared storage, under data/users/<id>, which only they can read.
// It brings progress back where the browser blocks or clears localStorage, and carries it between devices: the newest copy wins.
// Everything here may be missing (signed out, view-only, another host): then the game simply keeps to localStorage.
const LOCAL = ["online-id", "online-table"];   // these belong to one device
const LIMIT = 200000, WAIT = 2500, AGAIN = 15000;

// -> { ready: resolves once the copy has been read (true if it was taken over) or can't be }
export function createBackup(store, { use = n => globalThis.window?.claude?.use?.(n), busy = () => false, wait = WAIT, again = AGAIN } = {}) {
  const before = store.at();
  let ref = null, timer = null, writing = false, dirty = false, off = false;
  const later = ms => { clearTimeout(timer); timer = setTimeout(flush, ms); };
  async function flush() {
    clearTimeout(timer); timer = null;
    if (!ref || off || !dirty || writing) return;
    writing = true; dirty = false; let pause = wait;
    const all = store.all(), at = store.at(); for (const k of [...LOCAL, "at"]) delete all[k];
    all.save ??= null;   // no game going: say so, or a finished one lives on elsewhere
    let json = JSON.stringify(all); if (json.length > LIMIT) { delete all.save; json = JSON.stringify(all); }
    try { if (json.length <= LIMIT) await ref.set({ v: 1, at, json }); }
    catch (e) { if (["unavailable", "resource_exhausted"].includes(e?.code)) { dirty = true; pause = again; } else off = true; }   // no right to write: stop asking
    writing = false; if (dirty && !off) later(pause);
  }
  store.watch(() => { dirty = true; if (ref && !off && !writing) later(wait); });
  const ready = (async () => {
    const db = await use("db"), user = db && await use("user"), id = await user?.id?.(); if (!id) return false;
    const doc = db.doc("data/users/" + id + "/progress"), s = await doc.get(), d = s.exists ? s.data() : null;
    if (!d && s.metadata?.fromCache) return false;   // nothing certain: never write over what might be there
    let took = false;
    if (d && d.at > before) {
      const all = JSON.parse(d.json); if (busy()) delete all.save;   // a game is being played: its own save stands
      const playing = dirty; store.adopt(all, playing ? Date.now() : d.at); took = true;
    } else if (before) dirty = true;
    ref = doc; if (dirty) later(wait); return took;
  })().catch(e => { console.warn("Empty Thrones: no backup of progress", e); return false; });
  try { document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); }); addEventListener("pagehide", flush); } catch (e) {}
  return { ready, flush };
}
