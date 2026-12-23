// Medienvorlage in die Medienseiten der Spezies einbauen (Schallplatte mit Liedtexten, Videoschiene, Bilderstapel)
//   node scripts/spezies/medienseite-einbauen.mjs                → alle Spezies
//   node scripts/spezies/medienseite-einbauen.mjs Humanoide …    → nur die genannten (Ordnernamen)
//
// Quellen je Spezies
//   Bilder    die bisherige Galerie der Seite; ist die Vorlage schon eingebaut, die Bilder aus medien-daten.js
//   Lieder    Musik aus inhalte/medien/medien.json + Liedtexte aus Info_material/…/Lieder/*.md
//   Videos    <spezies>.videos aus inhalte/medien/medien.json (Vorschaubild und Filmstreifen erzeugt das Skript)
//   Angaben   scripts/spezies/medienseite-angaben.json (Farben, Genres, Zeitmarken)
// Ergebnis neben der medien.html
//   medien.html      Vorlage zwischen den Marken „medienvorlage:anfang/ende“; ersetzt Galerie, Videobereich und Musik.
//                    Klänge ohne Musik, 3D/360°, digitale Assets und alle Textkapitel bleiben.
//   medien.css       Block „Medienvorlage“ mit den Farben der Spezies
//   medien.js        Start der Seite · medien-daten.js  Inhalte (nicht von Hand ändern)
// Mehrfach aufrufbar. standard.mjs und bauen.mjs rufen es nach einem Neubau selbst auf.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ab = (r) => path.join(ROOT, ...r.split("/"));
const lies = (r) => fs.readFileSync(ab(r), "utf8").replace(/\r\n/g, "\n");
const gibt = (r) => fs.existsSync(ab(r));
const schreibe = (r, text) => { if (!gibt(r) || lies(r) !== text) fs.writeFileSync(ab(r), text); };
const walk = (r) => gibt(r) ? fs.readdirSync(ab(r), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${r}/${e.name}`) : [`${r}/${e.name}`]) : [];
const kodiere = (p) => p.split("/").map((t) => /^\.\.?$/.test(t) ? t : encodeURIComponent(t).replace(/[()']/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const klartext = (s) => s.replace(/<[^>]*>/g, "").replace(/&quot;/g, "\"").replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const ANGABEN = JSON.parse(lies("scripts/spezies/medienseite-angaben.json"));
const REGISTER = JSON.parse(lies("inhalte/medien/medien.json")).media;
const MUSIK = /\/(musik|\d+_musiksignale)\//i;   // Ordner, deren Klänge auf die Schallplatte gehören
const STAPEL = 18;                               // mehr Bilder je Stapel werden unübersichtlich

/* ==================== HTML lesen ==================== */
const LEER = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
function baum(html) {
    const wurzel = { tag: "#", kinder: [], start: 0, ende: html.length, a: "" }, offen = [wurzel];
    const re = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
    for (let m; (m = re.exec(html));) {
        if (m[2]) {
            const t = m[2].toLowerCase(), i = offen.findLastIndex((n) => n.tag === t);
            if (i > 0) while (offen.length > i) offen.pop().ende = re.lastIndex;
        } else if (m[3]) {
            const t = m[3].toLowerCase(), n = { tag: t, a: m[4], start: m.index, innen: re.lastIndex, ende: re.lastIndex, kinder: [], eltern: offen.at(-1) };
            offen.at(-1).kinder.push(n);
            if (!LEER.has(t) && !/\/\s*$/.test(m[4])) offen.push(n);
        }
    }
    return wurzel;
}
function* alle(n) { for (const k of n.kinder) { yield k; yield* alle(k); } }
const wert = (n, name) => { const m = n.a.match(new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'))?(?=\\s|/|$)`)); return m ? m[1] ?? m[2] ?? "" : null; };
const klassen = (n) => (wert(n, "class") ?? "").split(/\s+/);
const vorfahr = (n, passt) => { for (let x = n; x && x.tag !== "#"; x = x.eltern) if (passt(x)) return x; return null; };

/* ==================== Bilder ==================== */
// Liefert { bilder: [{ genre, titel, ziel, klein }], weg: [Knoten der alten Galerie], galerie: Knoten } aus der bisherigen Seite.
function bilderLesen(html, knoten, seite, art) {
    const da = [...knoten], text = (n) => n ? klartext(html.slice(n.innen, n.ende)) : "";
    const bild = (n) => [...alle(n)].find((k) => k.tag === "img");
    const mitKlasse = (k) => da.filter((n) => klassen(n).includes(k));
    const eintrag = (genre, titel, src, klein, zusatz) => ({ genre, titel, src, klein, zusatz });

    const folien = mitKlasse("karussell-folie");
    if (folien.length) return { galerie: vorfahr(folien[0], (n) => n.tag === "section"), bilder: folien.map((f) => {
        const strong = [...alle(f)].find((k) => k.tag === "strong");
        const kategorie = wert(f, "data-kategorie"), unter = text([...alle(f)].filter((k) => k.tag === "span").at(-1));
        return eintrag(kategorie, text(strong) || klartext(wert(bild(f), "alt")), wert(bild(f), "src"), null, unter && unter !== klartext(kategorie) ? unter : null);
    }) };

    const wahl = da.find((n) => n.tag === "select" && wert(n, "data-gallery-select") != null);
    if (wahl) return { galerie: vorfahr(wahl, (n) => n.tag === "section"), bilder: [...alle(wahl)].filter((n) => n.tag === "option").map((o) => {
        const gruppe = vorfahr(o, (n) => n.tag === "optgroup");
        return eintrag(gruppe ? klartext(wert(gruppe, "label")).replace(/\s*\(\d+\)$/, "") : null, text(o), wert(o, "value"));
    }) };

    const werke = mitKlasse("az-salon-werk");   // Astralizes
    if (werke.length) {
        const filter = mitKlasse("az-filter")[0];
        const saal = Object.fromEntries([...alle(filter)].filter((n) => n.tag === "button").map((b) => [wert(b, "data-saal"), text(b).replace(/\s*\d+$/, "").replace(/^[IVX]+ · /, "")]));
        return { galerie: vorfahr(werke[0], (n) => n.tag === "section"), weg: [filter], bilder: werke.map((w) => {
            const b = [...alle(w)].find((n) => wert(n, "data-gross"));
            return eintrag(saal[wert(w, "data-saal")], klartext(wert(b, "data-titel")), wert(b, "data-gross"), wert(bild(w), "src"), `${wert(b, "data-inv")} · ${text([...alle(w)].filter((n) => n.tag === "span").at(-1))}`);
        }) };
    }
    const daumen = mitKlasse("ae-daumen-bild");   // Aerothanen
    if (daumen.length) return { galerie: vorfahr(daumen[0], (n) => n.tag === "section"), bilder: daumen.map((d) => eintrag(wert(d, "data-kategorie"), klartext(wert(d, "data-titel")), wert(d, "data-gross"), wert(d, "data-vor"))) };

    const voll = da.filter((n) => klassen(n).includes("bm-medien-kachel"));   // Biomechnoiden
    if (voll.length) return { galerie: mitKlasse("bm-medien")[0], bilder: voll.map((k) => eintrag(klartext(wert(vorfahr(k, (n) => klassen(n).includes("bm-medien-gruppe")), "aria-label")), klartext(wert(bild(k), "alt")), wert(k, "data-voll"))) };

    const kacheln = mitKlasse("tile").filter((n) => bild(n));   // Humanoide, WaldFeen, Mykonoiden
    if (kacheln.length) {
        const namen = Object.fromEntries(da.filter((n) => wert(n, "data-gallery-filter")).map((b) => [wert(b, "data-gallery-filter"), text(b)]));
        return { galerie: vorfahr(kacheln[0], (n) => n.tag === "section"), bilder: kacheln.map((k) => eintrag(namen[wert(k, "data-gallery-category")] ?? null, klartext(wert(bild(k), "alt")), wert(bild(k), "src"))) };
    }
    if (REGISTER[art]?.bilder) {   // Aeromorphen: Bildarchiv aus medien.json
        const NAMEN = { neue_motive: "Neue Motive", gesamtdarstellung: "Ganzkörpervarianten", hauptseite: "Übersicht" };
        const galerie = da.find((n) => wert(n, "id") === "bilder");
        const bilder = Object.entries(REGISTER[art].bilder).flatMap(([k, v]) => (v.items ?? []).map((i) => ({ genre: NAMEN[k] ?? k[0].toUpperCase() + k.slice(1), titel: i.title, ziel: pfad(i.src, "inhalte/medien/medien.json") })));
        if (galerie && bilder.length) return { galerie, bilder };
    }
    throw new Error(`${seite}: keine Bildergalerie gefunden`);
}
// Verweis einer Datei → Pfad ab Projektordner; .png darf auch als .webp vorliegen
function pfad(verweis, datei) {
    const roh = verweis.replace(/&amp;/g, "&").split(/[?#]/)[0];
    let r; try { r = decodeURIComponent(roh); } catch { r = roh; }
    r = path.posix.normalize(path.posix.join(path.posix.dirname(datei), r));
    if (gibt(r)) return r;
    for (const e of [".webp", ".png", ".jpg"]) { const n = r.replace(/\.\w+$/, e); if (gibt(n)) return n; }
    throw new Error(`Datei fehlt: ${r}`);
}
async function bilderAufbereiten(roh, seite) {
    const gesehen = new Set(), ordner = path.posix.dirname(seite);
    const liste = [];
    for (const b of roh) {
        let ziel, klein;
        try { ziel = b.ziel ?? pfad(b.src, seite); klein = b.klein ? pfad(b.klein, seite) : null; } catch (e) { console.warn(`  Hinweis: Bild ausgelassen – ${e.message}`); continue; }
        if (gesehen.has(ziel) || ziel.includes("/Unterseiten/Medien/videos/")) continue;   // dort liegen Vorschaubilder der Videos
        gesehen.add(ziel); liste.push({ ...b, ziel, klein });
    }
    // sharp öffnet unter Windows keine Pfade über 260 Zeichen, Node schon
    const masse = await Promise.all(liste.map((b) => { const d = ab(b.klein ?? b.ziel); return sharp(d.length > 240 ? fs.readFileSync(d) : d).metadata(); }));
    // Zu große Stapel in gleich große Teile zerlegen
    const zahl = {}, nr = {};
    for (const b of liste) { b.genre ||= "Gesamtdarstellung"; zahl[b.genre] = (zahl[b.genre] ?? 0) + 1; }
    return liste.map((b, i) => {
        const teile = Math.ceil(zahl[b.genre] / STAPEL), n = nr[b.genre] = (nr[b.genre] ?? -1) + 1, dreh = (masse[i].orientation ?? 1) > 4;
        const v = (z) => kodiere(path.posix.relative(ordner, z));
        return { genre: teile > 1 ? `${b.genre} ${Math.floor(n / Math.ceil(zahl[b.genre] / teile)) + 1}` : b.genre, titel: b.titel, ...(b.zusatz ? { zusatz: b.zusatz } : {}), src: v(b.ziel), ...(b.klein && b.klein !== b.ziel ? { klein: v(b.klein) } : {}), b: dreh ? masse[i].height : masse[i].width, h: dreh ? masse[i].width : masse[i].height };
    });
}

/* ==================== Lieder ==================== */
const GENRES = [[/hard ?rock/, "Hardrock"], [/trip.?hop/, "Trip-Hop"], [/industrial/, "Industrial"], [/metal\b/, "Metal"], [/hip.?hop|\brap\b|rapp|sprechgesang/, "Hip-Hop"], [/jazz/, "Jazz"], [/blues/, "Blues"], [/\bsoul/, "Soul"], [/folk/, "Folk"], [/ambient|\bdrone/, "Ambient"], [/electro|techno|synth/, "Electronic"], [/ballad/, "Ballade"], [/\brock|rock\b/, "Rock"], [/chorlied|choral|chorgesang/, "Chorlied"],
    [/cello|bratsche|streich|gestrichen|kontrabass|saite/, "Kammerpop"], [/stahl|maschin|erz\b|metall|blech|mechan|werkzeug/, "Industrial"], [/kick|subbass|basslauf|beat/, "Trip-Hop"], [/sechsachtel|dreiviertel|walzer|wiege|sanft|langsam/, "Ballade"], [/trommel|holz|schl[aä]g|takt/, "Arbeiterlied"]];
const genreAus = (text) => GENRES.find(([re]) => re.test(text.toLowerCase()))?.[1] ?? "Kulturlied";
const gross = (s) => s.charAt(0).toLocaleUpperCase("de") + s.slice(1);
const KOPF = /^\*{0,2}([([])(.+)[)\]]\*{0,2}$/;

function liedtext(r) {
    const zeilen = lies(r).replace(/­/g, "").split("\n").map((z) => z.trim());
    const erste = zeilen.findIndex(Boolean);
    if (erste < 0) return null;
    // Titelzeile: „(Titel)“, vereinzelt mit Tippfehlern wie „(ttt“
    const titel = zeilen[erste].replace(/^[#\s]+/, "").replace(/^\((.*?)\)?$/, "$1").trim();
    const lied = { titel, teile: [] };
    let teil = null, kopfgesehen = false;
    const koepfe = [];
    for (const z of zeilen.slice(erste + 1)) {
        const m = z.match(KOPF);
        if (m) {
            koepfe.push(m[2]);
            const folgt = zeilen.slice(zeilen.indexOf(z, erste + 1) + 1).find(Boolean);
            // Steht direkt unter dem Titel ein Klammersatz und darunter gleich der nächste, beschreibt der erste den Klang.
            if (!kopfgesehen && !teil && folgt && KOPF.test(folgt) && !/^(Intro|Auftakt)\b/i.test(m[2])) { lied.stil = gross(m[2].replace(/^Klang:\s*/i, "")); kopfgesehen = true; continue; }
            kopfgesehen = true;
            const [name, ...rest] = m[2].split(/,\s*|\s+–\s+|:\s+|\.\s+/);
            teil = { name: gross(name), ...(rest.length ? { stimme: rest.join(", ") } : {}), strophen: [[]] };
            lied.teile.push(teil);
        } else if (/^\*?Stil:/i.test(z)) lied.stil = z.replace(/^\*?Stil:\s*|\*$/gi, "");
        else if (z) { if (!teil) lied.teile.push(teil = { name: "", strophen: [[]] }); teil.strophen.at(-1).push(z); }
        else if (teil?.strophen.at(-1).length) teil.strophen.push([]);
    }
    for (const t of lied.teile) t.strophen = t.strophen.filter((s) => s.length);
    if (lied.stil && !/[.!?]$/.test(lied.stil)) lied.stil += ".";
    lied.genre = genreAus([titel, lied.stil ?? "", ...koepfe].join(" "));
    return lied.teile.some((t) => t.strophen.length) ? lied : null;
}
// Lautstärkeverlauf: 150 Werte für die Rillen der Platte
function verlauf(r, felder = 150) {
    const roh = execFileSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-i", ab(r), "-vn", "-ac", "1", "-ar", "4000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
    const s = new Int16Array(roh.buffer, roh.byteOffset, roh.length >> 1), n = Math.floor(s.length / felder);
    const rms = Array.from({ length: felder }, (_, i) => { let q = 0; for (let k = i * n; k < (i + 1) * n; k++) q += s[k] * s[k]; return Math.sqrt(q / n); });
    const max = Math.max(...rms) || 1;
    return { dauer: Math.round(s.length / 4000), pegel: rms.map((v) => Math.round(v / max * 100) / 100) };
}
const musikKategorien = (art) => Object.entries(REGISTER[art]?.audio ?? {}).filter(([, v]) => v?.items?.length && v.items.every((i) => i.src && MUSIK.test(decodeURIComponent(i.src)))).map(([k]) => k);
const gleich = (s) => s.toLocaleLowerCase("de").replace(/[^\p{L}\d]+/gu, "");

function liederSammeln({ art, seite, ort, angaben, bilder, alt }) {
    const ordner = path.posix.dirname(seite), vorgabe = angaben.lieder ?? {}, lieder = [], bekannt = new Set();
    const nachTitel = new Map(Object.entries(vorgabe).map(([t, v]) => [gleich(t), v]));
    const KATEGORIE = { hintergrundmusik: "Hintergrundmusik", musiksignale: "Musiksignal" };
    for (const k of musikKategorien(art)) for (const i of REGISTER[art].audio[k].items) {
        const [titel, zusatz] = i.title.split(" · ");
        const v = nachTitel.get(gleich(titel)) ?? {};
        let r = pfad(i.src, "inhalte/medien/medien.json");
        const mp3 = r.replace(/\.wav$/i, ".mp3");
        if (gibt(mp3)) r = mp3;
        const src = kodiere(path.posix.relative(ordner, r)), war = alt?.lieder.find((l) => l.src === src);
        const motiv = bilder[(lieder.length * 7 + 3) % bilder.length];
        lieder.push({ titel: v.genre || KATEGORIE[k] ? (v.genre ? titel : i.title) : titel, genre: v.genre ?? KATEGORIE[k] ?? (zusatz || "Kulturelle Musik"), ...(v.stil ? { stil: v.stil } : {}), cover: motiv.klein ?? motiv.src, src, ...(war ? { dauer: war.dauer, pegel: war.pegel } : verlauf(r)), ...(v.teile ? { teile: v.teile } : {}) });
        bekannt.add(gleich(titel));
    }
    const texte = walk(`Info_material/Alle_spezies_daten/${ort}`).filter((r) => /\/Lieder\/[^/]+\.md$/.test(r)).sort((a, b) => a.localeCompare(b, "de"));
    for (const r of texte) {
        const l = liedtext(r);
        if (!l || bekannt.has(gleich(l.titel))) continue;
        bekannt.add(gleich(l.titel));
        const v = nachTitel.get(gleich(l.titel)) ?? {};
        lieder.push({ titel: l.titel, genre: v.genre ?? l.genre, ...(v.stil ?? l.stil ? { stil: v.stil ?? l.stil } : {}), teile: v.teile ?? l.teile });
    }
    for (const [titel, v] of Object.entries(vorgabe)) if (v.nurText && v.teile && !bekannt.has(gleich(titel))) lieder.push({ titel, genre: v.genre, ...(v.stil ? { stil: v.stil } : {}), teile: v.teile });
    // Liegen die Liedtexte nicht auf diesem Rechner, bleiben die bisherigen stehen.
    if (!texte.length) for (const l of alt?.lieder ?? []) if (!l.src && !lieder.some((x) => x.titel === l.titel)) lieder.push(l);
    return lieder;
}

/* ==================== Videos ==================== */
function videosSammeln({ art, seite, ort }) {
    const ordner = path.posix.dirname(seite), gesehen = new Set(), videos = [];
    const einzeln = Object.values(REGISTER[art]?.videos ?? {}).flatMap((v) => v?.items ?? []).filter((i) => i.src);
    for (const i of einzeln) {
        const r = pfad(i.src, "inhalte/medien/medien.json");
        if (gesehen.has(r)) continue;
        gesehen.add(r);
        const [b, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", ab(r)], { encoding: "utf8" }).trim().split(",").map(Number);
        const dauer = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ab(r)], { encoding: "utf8" }));
        const name = path.posix.basename(r).replace(/\.\w+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const basis = `assets/bilder/Alle Spezies+Übersicht/${ort}/Unterseiten/Medien/videos/${name}`, poster = `${basis}.webp`, streifen = `${basis}-streifen.webp`;
        fs.mkdirSync(path.dirname(ab(poster)), { recursive: true });
        if (!gibt(poster)) execFileSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-ss", String(dauer * .12), "-i", ab(r), "-frames:v", "1", "-vf", "scale='min(960,iw)':-2", "-c:v", "libwebp", "-quality", "76", ab(poster)]);
        // Filmstreifen: zwölf Einzelbilder nebeneinander, dicht am Seitenverhältnis der Schiene
        if (!gibt(streifen)) execFileSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-i", ab(r), "-an", "-vf", `fps=${12 / dauer},scale=110:70:force_original_aspect_ratio=increase,crop=110:70,tpad=stop_mode=clone:stop_duration=${dauer / 4},tile=12x1`, "-frames:v", "1", "-c:v", "libwebp", "-quality", "72", ab(streifen)]);
        const v = (z) => kodiere(path.posix.relative(ordner, z));
        videos.push({ titel: i.title, text: i.text ?? "", src: v(r), poster: v(poster), streifen: v(streifen), dauer: Math.round(dauer * 100) / 100, ...(b / h < 1.4 ? { hoch: true } : {}) });
    }
    return videos;
}

/* ==================== Farben ==================== */
// Gerechnet wird in OKLCH: gleiche Helligkeit sieht bei jedem Farbton gleich hell aus.
const lin = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = (v) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
function lch(hex) {
    const [r, g, b] = rgb(hex).map(lin);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return { L: .2104542553 * l + .793617785 * m - .0040720468 * s, C: Math.hypot(A, B), h: Math.atan2(B, A) };
}
function hex(L, C, h) {
    for (let c = C; ; c *= .95) {
        const A = c * Math.cos(h), B = c * Math.sin(h);
        const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
        const f = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
        if (c < .002 || f.every((v) => v >= -.0005 && v <= 1.0005)) return "#" + f.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("");
    }
}
const hell = (f) => { const [r, g, b] = rgb(f).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
const kontrast = (a, b) => { const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
function farbenAus([, akzent, zweite]) {
    const a = lch(akzent), z = lch(zweite), f = {};
    f.feld = hex(.43, Math.min(a.C, .13), a.h);
    f.nacht = hex(.21, Math.min(a.C * .4, .045), a.h);
    f.tisch = hex(.81, Math.min(Math.max(z.C * .75, .03), .1), z.h);
    f.tinte = hex(.2, .025, z.h);
    f.akzent = hex(.88, Math.min(z.C, .1), z.h);
    f.etikett = hex(.79, Math.min(z.C, .13), z.h);
    return f;
}
function farbenPruefen(name, f) {
    const HELL = "#fff8ef";
    for (const [was, a, b, soll] of [["Schrift auf Feld", HELL, f.feld, 5], ["Schrift auf Nacht", HELL, f.nacht, 7], ["Akzent auf Feld", f.akzent, f.feld, 4.5], ["Tinte auf Tisch", f.tinte, f.tisch, 6], ["Tinte auf Etikett", f.tinte, f.etikett, 5]])
        if (kontrast(a, b) < soll) console.warn(`  Hinweis: ${name}: ${was} nur ${kontrast(a, b).toFixed(1)}:1`);
    return f;
}
function gestaltung(ort, angaben) {
    const basis = fs.readdirSync(ab(`inhalte/spezies/${ort}`)).find((f) => f.endsWith("-basis.css")), css = basis ? lies(`inhalte/spezies/${ort}/${basis}`) : "";
    const variable = (n) => css.match(new RegExp(`--\\w+-${n}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
    const serif = css.match(/(--\w+-serif)\s*:/)?.[1];
    const grund = angaben.grund ?? [variable("bg"), variable("violett"), variable("cyan")];
    if (!angaben.farben && grund.some((x) => !x)) throw new Error(`${ort}: keine Farben gefunden – bitte in medienseite-angaben.json unter „grund“ eintragen`);
    return { farben: farbenPruefen(ort, angaben.farben ?? farbenAus(grund)), zier: angaben.zier ?? (serif ? `var(${serif})` : "Georgia, serif") };
}

/* ==================== Markup ==================== */
const PAPIERFILTER = `<svg width="0" height="0"><filter id="ms-altpapier" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="7" result="rauschen"/><feDisplacementMap in="SourceGraphic" in2="rauschen" scale="13" xChannelSelector="R" yChannelSelector="G" result="blatt"/>
<feTurbulence type="fractalNoise" baseFrequency=".0035 .005" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .29  0 0 0 0 .1  1.7 0 0 0 -.78" result="flecken"/>
<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .32  0 0 0 0 .2  0 0 0 0 .08  0 .6 0 0 -.22" result="fasern"/>
<feGaussianBlur in="blatt" stdDeviation="20"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .23  0 0 0 0 .07  0 0 0 -1.25 1.2" result="rand"/>
<feMerge result="alter"><feMergeNode in="flecken"/><feMergeNode in="fasern"/><feMergeNode in="rand"/></feMerge><feComposite in="alter" in2="blatt" operator="atop"/>
</filter></svg>`;
const ANFANG = "<!-- medienvorlage:anfang · erzeugt von scripts/spezies/medienseite-einbauen.mjs, Inhalte in medien-daten.js -->", ENDE = "<!-- medienvorlage:ende -->";
function markup({ ids, weitere, videos, einleitung }) {
    const links = [[ids.musik, "Musik"], ...(videos ? [[ids.videos, "Videos"]] : []), [ids.bilder, "Bilder"], ...weitere];
    return `${ANFANG}
<div class="ms ms-seite${videos ? "" : " ohne-videos"}">
<section class="musik" data-ms="musik" id="${ids.musik}" aria-labelledby="ms-musik-titel">
<header class="kopf"><h2 id="ms-musik-titel">Musik</h2><nav aria-label="Medien auf dieser Seite">${links.map(([id, name]) => `<a href="#${id}">${esc(name)}</a>`).join("")}</nav></header>${einleitung ? `\n<p class="einleitung">${esc(einleitung)}</p>` : ""}
<div class="buehne" data-ms="buehne">
<div class="papier" data-ms="papier" aria-hidden="true">${PAPIERFILTER}<div class="blatt unten"></div><div class="blatt"></div><div class="linien" data-ms="linien"></div></div>
<div class="platte" data-ms="platte"></div>
<div class="liedkopf"><h2 data-ms="liedtitel"></h2><p data-ms="liedstil"></p></div>
<div class="text" data-ms="text" tabindex="0" role="region" aria-label="Liedtext"></div>
</div>
<div class="pult" data-ms="pult"></div>
<audio data-ms="audio" preload="none"></audio>
<div class="auswahl">
<div class="filter"><div class="genres" data-ms="genres" role="group" aria-label="Genre wählen"></div><label class="suche">Suchen <input type="search" data-ms="suche" autocomplete="off"></label></div>
<div class="lieder"><h3>Lieder</h3><div class="kiste" data-ms="kiste"></div><p class="kistentext" data-ms="kistentext"></p></div>
<div class="texte"><h3>Nur Liedtext</h3><div class="notizliste"><div class="papier" aria-hidden="true"><div class="blatt unten"></div><div class="blatt"></div><div class="linien" data-ms="listenlinien"></div></div>
<div class="tabelle" data-ms="tabelle"><div class="gleiter" data-ms="gleiter"></div><table><thead><tr><th><button type="button" data-nach="titel">Titel</button></th><th><button type="button" data-nach="genre">Genre</button></th><th><button type="button" data-nach="zeilen">Zeilen</button></th></tr></thead><tbody data-ms="zeilen"></tbody></table></div></div></div>
</div>
</section>
${videos ? `<section class="videos" id="${ids.videos}" aria-labelledby="ms-video-titel">
<h2 id="ms-video-titel">Videos</h2>
<div class="schiene" data-ms="schiene" tabindex="0" role="group" aria-label="Videos auf der Schiene. Mit den Pfeiltasten blätterst du."></div>
<div class="regie" data-ms="regie"></div>
</section>
` : ""}<section class="bilder" data-ms="bilder" id="${ids.bilder}" aria-labelledby="ms-bilder-titel">
<header><h2 id="ms-bilder-titel">Bilder</h2><div class="gruppen" data-ms="gruppen"></div></header>
<div class="tisch" data-ms="tisch" tabindex="0" role="group" aria-label="Bilderstapel. Mit den Pfeiltasten blätterst du, am Ende kommt der nächste Stapel. Enter öffnet ein Bild."></div>
<p class="unterschrift" data-ms="unterschrift" aria-live="polite"></p>
</section>
</div>
<div class="ms ms-ebene">
<div class="kino" data-ms="kino" role="dialog" aria-modal="true" aria-label="Video im Vollbild" tabindex="-1" hidden></div>
<dialog data-ms="gross" aria-label="Bild in Großansicht"><img alt=""><div class="grossfuss"><button type="button" data-schritt="-1">Zurück</button><p></p><button type="button" data-schritt="1">Weiter</button><button type="button" data-zu>Schließen</button></div></dialog>
</div>
${ENDE}`;
}

/* ==================== Einbau ==================== */
const seiten = walk("inhalte/spezies").filter((r) => /\/medien\/medien\.html$/i.test(r) && r.split("/").length > 4);
const ortVon = (seite) => seite.split("/").slice(2, 4).join("/");

async function einbauen(seite) {
    const ort = ortVon(seite), name = ort.split("/")[1], ordner = path.posix.dirname(seite), angaben = ANGABEN[name] ?? {};
    const rel = (z) => kodiere(path.posix.relative(ordner, z));
    let html = lies(seite);
    const art = html.match(/data-(?:klangarchiv|key|sammlung|turntable|asset-catalog)="([a-z_]+)/)?.[1] ?? name.toLowerCase().replace(/[^a-z]/g, "");
    const schon = html.includes("<!-- medienvorlage:anfang");
    const alt = gibt(`${ordner}/medien-daten.js`) ? (await import(pathToFileURL(ab(`${ordner}/medien-daten.js`)) + `?t=${Date.now()}`)).default : null;

    const w = baum(html), knoten = [...alle(w)], main = knoten.find((n) => n.tag === "main");
    const weg = [];   // Bereiche [von, bis) der alten Seite, die entfallen
    const streiche = (n) => { if (n && !weg.some(([a, b]) => a <= n.start && b >= n.ende)) weg.push([n.start, n.ende]); };
    const ids = { musik: "musik", videos: "videos", bilder: "bilder" };
    let bilder, stelle, weitere = [], einbau;

    const videos = videosSammeln({ art, seite, ort });
    if (schon) {
        if (!alt) throw new Error(`${seite}: Vorlage eingebaut, aber medien-daten.js fehlt`);
        const a = html.indexOf("<!-- medienvorlage:anfang"), e = html.indexOf(ENDE) + ENDE.length, stueck = html.slice(a, e);
        bilder = alt.bilder;
        ids.musik = stueck.match(/data-ms="musik" id="([^"]+)"/)[1]; ids.videos = stueck.match(/class="videos" id="([^"]+)"/)?.[1] ?? "videos"; ids.bilder = stueck.match(/data-ms="bilder" id="([^"]+)"/)[1];
        weitere = [...stueck.match(/<nav aria-label="Medien auf dieser Seite">(.*?)<\/nav>/)[1].matchAll(/<a href="#([^"]+)">([^<]*)<\/a>/g)].map((m) => [m[1], klartext(m[2])]).filter(([id]) => !Object.values(ids).includes(id));
        weg.push([a, e]); stelle = a;
    } else {
        const g = bilderLesen(html, alle(main), seite, art);
        bilder = await bilderAufbereiten(g.bilder, seite);
        ids.bilder = wert(g.galerie, "id") || "bilder";
        streiche(g.galerie); for (const n of g.weg ?? []) streiche(n);

        // Videobereich: die Schiene ersetzt ihn, ohne Videos entfällt er
        const film = knoten.find((n) => n.tag === "section" && ["bewegtbild", "videos", "video"].includes(wert(n, "id")));
        if (film) { ids.videos = wert(film, "id"); streiche(film); }

        // Klänge: Musik zieht auf die Schallplatte um, der Rest bleibt
        const klang = knoten.find((n) => n.tag === "section" && ["klangarchiv", "audio"].includes(wert(n, "id")));
        const musik = new Set(musikKategorien(art)), vorhanden = Object.entries(REGISTER[art]?.audio ?? {}).filter(([k, v]) => v?.items?.length && !musik.has(k));
        const karten = knoten.filter((n) => wert(n, "data-kind") === "audio");
        const eigenerText = klang && klassen(klang).includes("ae-medienfeld");
        const bleibt = klang && (eigenerText || vorhanden.length || karten.some((k) => { const v = wert(k, "data-key").split(".").reduce((o, t) => o?.[t], REGISTER); return v?.items?.length && !musik.has(wert(k, "data-key").split(".").at(-1)); }));
        if (klang && !bleibt) { ids.musik = wert(klang, "id"); streiche(klang); }
        else if (klang) {
            for (const k of karten) if (musik.has(wert(k, "data-key").split(".").at(-1))) streiche(k);
            const archiv = knoten.find((n) => wert(n, "data-klangarchiv") != null);
            if (archiv && musik.size) {
                const kopf = html.slice(archiv.start, archiv.innen);
                const kategorien = JSON.parse(klartext(wert(archiv, "data-kategorien") || "[]")).filter(([k]) => !musik.has(k));
                einbau = [archiv.start, archiv.innen, kopf.replace(/data-kategorien='[^']*'|data-kategorien="[^"]*"/, () => `data-kategorien='${JSON.stringify(kategorien)}' data-ohne="${[...musik].join(" ")}"`)];
            }
        }
        // Alte Bereichsnavigation: die übrigen Ziele wandern in den Kopf der Vorlage
        const nav = knoten.find((n) => n.tag === "nav" && klassen(n).some((k) => /-(medien|media)-nav$/.test(k)));
        const tot = new Set([ids.bilder, ids.videos, ...(bleibt ? [] : [ids.musik])]);
        if (nav) {
            weitere = [...alle(nav)].filter((n) => n.tag === "a").map((n) => [wert(n, "href").slice(1), klartext(html.slice(n.innen, n.ende).replace(/<(span|b)\b[^>]*>[\s\S]*?<\/\1>/g, ""))]).filter(([id]) => !tot.has(id));
            streiche(nav);
        } else {
            const NAMEN = { ansicht: "3D und 360°", assetverkauf: "Digitale Assets", modelle: "3D-Modelle", assets: "Digitale Assets" };
            if (bleibt) weitere.push([wert(klang, "id"), "Klänge"]);
            for (const n of knoten) if (NAMEN[wert(n, "id")]) weitere.push([wert(n, "id"), NAMEN[wert(n, "id")]]);
        }
        // Die alte Großansicht gehört zur Galerie. Bei Baukasten-Seiten nutzt das Basis-Skript sie auch für andere Bilder.
        for (const n of knoten) if (n.tag === "dialog" && !klassen(n).some((k) => /-zoom$/.test(k) && k !== "bm-medien-zoom")) streiche(n);

        // Einbaustelle: vor dem äußersten Bereich, der die alte Galerie, aber nicht den Seitenkopf enthält
        const kette = []; for (let n = g.galerie; n !== main; n = n.eltern) kette.unshift(n);
        const mitKopf = (n) => [...alle(n)].some((k) => k.tag === "h1");
        stelle = (kette.find((n) => !mitKopf(n)) ?? g.galerie).start;
    }

    // Seite neu zusammensetzen
    const stuecke = [...weg.map(([a, b]) => [a, b, ""]), ...(einbau ? [einbau] : []), [stelle, stelle, markup({ ids, weitere, videos: videos.length > 0, einleitung: angaben.einleitung }) + (schon ? "" : "\n")]].sort((x, y) => y[0] - x[0] || y[1] - x[1]);
    for (const [a, b, neu] of stuecke) html = html.slice(0, a) + neu + html.slice(b);

    // Verweise im Seitenverzeichnis: weggefallene Ziele entfernen, Musik ergänzen
    if (!schon) {
        const da = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
        html = html.replace(/<nav\b[^>]*class="[^"]*-sprung\b[^"]*"[^>]*>[\s\S]*?<\/nav>/g, (nav) => {
            let nr = 0;
            nav = nav.replace(/[ \t]*<a href="#([^"]+)">[\s\S]*?<\/a>\n?/g, (a, id) => da.has(id) ? a : "");
            if (ids.musik === "klangarchiv" || ids.musik === "audio") nav = nav.replace(new RegExp(`(<a href="#${ids.musik}">(?:<span[^>]*>[^<]*</span>)?)[^<]*`), "$1Musik");
            else nav = nav.replace(/([ \t]*)<a href="#[^"]+">(<span class="[^"]*">)\d\d<\/span>/, (a, ein, span) => `${ein}<a href="#${ids.musik}">${span}00</span>Musik</a>\n${a}`);
            return nav.replace(/(<a href="#[^"]+"><span class="[^"]*">)\d\d(<\/span>)/g, (_, x, y) => `${x}${String(++nr).padStart(2, "0")}${y}`);
        });
        html = html.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/g, (nav) => nav.replace(/\s*<a href="#([^"]+)"[^>]*>[\s\S]*?<\/a>/g, (a, id) => da.has(id) ? a : ""));
        // Zähler im Klangarchiv ohne die Musik
        const musik = new Set(musikKategorien(art)), rest = Object.entries(REGISTER[art]?.audio ?? {}).filter(([k, v]) => v?.items?.length && !musik.has(k));
        if (musik.size) html = html.replace(/(<h2[^>]*>(?:<span[^>]*>[^<]*<\/span>)?Klangarchiv <small>)\d+ Klänge in \d+ Kategorien/, `$1${rest.reduce((n, [, v]) => n + v.items.length, 0)} Klänge in ${rest.length} Kategorien`);
        html = html.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n");
    }

    // Kopf der Seite: gemeinsames Aussehen und GSAP laden, Nichtgebrauchtes weglassen
    const G = "inhalte/spezies/_gemeinsam/";
    const ohne = (datei) => { html = html.replace(new RegExp(`[ \\t]*<(link|script)\\b[^>]*${datei.replace(/\./g, "\\.")}"[^>]*>(</script>)?\\n?`, "g"), ""); };
    for (const d of ["medienseite.css", "gsap-3.15.1.min.js", "plattenspieler.css", "plattenspieler.js"]) ohne(d);
    if (!html.includes("data-karussell")) ohne("bilder-karussell.css");
    if (!html.includes("data-klangarchiv=")) ohne("klangarchiv.css");
    const stil = `<link rel="stylesheet" href="${rel(G + "medienseite.css")}">`, start = `<script defer src="${rel(G + "vendor/gsap-3.15.1.min.js")}"></script>`;
    if (!/<link[^>]*href="(?:\.\/)?medien\.css"/.test(html)) html = html.replace("</head>", `<link rel="stylesheet" href="medien.css">\n</head>`);
    html = html.replace(/([ \t]*)(<link[^>]*href="(?:\.\/)?medien\.css"[^>]*>)/, `$1${stil}\n$1$2`);
    if (!/<script[^>]*src="(?:\.\/)?medien\.js"/.test(html)) html = html.replace("</head>", `<script type="module" src="medien.js"></script>\n</head>`);
    html = html.replace(/([ \t]*)(<script[^>]*src="(?:\.\/)?medien\.js"[^>]*>)/, `$1${start}\n$1$2`);

    // Daten: ein Verweis je Zeile, damit die Webfassung (medien-aufteilen.mjs) sie findet und umschreibt
    const lieder = liederSammeln({ art, seite, ort, angaben, bilder, alt });
    if (!lieder.length) throw new Error(`${ort}: weder Aufnahmen noch Liedtexte gefunden`);
    const knapp = (z) => typeof z === "string" ? z : z.t == null ? z.z : z;
    for (const l of lieder) for (const t of l.teile ?? []) t.strophen = t.strophen.map((s) => s.map(knapp));
    const json = JSON.stringify({ name, lieder, videos, bilder }, null, 1)
        .replace(/"pegel": \[[^\]]*\]/g, (m) => m.replace(/\s+/g, "").replace(":", ": "))
        .replace(/\{\n\s+"z": ("(?:[^"\\]|\\.)*"),\n\s+"t": ([\d.]+)\n\s+\}/g, "{ \"z\": $1, \"t\": $2 }");
    schreibe(`${ordner}/medien-daten.js`, `// ${name} – Inhalte der Medienseite · erzeugt von scripts/spezies/medienseite-einbauen.mjs, nicht von Hand ändern\nexport default ${json};\n`);

    const { farben, zier } = gestaltung(ort, angaben);
    const block = `/* Medienvorlage:anfang · Farben der ${name} für _gemeinsam/medienseite.css (scripts/spezies/medienseite-einbauen.mjs) */\n.ms {\n${Object.entries(farben).map(([k, v]) => `    --${k}: ${v};`).join("\n")}\n    --zier: ${zier};\n}\n/* Medienvorlage:ende */`;
    const cssDatei = `${ordner}/medien.css`, css = gibt(cssDatei) ? lies(cssDatei) : `/* ${name} – Medien */\n`;
    schreibe(cssDatei, /\/\* Medienvorlage:anfang/.test(css) ? css.replace(/\/\* Medienvorlage:anfang[\s\S]*?Medienvorlage:ende \*\//, () => block) : `${css.trimEnd()}\n\n${block}\n`);

    const js = gibt(`${ordner}/medien.js`) ? lies(`${ordner}/medien.js`) : "";
    const behalten = [...js.matchAll(/^import\s+"[^"]+";/gm)].map((m) => m[0]).filter((z) => !(z.includes("klangarchiv.js") && !html.includes("data-klangarchiv=")));
    const routen = js.match(/^import \{ applyAporiaRoutes \}.*$/m)?.[0];
    schreibe(`${ordner}/medien.js`, `// ${name} – Medien · Vorlage: _gemeinsam/medienseite.js · Inhalte: medien-daten.js (scripts/spezies/medienseite-einbauen.mjs)\n${[...behalten, ...(routen ? [routen] : [])].join("\n")}\nimport { medienseiteZeigen } from "${rel(G + "medienseite.js")}";\nimport daten from "./medien-daten.js";\n\n${routen ? "applyAporiaRoutes(document);\n" : ""}medienseiteZeigen(daten);\n`);
    schreibe(seite, html);
    return { ort, bilder: bilder.length, stapel: new Set(bilder.map((b) => b.genre)).size, aufnahmen: lieder.filter((l) => l.src).length, texte: lieder.filter((l) => l.teile).length, videos: videos.length };
}

export async function medienseitenEinbauen(namen = []) {
    const wahl = namen.map((n) => n.toLowerCase()), liste = seiten.filter((s) => !wahl.length || wahl.includes(ortVon(s).split("/")[1].toLowerCase()));
    for (const n of wahl) if (!liste.some((s) => ortVon(s).split("/")[1].toLowerCase() === n)) console.warn(`Keine Medienseite für „${n}“ gefunden`);
    let fehler = 0;
    for (const s of liste) try {
        const r = await einbauen(s);
        console.log(`${r.ort.split("/")[1].padEnd(18)} ${String(r.bilder).padStart(3)} Bilder in ${String(r.stapel).padStart(2)} Stapeln · ${r.aufnahmen} Aufnahmen · ${r.texte} Liedtexte · ${r.videos} Videos`);
    } catch (e) { fehler++; console.error(`FEHLER ${ortVon(s)}: ${e.stack}`); }
    console.log(`Medienvorlage: ${liste.length - fehler} von ${liste.length} Seiten`);
    if (fehler) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await medienseitenEinbauen(process.argv.slice(2));
