// Flora & Fauna – gemeinsamer Datenlader für Katalog und Planeten-Widget.
// Links in die Kataloge liegen im Adapter Menüs/adapter/aporia-planeten.js.
// Daten: ../daten/flora-fauna.json (Erde, Wikipedia) und ../daten/aporia-arten.json (APORIA-Artvorschläge der Welten,
// erzeugt von scripts/flora/flora-importieren.mjs aus Info_material/Flora & Fauna/Planeten).
// Einträge verweisen mit "planeten" auf Planetendossiers (Ordnername).
const QUELLEN = ["../daten/flora-fauna.json", "../daten/aporia-arten.json"].map((d) => new URL(d, import.meta.url));
const PROJEKT = new URL("../../../", import.meta.url);
let laden;

const zuUrl = (pfad) => new URL(pfad.split("/").map(encodeURIComponent).join("/"), PROJEKT).href;

/** Alle Arten (mit aufgelöster Bild-URL). Fehlt eine Datendatei, werden die übrigen trotzdem geladen. */
export function ladeArten() {
    laden ??= Promise.all(QUELLEN.map((url, i) => fetch(url)
        .then((antwort) => { if (!antwort.ok) throw new Error("HTTP " + antwort.status + " · " + url.pathname); return antwort.json(); })
        .then((daten) => daten.eintraege ?? [])
        .catch((fehler) => { if (i === 0) throw fehler; console.warn("Flora & Fauna:", fehler); return []; })))
        .then((listen) => listen.flat().map((art) => ({
            ...art,
            aporia: Boolean(art.quelle?.aporia),
            bildUrl: art.bild?.datei ? zuUrl(art.bild.datei) : null,
            dossierUrl: art.quelle?.datei ? zuUrl(art.quelle.datei) : null,
        })));
    return laden;
}

export const KATEGORIEN = Object.freeze([
    ["Pflanzen", "❧", "Pflanzen"],
    ["Tiere", "♧", "Tiere"],
    ["Pilze", "♙", "Pilze"],
]);
