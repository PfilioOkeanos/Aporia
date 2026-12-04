// Spezies-Baukasten · eigenes Bauskript: Humanoide – Übersichtsseite „Die Menschen von der Erde“
// Aufbau nach dem Vorbild der Astralizes-Hauptseite: bildschirmhohe Bühne mit überblendenden Werken,
// klebender Kapitelplan mit Bildern, Kapitelkacheln, durchgehender Lesefluss ohne Kästen/Rahmen,
// Bildband mit Großansicht und Durchgang zum ersten Kapitel.
// Texte aus Info_material/…/Humanoide (01_Speziesdaten), Bilder aus assets/…/Humanoide:
//   vorschau/<Ordner>/*.jpg – verkleinerte JPEGs (max. 1.400 px), werden hier bei Bedarf erzeugt (sharp)
//   Originale (PNG/WebP/JPG) bleiben unverändert und öffnen in der Großansicht.
// Neue Porträts: in Unterseiten/Medien/ legen und Skript erneut ausführen.
// Die Unterseiten nutzen weiter Hauptseite/Spezies.css – die Übersicht hat ihr eigenes humanoide-hauptseite.css.
// Aufruf: node scripts/spezies/eigene/humanoide-hauptseite.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { ROOT, esc, rel, write } from "../bibliothek.mjs";

const S = "inhalte/spezies/Biologische Spezies/Humanoide";
const A = "assets/bilder/Alle Spezies+Übersicht/Biologische Spezies/Humanoide";
const SEITE = `${S}/Hauptseite/Spezies.html`;
const R0 = "spezies-biological-1";
const u = (ziel) => rel(SEITE, ziel);

// ---------- Vorschaubilder ----------
let sharp = null;
try { sharp = createRequire(path.join(ROOT, "package.json"))("sharp"); } catch { /* ohne sharp: vorhandene Vorschauen nutzen */ }
const vorschauPfad = (orig) => `${A}/vorschau/${orig.replace(/\.(png|webp|jpe?g)$/i, ".jpg")}`;
async function vorschau(orig, max = 1400) {
    const ziel = vorschauPfad(orig);
    const abs = path.join(ROOT, ziel);
    if (!fs.existsSync(abs)) {
        if (!sharp) throw new Error(`Vorschau fehlt und sharp ist nicht installiert: ${ziel}`);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        await sharp(path.join(ROOT, A, orig)).resize(max, max, { fit: "inside", withoutEnlargement: true })
            .flatten({ background: "#050b12" }).jpeg({ quality: 80, mozjpeg: true }).toFile(abs);
    }
    return ziel;
}
const bild = async (orig, max) => ({ orig: `${A}/${orig}`, vor: await vorschau(orig, max) });

// ---------- Motive ----------
const M = {
    erde: "Unterseiten/Heimatwelt/bilder/erde-aus-dem-orbit.png",
    erdeNacht: "Unterseiten/Heimatwelt/bilder/erde-nacht.png",
    landschaft: "Unterseiten/Heimatwelt/bilder/landschaften-erde.png",
    station: "Unterseiten/Heimatwelt/bilder/aporia-orbitstation.png",
    emblem: "Hauptseite/Icons_1.jpg",
    koerper: "Unterseiten/Biologie/ChatGPT-Bild 14. Nov. 2026, 15_53_08-1.png",
    erwachsen: "Unterseiten/Entwicklung/phase_erwachsenenalter.png",
    kindheit: "Unterseiten/Entwicklung/phase_kindheit.png",
    hoehle: "Unterseiten/Geschichte/ChatGPT-Bild 14. Nov. 2026, 17_25_43-3.png",
    antike: "Unterseiten/Geschichte/ChatGPT-Bild 14. Nov. 2026, 17_25_49-4.png",
    mittelalter: "Unterseiten/Geschichte/ChatGPT-Bild 14. Nov. 2026, 17_25_55-5.png",
    rakete: "Unterseiten/Geschichte/ChatGPT-Bild 14. Nov. 2026, 17_26_11-8.png",
    rat: "Unterseiten/Politik/ChatGPT-Bild 14. Nov. 2026, 18_08_43-2.png",
    konfoederation: "Unterseiten/Politik/ChatGPT-Bild 14. Nov. 2026, 18_08_54-4.png",
    konsortium: "Unterseiten/Politik/ChatGPT-Bild 14. Nov. 2026, 18_08_59-5.png",
    protektorat: "Unterseiten/Politik/ChatGPT-Bild 14. Nov. 2026, 18_09_03-6.png",
    gemeinschaft: "Unterseiten/Gesellschaft/bilder/img_gemeinschaftsformen.webp",
    ueberblick: "Unterseiten/Gesellschaft/bilder/img_gesellschaft_ueberblick.webp",
    mosaik: "Unterseiten/Gesellschaft/bilder/img_kulturelles_mosaik.webp",
    wissen: "Unterseiten/Gesellschaft/bilder/img_wissen_bildung.webp",
    forschung: "Unterseiten/Gesellschaft/bilder/img_forschung.webp",
    technik: "Unterseiten/Gesellschaft/bilder/img_technik_alltag.webp",
    portraet: "Unterseiten/Medien/humanoid-00.png",
    soldatin: "Unterseiten/Medien/ChatGPT-Bild 14. Nov. 2026, 14_19_33-1.png",
    medien: "Unterseiten/Medien/Humanoid.009234.png",
};
const B = {};
for (const [k, f] of Object.entries(M)) B[k] = await bild(f, k === "emblem" ? 480 : 1400);

// Porträts für den Bildband: alle Humanoiden-Werke der Medienseite (andere Spezies wie Waldfee/Aeromorphen ausgenommen)
const MEDIEN = `${A}/Unterseiten/Medien`;
const natuerlich = (a, b) => a.localeCompare(b, "de", { numeric: true });
const PORTRAETS = [];
for (const f of fs.readdirSync(path.join(ROOT, MEDIEN)).filter((f) => /^(humanoid|chatgpt)/i.test(f) && /\.png$/i.test(f)).sort(natuerlich)) {
    PORTRAETS.push(await bild(`Unterseiten/Medien/${f}`, 900));
}

// ---------- Kapitel ----------
const KAPITEL = [
    { nr: "I", titel: "Wer wir sind", unter: "Allgemeines", datei: "Unterseiten/Allgemeines/allgemeines.html", route: "-allgemeines", b: B.portraet },
    { nr: "II", titel: "Der menschliche Körper", unter: "Biologie", datei: "Unterseiten/Biologie/biologie.html", route: "-biologie", b: B.koerper },
    { nr: "III", titel: "Ein Leben lang lernen", unter: "Entwicklung", datei: "Unterseiten/Entwicklung/entwicklung.html", route: "-entwicklung", b: B.kindheit },
    { nr: "IV", titel: "Der blaue Planet", unter: "Heimatwelt", datei: "Unterseiten/Heimatwelt/heimatwelt.html", route: "-heimatwelt", b: B.erde },
    { nr: "V", titel: "Viele Gemeinschaften", unter: "Gesellschaft", datei: "Unterseiten/Gesellschaft/gesellschaft.html", route: "-gesellschaft", b: B.gemeinschaft },
    { nr: "VI", titel: "Drei Großmächte", unter: "Politik", datei: "Unterseiten/Politik/politik.html", route: "-politik", b: B.rat },
    { nr: "VII", titel: "Vom Feuer zu den Sternen", unter: "Geschichte", datei: "Unterseiten/Geschichte/geschichte.html", route: "-geschichte", b: B.antike },
    { nr: "VIII", titel: "Menschen im Spiel", unter: "Spielintegration", datei: "Gameplay/gameplay.html", route: "-gameplay", b: B.soldatin },
    { nr: "IX", titel: "Neugier als Antrieb", unter: "Forschung", datei: "Forschung/forschung.html", route: "-forschung", b: B.forschung },
    { nr: "X", titel: "Werkzeuge der Zukunft", unter: "Technologien", datei: "Unterseiten/Technologien/technologien.html", route: "-technologien", b: B.technik },
    { nr: "XI", titel: "Gesichter der Menschheit", unter: "Medien", datei: "Unterseiten/Medien/medien.html", route: "-medien", b: B.medien },
    { nr: "XII", titel: "Das Signal", unter: "Storys", datei: "Unterseiten/Storys/storys.html", route: "-storys", b: B.rakete },
];
for (const k of KAPITEL) {
    if (!fs.existsSync(path.join(ROOT, S, k.datei))) throw new Error(`Kapitelseite fehlt: ${k.datei}`);
    k.href = u(`${S}/${k.datei}`);
    k.route = R0 + k.route;
}
const bg = (b, name = "--bild") => `${name}:url('${u(b.vor)}')`;
const ERDE_DOSSIER = "inhalte/himmelskoerper/planeten/details/erde/hauptseite/index.html";

// ---------- Bausteine ----------
const fakten = (paare) => `<dl class="hu-fakten">${paare.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>`;
const figur = (b, alt, klasse = "") => `<figure class="hu-figur ${klasse}"><button type="button" class="hu-werk" data-gross="${u(b.orig)}" data-titel="${esc(alt)}" aria-label="${esc(alt)} in Großansicht öffnen"><img src="${u(b.vor)}" alt="${esc(alt)}" loading="lazy" decoding="async"></button></figure>`;
const abschnitt = ({ id, kicker, titel, b, alt, inhalt, seite = "links", link }) => `
<section class="hu-abschnitt hu-abschnitt--${seite}" id="${id}" aria-labelledby="${id}-t">
  ${figur(b, alt)}
  <div class="hu-text">
    <p class="hu-kicker">${esc(kicker)}</p>
    <h2 id="${id}-t">${esc(titel)}</h2>
    ${inhalt}
    ${link ? `<a class="hu-weiter" href="${link.href}" data-route="${link.route}">${esc(link.text)} <span aria-hidden="true">→</span></a>` : ""}
  </div>
</section>`;
const K = Object.fromEntries(KAPITEL.map((k) => [k.unter, k]));
const zu = (unter, text) => ({ href: K[unter].href, route: K[unter].route, text });

const kapitelplan = `<nav class="hu-kapitelplan" aria-label="Kapitel des Dossiers Humanoide"><a class="hu-kapitelplan-titel" href="Spezies.html" data-route="${R0}" aria-current="page"><img src="${u(B.emblem.vor)}" alt="" width="40" height="40"><span>Humanoide</span></a>
<ol>${KAPITEL.map((k) => `<li><a href="${k.href}" data-route="${k.route}" style="${bg(k.b, "--kapitelbild")}"><b>${k.nr}</b><span>${esc(k.unter)}</span></a></li>`).join("")}</ol></nav>`;

const reigen = [B.erde, B.landschaft, B.ueberblick, B.rakete, B.mosaik, B.erdeNacht];
const buehne = `<header class="hu-buehne">
<img class="hu-buehne-bild" src="${u(B.erde.vor)}" alt="" fetchpriority="high" decoding="async">
<div class="hu-reigen" aria-hidden="true">${reigen.map((b, i) => `<span style="${bg(b)};--i:${i}"></span>`).join("")}</div>
<video class="hu-film" loop muted playsinline preload="none" aria-hidden="true" hidden></video>
<div class="hu-licht" aria-hidden="true"></div>
<div class="hu-horizont" aria-hidden="true"></div>
<div class="hu-buehne-mitte">
  <img class="hu-emblem" src="${u(B.emblem.vor)}" alt="" width="160" height="160">
  <p class="hu-kicker">APORIA · Biologische Spezies · ein Dossier in zwölf Kapiteln</p>
  <h1 class="hu-titel">Humanoide</h1>
  <p class="hu-motto">Die Menschen von der Erde</p>
  <p class="hu-einleitung">Der Mensch ist eine intelligente, sozial organisierte Säugetierart. Sprache, Werkzeuge und die Weitergabe von Wissen über Generationen prägen seine Entwicklung – in Aporia leben Menschen in allen drei Großmächten.</p>
  <div class="hu-aktionen"><a class="hu-eintritt" href="${K.Allgemeines.href}" data-route="${K.Allgemeines.route}">Dossier öffnen</a><a class="hu-nebenweg" href="#steckbrief">Zum Steckbrief ↓</a></div>
  <button class="hu-film-knopf" type="button" hidden>Video pausieren</button>
</div>
<ul class="hu-eckdaten" aria-label="Eckdaten"><li><b>Homo sapiens</b><span>Art</span></li><li><b>Erde</b><span>Heimatwelt</span></li><li><b>~300.000 Jahre</b><span>Geschichte</span></li><li><b>3 Großmächte</b><span>Zugehörigkeit</span></li></ul>
</header>`;

const plan = `<section class="hu-plan" aria-labelledby="hu-plan-t"><div class="hu-plan-kopf"><p class="hu-kicker" id="hu-plan-t">Kapitelplan</p><p class="hu-plan-satz">Zwölf Kapitel über eine Spezies, die von einem einzigen Planeten aufbrach.</p></div>
<div class="hu-plan-raster">${KAPITEL.map((k, i) => `<a class="hu-plan-kapitel" href="${k.href}" data-route="${k.route}" style="${bg(k.b, "--kapitelbild")};--i:${i}"><b>${k.nr}</b><strong>${esc(k.titel)}</strong><span>${esc(k.unter)}</span></a>`).join("")}</div></section>`;

const merkmale = ["Abstraktes Denken und komplexes Lernen", "Kommunikation durch Sprache, Schrift, Symbole und Gestik", "Werkzeuggebrauch und Weitergabe von Wissen", "Biologische, kulturelle und technologische Anpassung"];
const eigenschaften = [["Körpergröße", "Überwiegend 1,40–2,00 Meter"], ["Körperbau", "Zweibeinig, aufrecht"], ["Skelett", "Inneres Knochenskelett"], ["Körperbedeckung", "Haut mit Körperbehaarung"], ["Ernährung", "Omnivor"], ["Atmung", "Sauerstoffatmung über Lungen"], ["Körpertemperatur", "Durchschnittlich etwa 37 °C"], ["Fortpflanzung", "Geschlechtlich, lebendgebärend"], ["Lebensdauer", "Stark abhängig von Lebensbedingungen und Gesundheit"], ["Kommunikation", "Sprache, Schrift, Symbole und Gestik"], ["Intelligenz", "Komplexes Lernen und abstraktes Denken"], ["Anpassungsfähigkeit", "Biologisch, kulturell und technologisch"]];
const taxonomie = [["Reich", "Animalia"], ["Stamm", "Chordata"], ["Klasse", "Mammalia"], ["Ordnung", "Primates"], ["Familie", "Hominidae"], ["Gattung", "Homo"], ["Art", "Homo sapiens"]];
const maechte = [["Konföderation", B.konfoederation], ["Konsortium", B.konsortium], ["Protektorat", B.protektorat]];
const zeitlinie = [
    ["Vor ca. 300.000 Jahren", "Homo sapiens entsteht in Afrika.", B.hoehle, "Frühe Menschen am Feuer"],
    ["Vor ca. 12.000 Jahren", "Landwirtschaft entwickelt sich in mehreren Weltregionen.", B.mittelalter, "Siedlungen und Städte"],
    ["Spätere Epochen", "Städte und Staaten, Industrialisierung und digitale Vernetzung.", B.rakete, "Aufbruch ins All"],
];

const steckbrief = `<div class="hu-lesefluss" id="steckbrief">
${abschnitt({ id: "hu-grundprofil", kicker: "Grundprofil", titel: "Eine Art, viele Lebenswege", b: B.erwachsen, alt: "Erwachsener Mensch blickt in den Sternenhimmel", link: zu("Allgemeines", "Kapitel I · Allgemeines"), inhalt: `
    <p class="hu-lead">Der Mensch (Homo sapiens) gehört zur Ordnung der Primaten und zur Familie der Menschenaffen.</p>
    <p>Menschen besitzen einen aufrechten Körperbau, zwei Arme, zwei Beine und hochentwickelte Greifhände. Ihre besonderen Fähigkeiten umfassen abstraktes Denken, komplexe Kommunikation, den Einsatz von Werkzeugen und die Weitergabe von Wissen über Generationen hinweg.</p>
    ${fakten([["Wissenschaftlicher Name", "Homo sapiens"], ["Speziesgruppe", "Humanoide"], ["Klassifikation", "Säugetiere, Primaten, Menschenaffen"], ["Heimatplanet", "Erde"], ["Heimatsystem", "Sonnensystem"], ["Galaxie", "Milchstraße"], ["Status", "Existierende Spezies"]])}` })}
${abschnitt({ id: "hu-merkmale", seite: "rechts", kicker: "Kernmerkmale", titel: "Was den Menschen ausmacht", b: B.wissen, alt: "Wissen wird zwischen Generationen weitergegeben", inhalt: `
    <ol class="hu-merkmale">${merkmale.map((m) => `<li>${esc(m)}</li>`).join("")}</ol>` })}
${abschnitt({ id: "hu-biologie", kicker: "Biologische Daten", titel: "Grundlegende Eigenschaften", b: B.koerper, alt: "Anatomische Darstellung des menschlichen Körpers", link: zu("Biologie", "Kapitel II · Biologie"), inhalt: `
    ${fakten(eigenschaften)}` })}
<section class="hu-taxonomie" aria-labelledby="hu-taxonomie-t">
  <p class="hu-kicker" id="hu-taxonomie-t">Biologische Einordnung</p>
  <ol>${taxonomie.map(([a, b]) => `<li><span>${esc(a)}</span><b>${esc(b)}</b></li>`).join("")}</ol>
  <p>Alle heute lebenden Menschen gehören derselben biologischen Spezies an. Individuelle Unterschiede begründen keine eigenständigen menschlichen Unterarten.</p>
</section>
<section class="hu-maechte" aria-labelledby="hu-maechte-t">
  <div class="hu-maechte-kopf"><p class="hu-kicker">Fraktionszugehörigkeit</p><h2 id="hu-maechte-t">In allen drei Großmächten zu Hause</h2>
  <p>Menschen gehören zur biologischen Gruppe der Humanoiden und sind innerhalb der Konföderation, des Konsortiums und des Protektorats vertreten. Die politische Zugehörigkeit kann sich individuell unterscheiden.</p></div>
  <ul>${maechte.map(([n, b]) => `<li><img src="${u(b.vor)}" alt="" loading="lazy" decoding="async"><strong>${esc(n)}</strong></li>`).join("")}</ul>
  <p class="hu-randnotiz">Genetisch veränderte, biomorph angepasste oder cybernetisch erweiterte Menschen bleiben biologisch Homo sapiens, solange keine tatsächliche eigenständige Speziesentwicklung vorliegt. Für die Spezies gelten sämtliche realen wissenschaftlichen Erkenntnisse als biologische Grundlage.</p>
  <a class="hu-weiter" href="${K.Politik.href}" data-route="${K.Politik.route}">Kapitel VI · Politik <span aria-hidden="true">→</span></a>
</section>
<section class="hu-heimat" aria-labelledby="hu-heimat-t" style="${bg(B.erdeNacht)}">
  <div class="hu-heimat-text">
    <p class="hu-kicker">Heimatwelt</p><h2 id="hu-heimat-t">Erde</h2>
    ${fakten([["Planetentyp", "Terrestrischer Gesteinsplanet"], ["System", "Sonnensystem · dritter Planet"], ["Galaxie", "Milchstraße · Orion-Spur"], ["Aporia-Sektor", "02"], ["Satellit", "Mond"]])}
    <div class="hu-aktionen"><a class="hu-weiter" href="${K.Heimatwelt.href}" data-route="${K.Heimatwelt.route}">Kapitel IV · Heimatwelt <span aria-hidden="true">→</span></a><a class="hu-weiter" href="${u(ERDE_DOSSIER)}">Planetendossier Erde <span aria-hidden="true">↗</span></a></div>
  </div>
</section>
${abschnitt({ id: "hu-kultur", seite: "rechts", kicker: "Kulturelle Vielfalt", titel: "Tausende Sprachen, eine Spezies", b: B.mosaik, alt: "Fest mit Musik und Tanz", link: zu("Gesellschaft", "Kapitel V · Gesellschaft"), inhalt: `
    <p class="hu-lead">Tausende gesprochene und gebärdete Sprachen.</p>
    <p>Regionale Traditionen prägen Kunst, Musik, Literatur und Architektur. Wissen wird durch Bildung, Wissenschaft und Medien weitergegeben.</p>` })}
<section class="hu-zeit" aria-labelledby="hu-zeit-t">
  <p class="hu-kicker">Zeitliche Entwicklung</p><h2 id="hu-zeit-t">Vom ersten Feuer zur digitalen Vernetzung</h2>
  <ol>${zeitlinie.map(([wann, was, b, alt]) => `<li>${figur(b, alt)}<div><strong>${esc(wann)}</strong><p>${esc(was)}</p></div></li>`).join("")}</ol>
  <a class="hu-weiter" href="${K.Geschichte.href}" data-route="${K.Geschichte.route}">Kapitel VII · Geschichte <span aria-hidden="true">→</span></a>
</section>
</div>`;

const werkKnopf = (b, i, kopie) => `<button type="button" class="hu-werk" data-gross="${u(b.orig)}" data-titel="Humanoide · Porträt ${String(i + 1).padStart(2, "0")}" data-inv="HUM-${String(i + 1).padStart(3, "0")}"${kopie ? ` tabindex="-1" aria-hidden="true"` : ` aria-label="Porträt ${i + 1} in Großansicht öffnen"`}><img src="${u(b.vor)}" alt="" loading="lazy" decoding="async"></button>`;
const band = `<section class="hu-band" aria-labelledby="hu-band-t"><div class="hu-band-kopf"><p class="hu-kicker" id="hu-band-t">Gesichter der Menschheit</p><a class="hu-weiter" href="${K.Medien.href}" data-route="${K.Medien.route}">Alle Medien <span aria-hidden="true">→</span></a></div>
<div class="hu-band-fenster"><div class="hu-band-zug">${PORTRAETS.map((b, i) => werkKnopf(b, i, false)).join("")}${PORTRAETS.map((b, i) => werkKnopf(b, i, true)).join("")}</div></div></section>`;

const durchgang = `<a class="hu-durchgang" href="${K.Allgemeines.href}" data-route="${K.Allgemeines.route}" style="${bg(K.Allgemeines.b, "--kapitelbild")}"><span class="hu-kicker">Weiter · Kapitel I</span><strong>${esc(K.Allgemeines.titel)}</strong><span>Allgemeines →</span></a>`;

const dialog = `<dialog class="hu-gross" aria-label="Bild in Großansicht"><figure><img alt=""><figcaption><span class="hu-inv"></span><strong></strong><a target="_blank" rel="noopener">Original öffnen ↗</a></figcaption></figure><form method="dialog"><button class="hu-zu" aria-label="Schließen">×</button></form><button type="button" class="hu-blaettern" data-schritt="-1" aria-label="Vorheriges Bild">←</button><button type="button" class="hu-blaettern" data-schritt="1" aria-label="Nächstes Bild">→</button></dialog>`;

const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#050b12">
<meta name="description" content="Humanoide · Die Menschen von der Erde – Übersicht des Speziesdossiers im APORIA-Weltenarchiv.">
<title>Humanoide · Die Menschen von der Erde · APORIA</title>
<!-- erzeugt von scripts/spezies/eigene/humanoide-hauptseite.mjs -->
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Manrope:wght@300;500;700&display=swap">
<link rel="stylesheet" href="${u("Menüs/TopBar/Top_bar.css")}">
<link rel="stylesheet" href="humanoide-hauptseite.css">
<script type="module" src="Spezies.js"></script>
</head>
<body class="hu" data-section="spezies" data-page="${R0}">
<div data-aporia-topbar></div>
<main class="hu-main" id="ueberblick">
${kapitelplan}
${buehne}
${plan}
${steckbrief}
${band}
${durchgang}
${dialog}
</main>
</body>
</html>
`;
write(SEITE, html);
console.log(`Humanoide · Übersicht geschrieben: ${SEITE} (${PORTRAETS.length} Porträts, ${KAPITEL.length} Kapitel)`);
