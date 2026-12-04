// Humanoide · Übersicht – Verhalten (Seite erzeugt von scripts/spezies/eigene/humanoide-hauptseite.mjs)
import "../../../../../Men%C3%BCs/TopBar/Top_bar.js";
import { applyAporiaRoutes } from "../../../../../Men%C3%BCs/adapter/aporia-routes.js";
import { getAporiaMediaCollection } from "../../../../../Men%C3%BCs/adapter/aporia-media.js";
import { loadVisibleLoop } from "../../../../../Men%C3%BCs/adapter/aporia-media-visibility.js";
import { bewegungReduziert } from "../../../../../Men%C3%BCs/adapter/aporia-bewegung.js";

applyAporiaRoutes(document);

// Lichtkegel auf der Bühne folgt Zeiger bzw. Finger
const buehne = document.querySelector(".hu-buehne");
if (buehne) {
    buehne.addEventListener("pointermove", (e) => {
        if (bewegungReduziert.matches) return;
        const r = buehne.getBoundingClientRect();
        buehne.style.setProperty("--x", `${e.clientX - r.left}px`);
        buehne.style.setProperty("--y", `${e.clientY - r.top}px`);
        buehne.classList.add("hu-aktiv");
    });
    buehne.addEventListener("pointerleave", () => buehne.classList.remove("hu-aktiv"));
}

// Introvideo als Bühnenhintergrund, sobald es in der Mediensammlung liegt
const video = document.querySelector(".hu-film");
const knopf = document.querySelector(".hu-film-knopf");
if (video && knopf) {
    const beschriften = () => { knopf.textContent = video.paused ? "Video abspielen" : "Video pausieren"; };
    video.addEventListener("play", beschriften);
    video.addEventListener("pause", beschriften);
    video.addEventListener("loadeddata", () => { video.hidden = false; buehne?.classList.add("hu-mit-film"); beschriften(); });
    video.addEventListener("error", () => { video.hidden = knopf.hidden = true; buehne?.classList.remove("hu-mit-film"); });
    try {
        const [intro] = await getAporiaMediaCollection("humanoide.intro");
        if (intro) {
            knopf.hidden = false;
            beschriften();
            loadVisibleLoop(video, buehne, intro.url, knopf);
        }
    } catch { /* ohne Video bleibt der Bilderreigen */ }
}

// Großansicht mit Blättern durch alle Bilder der Seite
const dialog = document.querySelector(".hu-gross");
const werke = [...document.querySelectorAll(".hu-werk[data-gross]")].filter((b) => !b.hasAttribute("aria-hidden"));
let aktuell = -1;
function zeigen(i) {
    aktuell = (i + werke.length) % werke.length;
    const b = werke[aktuell];
    const img = dialog.querySelector("img");
    img.src = b.querySelector("img").src;          // sofort die Vorschau, dann das Original
    const gross = new Image();
    gross.onload = () => { if (werke[aktuell] === b) img.src = gross.src; };
    gross.src = b.dataset.gross;
    img.alt = b.dataset.titel;
    dialog.querySelector("figcaption strong").textContent = b.dataset.titel;
    dialog.querySelector(".hu-inv").textContent = b.dataset.inv ?? "";
    dialog.querySelector("figcaption a").href = b.dataset.gross;
}
if (dialog && werke.length) {
    const kopien = [...document.querySelectorAll(".hu-werk[aria-hidden]")];
    werke.forEach((b, i) => b.addEventListener("click", () => { zeigen(i); dialog.showModal(); }));
    // Kopien im Endlosband öffnen dasselbe Bild wie ihr Original
    kopien.forEach((b) => b.addEventListener("click", () => {
        const i = werke.findIndex((w) => w.dataset.gross === b.dataset.gross);
        zeigen(Math.max(i, 0)); dialog.showModal();
    }));
    dialog.querySelectorAll(".hu-blaettern").forEach((b) => b.addEventListener("click", () => zeigen(aktuell + Number(b.dataset.schritt))));
    dialog.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") zeigen(aktuell + 1); if (e.key === "ArrowLeft") zeigen(aktuell - 1); });
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
}
