/* APORIA – Planeten-Zuordnung für Kataloge (Flora & Fauna, Rohstoffe)
   Einträge verweisen mit dem Ordnernamen des Planetendossiers auf ihren Planeten,
   z. B. "erde-im-sternenmeer" → inhalte/himmelskoerper/planeten/details/erde-im-sternenmeer/.
   Name und Dossier-Link kommen aus dem vorhandenen Himmelskörper-Adapter (Bildarchiv + Sternenkarte). */
import { getAporiaRoute } from "./aporia-routes.js";
import { loadCelestialCatalog } from "./aporia-celestial.js";

// Kurznamen, wo der Archivtitel ein Bildtitel ist
const kurznamen = Object.freeze({
    "erde-im-sternenmeer": "Erde",
});
// Katalog-Slugs, deren Dossier in einem anderen Ordner liegt
const dossierOrdner = Object.freeze({
    "erde-im-sternenmeer": "erde",
});
// Monde mit Flora & Fauna: Dossier unter himmelskoerper/monde/ statt planeten/
const monde = new Set(["oris", "rhaum", "titan"]);

export function getPlanetDossierUrl(planet) {
    const art = monde.has(planet) ? "monde" : "planeten";
    return new URL("details/" + encodeURIComponent(dossierOrdner[planet] ?? planet) + "/hauptseite/index.html", getAporiaRoute(art)).href;
}

/** Link in den Artenkatalog (Flora & Fauna), optional gefiltert: { planet, kategorie, art, gruppe, lebensraum }. */
export function getArtenKatalogUrl(filter = {}) {
    const url = new URL(getAporiaRoute("flora-fauna-katalog"));
    for (const [schluessel, wert] of Object.entries(filter)) if (wert) url.searchParams.set(schluessel, wert);
    return url.href;
}

/** Link in den Rohstoffkatalog, optional auf einen Planeten gefiltert. */
export function getRohstoffKatalogUrl(planet) {
    const url = new URL(getAporiaRoute("rohstoffe"));
    if (planet) url.searchParams.set("planet", planet);
    return url.href;
}

let verzeichnis;
async function ladeVerzeichnis() {
    const karten = (await Promise.all(["planeten", "monde"].map((art) => loadCelestialCatalog(art).catch(() => [])))).flat();
    const map = new Map();
    for (const karte of karten) {
        const ordner = decodeURIComponent(new URL(karte.href).pathname).match(/\/details\/([^/]+)\/hauptseite\//)?.[1];
        if (ordner && !map.has(ordner)) map.set(ordner, karte.title);
    }
    return map;
}

// Rückfall, wenn eine Welt (noch) nicht im Bildarchiv steht: „ixar-iii“ → „Ixar III“
const lesbar = (slug) => String(slug).split("-").map((t) => /^[ivx]+$/i.test(t) ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1)).join(" ");

/** Liefert { slug, name, href } für einen Planeten-Ordnernamen. */
export async function getPlanetInfo(planet) {
    verzeichnis ??= ladeVerzeichnis();
    const namen = await verzeichnis;
    return { slug: planet, name: kurznamen[planet] ?? namen.get(planet) ?? lesbar(planet), href: getPlanetDossierUrl(planet) };
}

/** Liefert die Infos zu mehreren Planeten in derselben Reihenfolge. */
export function getPlanetInfos(planeten) {
    return Promise.all([...new Set(planeten)].map(getPlanetInfo));
}
