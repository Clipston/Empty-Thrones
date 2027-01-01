// The new versions' parts, handed to the shell (js/main.js, app.setVersion). What isn't here comes from the classic game.
const load = async p => { try { return await import(p); } catch (e) { console.error("v2 part failed:", p, e); return {}; } };
const sheet = n => new Promise(res => {
  if (document.querySelector(`link[data-v2="${n}"]`)) return res();
  const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.v2 = n; l.href = new URL(`../css/${n}.css`, import.meta.url).href; l.onload = l.onerror = res; setTimeout(res, 2500); document.head.append(l);
});
let audio = null;
export async function version(id, app) {
  const [table, cards, portraits, campaign, tutorial, codex, sound] = await Promise.all([load(`./tables/${id}.js`), load("./cards.js"), load("./portraits.js"), load("./campaign.js"), load("./tutorial.js"), load("./codex.js"), load("./audio.js"), ...["menus", "campaign", "table", "board", id].map(sheet)]);
  if (!table.battle) return null;
  audio ||= sound.createAudio?.(app) || null;
  const parts = { cards }; for (const [k, m] of Object.entries({ portraits, campaign, tutorial, codex })) if (Object.keys(m).length) parts[k] = m;
  return { parts, audio, screens: { ...campaign.screens, ...tutorial.screens, ...codex.screens, battle: table.battle } };
}
