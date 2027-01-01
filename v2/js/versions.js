// Choosing a version of the game: a picture of each table, and its name.
export const VERSIONS = [["classic", "Classic"], ["court", "Court"], ["round", "Round table"], ["folio", "Folio"]];
const pic = id => new URL(`../img/version-${id}.webp`, import.meta.url).href;
export async function choose(app) {
  const v = await app.modal(`<h2>Versions</h2><div class="vr-list">${VERSIONS.map(([id, name]) => `<button type="button" data-close="${id}" aria-pressed="${app.version === id}" ${app.version === id ? "autofocus" : ""}><img src="${pic(id)}" alt="">${name}</button>`).join("")}</div>`, { cls: "panel vr-box" });
  if (!v || v === app.version) return;
  await app.setVersion(v); app.audio.play("page"); app.go("title");
}
