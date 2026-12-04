// Biomechnoiden – Medienseite · erzeugt von scripts/spezies/eigene/biomechnoiden-medien.mjs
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
