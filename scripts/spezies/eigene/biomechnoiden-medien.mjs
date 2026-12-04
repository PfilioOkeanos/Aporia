// Biomechnoiden · Medienseite (Bildgalerie) für die handgebauten Biomechnoiden-Seiten
// Aufruf: node scripts/spezies/eigene/biomechnoiden-medien.mjs
// Baut Unterseiten/Medien/medien.{html,css,js} aus allen Bildern unter assets/…/Biomechnoiden (ohne UI-Assetpaket)
// und ergänzt auf allen Biomechnoiden-Seiten den Reiter „Medien“. Wiederholbar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url)).replace(/\\/g, "/");
const S = "inhalte/spezies/Technologische Lebensformen/Biomechnoiden";
const A = "assets/bilder/Alle Spezies+Übersicht/Technologische Lebensformen/Biomechnoiden";
const ICON = A + "/Designs_website_ui/UI_Assetpaket/ui/icons/icon_medizin.png";
const SEITE = S + "/Unterseiten/Medien/medien.html";
const ROUTE = "spezies-technological-2-medien";

const enc = (p) => p.split("/").map((t) => (t === ".." ? t : encodeURIComponent(t))).join("/");
const rel = (von, ziel) => enc(path.posix.relative(path.posix.dirname(von), ziel));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const walk = (d) => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + "/" + e.name) : [d + "/" + e.name]));

// ---------- Bilder nach Kategorie ----------
const KATEGORIEN = [
    ["gesamtdarstellung", "Gesamtdarstellung", "Körperformen, Charakterentwürfe und Varianten der Biomechnoiden."],
    ["Heimatplanet", "Heimatwelt TRAPPIST-1e", "Städte, Industrieanlagen und Landschaften auf TRAPPIST-1e."],
];
const bilder = walk(A).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && !f.includes("/Designs_website_ui/")).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
const titel = (f) => path.posix.basename(f).replace(/\.\w+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
const gruppen = KATEGORIEN.map(([ordner, name, text]) => ({ name, text, liste: bilder.filter((f) => f.slice(A.length + 1).split("/")[0] === ordner) })).filter((g) => g.liste.length);
const rest = bilder.filter((f) => !gruppen.some((g) => g.liste.includes(f)));
if (rest.length) gruppen.push({ name: "Weitere Bilder", text: "", liste: rest });
const anzahl = gruppen.reduce((n, g) => n + g.liste.length, 0);

// ---------- Seite aus der Technologien-Unterseite ableiten (Kopf, Reiter, Rahmen) ----------
const vorlage = fs.readFileSync(ROOT + S + "/Unterseiten/Technologien/technologien.html", "utf8");
const kopfbild = gruppen[0].liste.find((f) => /darkworld/i.test(f)) ?? gruppen[0].liste[0];
let html = vorlage
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="Bilder der Spezies Biomechnoiden im APORIA-Weltenarchiv: Gesamtdarstellungen und Heimatwelt TRAPPIST-1e.">`)
    .replace(/<title>[^<]*<\/title>/, "<title>Medien · Biomechnoiden · APORIA</title>")
    .replace(`href="technologien.css"><script type="module" src="technologien.js">`, `href="medien.css"><script type="module" src="medien.js">`)
    .replace(/data-page="[^"]*"/, `data-page="${ROUTE}"`)
    .replace(/data-dossier-titelbild="[^"]*"/, `data-dossier-titelbild="${rel(SEITE, kopfbild)}"`)
    .replace(/(<img class="dossier-kopfbild"\s+src=")[^"]*"/, `$1${rel(SEITE, kopfbild)}"`)
    .replace("<h1>Technologien</h1>", "<h1>Medien</h1>")
    .replace(/ aria-current="page"/g, "")
    .replace(/<\/nav>[\s\S]*<\/main>/, () => `</nav>
<section class="bm-medien" aria-labelledby="bm-medien-titel">
<h2 id="bm-medien-titel">Bildgalerie <small>${anzahl} Bilder</small></h2>
<div class="bm-medien-filter" role="group" aria-label="Bilder filtern"><button type="button" data-filter="" aria-pressed="true">Alle (${anzahl})</button>${gruppen.map((g, i) => `<button type="button" data-filter="g${i}" aria-pressed="false">${esc(g.name)} (${g.liste.length})</button>`).join("")}</div>
${gruppen.map((g, i) => `<section class="bm-medien-gruppe" data-gruppe="g${i}" aria-label="${esc(g.name)}">
<h3>${esc(g.name)}</h3>${g.text ? `<p>${esc(g.text)}</p>` : ""}
<div class="bm-medien-raster">
${g.liste.map((f) => `<button type="button" class="bm-medien-kachel" data-voll="${rel(SEITE, f)}" aria-label="${esc(titel(f))} im Vollbild öffnen"><img src="${rel(SEITE, f)}" alt="${esc(titel(f))}" loading="lazy" decoding="async"></button>`).join("\n")}
</div>
</section>`).join("\n")}
</section>
<dialog class="bm-medien-zoom" aria-label="Bild im Vollbild"><figure><img alt=""><figcaption></figcaption></figure><div class="bm-medien-zoom-knoepfe"><button type="button" data-schritt="-1" aria-label="Vorheriges Bild">←</button><button type="button" data-schliessen aria-label="Schließen">✕</button><button type="button" data-schritt="1" aria-label="Nächstes Bild">→</button></div></dialog>
</main>`);
// Reiter der Medienseite selbst
html = reiterErgaenzen(html, SEITE).replace(`data-route="${ROUTE}">`, `data-route="${ROUTE}" aria-current="page">`);
fs.mkdirSync(path.dirname(ROOT + SEITE), { recursive: true });
fs.writeFileSync(ROOT + SEITE, html);

fs.writeFileSync(ROOT + S + "/Unterseiten/Medien/medien.css", `/* Biomechnoiden – Medienseite · erzeugt von scripts/spezies/eigene/biomechnoiden-medien.mjs */
@import url("../../../../_gemeinsam/dossier-aufbau.css");
.bm-medien { display: grid; gap: 1.2rem; margin-top: 1rem; }
.bm-medien h2 { font-family: var(--bm-serif); letter-spacing: .06em; color: var(--bm-bone); margin: 0; }
.bm-medien h2 small { font-family: inherit; font-size: .6em; color: var(--bm-muted); letter-spacing: .1em; margin-left: .5rem; }
.bm-medien-filter { display: flex; flex-wrap: wrap; gap: .5rem; }
.bm-medien-filter button { font: inherit; font-size: .85rem; padding: .4rem .85rem; border-radius: 999px; border: 1px solid var(--bm-line-hi); background: color-mix(in srgb, var(--bm-bg) 80%, var(--bm-rot) 6%); color: var(--bm-text); cursor: pointer; }
.bm-medien-filter button[aria-pressed="true"] { background: color-mix(in srgb, var(--bm-rot) 30%, var(--bm-bg)); border-color: var(--bm-rot); box-shadow: 0 0 18px -6px var(--bm-rot-glut); }
.bm-medien-gruppe { display: grid; gap: .6rem; padding: 1rem; border: 1px solid var(--bm-line); border-radius: 14px; background: linear-gradient(160deg, color-mix(in srgb, var(--bm-rot) 6%, transparent), transparent 40%), color-mix(in srgb, var(--bm-bg) 92%, #000); }
.bm-medien-gruppe[hidden] { display: none; }
.bm-medien-gruppe h3 { margin: 0; font-family: var(--bm-serif); color: var(--bm-rot-hell); letter-spacing: .08em; font-size: 1rem; text-transform: uppercase; }
.bm-medien-gruppe p { margin: 0; color: var(--bm-muted); }
.bm-medien-raster { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr)); gap: .6rem; }
.bm-medien-kachel { padding: 0; border: 1px solid var(--bm-line); border-radius: 10px; overflow: hidden; background: #000; cursor: zoom-in; aspect-ratio: 4 / 3; transition: border-color .2s, box-shadow .2s; }
.bm-medien-kachel img { width: 100%; height: 100%; object-fit: cover; display: block; }
.bm-medien-kachel:hover, .bm-medien-kachel:focus-visible { border-color: var(--bm-rot); box-shadow: 0 0 22px -8px var(--bm-rot-glut); outline: none; }
.bm-medien-zoom { width: min(96vw, 1400px); max-height: 94vh; padding: .8rem; border: 1px solid var(--bm-line-hi); border-radius: 14px; background: var(--bm-bg); color: var(--bm-text); }
.bm-medien-zoom::backdrop { background: rgb(0 0 0 / 82%); }
.bm-medien-zoom figure { margin: 0; display: grid; gap: .5rem; }
.bm-medien-zoom img { max-width: 100%; max-height: 80vh; margin: auto; object-fit: contain; }
.bm-medien-zoom figcaption { text-align: center; color: var(--bm-muted); font-size: .9rem; }
.bm-medien-zoom-knoepfe { display: flex; justify-content: center; gap: .6rem; margin-top: .5rem; }
.bm-medien-zoom-knoepfe button { font: inherit; min-width: 2.6rem; padding: .35rem .7rem; border-radius: 8px; border: 1px solid var(--bm-line-hi); background: transparent; color: var(--bm-text); cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .bm-medien-kachel { transition: none; } }
`);

fs.writeFileSync(ROOT + S + "/Unterseiten/Medien/medien.js", `// Biomechnoiden – Medienseite · erzeugt von scripts/spezies/eigene/biomechnoiden-medien.mjs
import "../../../../../../Men%C3%BCs/TopBar/Top_bar.js";
import "../../../../../../Men%C3%BCs/Side_bar/side_bar.js";
const filter = [...document.querySelectorAll(".bm-medien-filter [data-filter]")];
const gruppen = [...document.querySelectorAll(".bm-medien-gruppe")];
for (const knopf of filter) knopf.addEventListener("click", () => {
    for (const k of filter) k.setAttribute("aria-pressed", String(k === knopf));
    for (const g of gruppen) g.hidden = Boolean(knopf.dataset.filter) && g.dataset.gruppe !== knopf.dataset.filter;
});
const zoom = document.querySelector(".bm-medien-zoom");
const bild = zoom.querySelector("img"), text = zoom.querySelector("figcaption");
let liste = [], nr = 0;
const zeige = (i) => { nr = (i + liste.length) % liste.length; const k = liste[nr]; bild.src = k.dataset.voll; bild.alt = k.querySelector("img").alt; text.textContent = k.querySelector("img").alt + " · " + (nr + 1) + " / " + liste.length; };
for (const kachel of document.querySelectorAll(".bm-medien-kachel")) kachel.addEventListener("click", () => {
    liste = [...document.querySelectorAll(".bm-medien-gruppe:not([hidden]) .bm-medien-kachel")];
    zeige(liste.indexOf(kachel)); zoom.showModal();
});
zoom.addEventListener("click", (e) => { if (e.target === zoom) zoom.close(); });
zoom.querySelector("[data-schliessen]").addEventListener("click", () => zoom.close());
for (const k of zoom.querySelectorAll("[data-schritt]")) k.addEventListener("click", () => zeige(nr + Number(k.dataset.schritt)));
zoom.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") zeige(nr + 1); if (e.key === "ArrowLeft") zeige(nr - 1); });
`);

// ---------- Reiter „Medien“ auf allen Biomechnoiden-Seiten ----------
function reiterErgaenzen(h, datei) {
    if (h.includes(`data-route="${ROUTE}"`)) return h;
    return h.replace(/(<nav class="bm-reiter"[\s\S]*?)(\s*<\/nav>)/, (m, a, b) => `${a}\n                <a href="${rel(datei, SEITE)}" data-route="${ROUTE}"><img src="${rel(datei, ICON)}" alt="" aria-hidden="true">Medien</a>${b}`);
}
let reiter = 0;
for (const f of walk(S).filter((x) => x.endsWith(".html") && x !== SEITE)) {
    const alt = fs.readFileSync(ROOT + f, "utf8");
    const neu = reiterErgaenzen(alt, f);
    if (neu !== alt) { fs.writeFileSync(ROOT + f, neu); reiter++; }
}

// ---------- Route ----------
const R = ROOT + "Menüs/adapter/aporia-routes.js";
let routen = fs.readFileSync(R, "utf8");
if (!routen.includes(`"${ROUTE}"`)) {
    const anker = routen.match(/\n(\s*)"spezies-technological-2-gameplay": [^\n]*\n/);
    routen = routen.replace(anker[0], `${anker[0]}${anker[1]}"${ROUTE}": new URL("../../${enc(SEITE)}", import.meta.url).href,\n`);
    fs.writeFileSync(R, routen);
}
console.log(`Biomechnoiden-Medien: ${anzahl} Bilder in ${gruppen.length} Gruppen · Reiter auf ${reiter} Seiten ergänzt`);
