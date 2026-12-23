// Flora & Fauna · Artvorschläge der APORIA-Welten in den Artenkatalog übernehmen
// Aufruf: node scripts/flora/flora-importieren.mjs [--lebenslug]
//
// Quelle:  Info_material/Flora & Fauna/Planeten/<slug>/{Flora,Fauna}.md  (je Art ein Abschnitt „## <ID> · <Name>“)
// Bilder:  assets/bilder/Flora & Fauna/Planeten/<slug>/{Flora,Fauna}/<ID>_<name>.webp  (Sammelbilder: <ID01-02>_…)
// Ziel:    inhalte/Flora & Fauna/daten/aporia-arten.json – gleiches Eintragsformat wie flora-fauna.json (Erde, Wikipedia),
//          damit Katalog (katalog.js) und Planeten-Widget (planet-leben.js) die Arten ohne neue Vorlagen zeigen.
// Jede Steckbriefzeile des Dossiers („Größe und Nische“, „Körperbau …“, „… ökologische Rolle und Grenze“ …) wird
// wörtlich in „dossier“ übernommen – Karte und Detailansicht zeigen genau die Beschreibung aus dem Dossier.
// Filterkategorien (Lebensraum, Gruppe, Gefährdung) entstehen in kategorien.mjs aus den Dossierzeilen; ohne Zeile „Lebensraum“
// wird er aus der Nische gelesen („lebensraumAbgeleitet“), Gruppe und Gefährdung bleiben dann leer.
// --lebenslug: trägt "lebenSlug" in scripts/planeten/daten/[monde/]<slug>.inhalt.json ein (Widget im Dossier).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lebensraeume, gruppen, gefaehrdung } from "./kategorien.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const INFO = "Info_material/Flora & Fauna/Planeten";
const BILDER = "assets/bilder/Flora & Fauna/Planeten";
const ZIEL = "inhalte/Flora & Fauna/daten/aporia-arten.json";
const ab = (r) => path.join(ROOT, ...r.split("/"));
const dekod = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const ohneMarkdown = (s) => s.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim();

// Ort des Dossiers je Welt (Ordnername) – die Erde wird im Katalog unter ihrem bisherigen Slug geführt
const ERDE = "erde-im-sternenmeer";
const art = (slug) => fs.existsSync(ab(`inhalte/himmelskoerper/planeten/details/${slug}`)) ? "planeten"
    : fs.existsSync(ab(`inhalte/himmelskoerper/monde/details/${slug}`)) ? "monde" : null;

const erdNamen = new Set(JSON.parse(fs.readFileSync(ab("inhalte/Flora & Fauna/daten/flora-fauna.json"), "utf8")).eintraege
    .flatMap((e) => [e.name, e.wissenschaftlich]).filter(Boolean).map((s) => s.toLowerCase()));

const eintraege = [], welten = [], warnungen = [], ausgelassen = [];
for (const slug of fs.readdirSync(ab(INFO), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
    const ort = art(slug);
    if (!ort) { warnungen.push(`${slug}: kein Dossier unter inhalte/himmelskoerper gefunden`); continue; }
    const katalogSlug = slug === "erde" ? ERDE : slug;
    let anzahl = 0;
    for (const [datei, kategorie, kuerzel] of [["Flora.md", "Pflanzen", "FL"], ["Fauna.md", "Tiere", "FA"]]) {
        const mdRel = `${INFO}/${slug}/${datei}`;
        if (!fs.existsSync(ab(mdRel))) continue;
        const text = fs.readFileSync(ab(mdRel), "utf8").replace(/\r\n/g, "\n");
        if (text.includes("�")) warnungen.push(`${mdRel}: enthält beschädigte Zeichen (�)`);
        const [kopf, ...abschnitte] = text.split(/^## /m);
        // Umwelt der Welt: erster Absatz nach „Status“, der kein Link-/Listenabsatz ist
        const absaetze = kopf.split(/\n\s*\n/).map((a) => a.trim()).filter(Boolean);
        const status = ohneMarkdown(absaetze.find((a) => a.startsWith("**Status:**"))?.replace("**Status:**", "") ?? "");
        const welt = ohneMarkdown(absaetze.find((a) => !/^(#|\*\*Status|\[|- )/.test(a)) ?? "");
        const heimat = kopf.match(/\[Heimatweltdossier\]\(([^)]+)\)/)?.[1];
        const heimatRel = heimat ? path.posix.normalize(path.posix.join(`${INFO}/${slug}`, dekod(heimat))) : null;

        // Sammelbilder: Hinweis aus „## Bildzuordnung“ (z. B. „links Wirbelschnapper, rechts Trogreiter“)
        const hinweise = new Map();
        for (const a of abschnitte.filter((a) => a.startsWith("Bildzuordnung"))) {
            for (const m of a.matchAll(/\]\(([^)]+)\):?\s*([^\n]*)/g)) hinweise.set(path.posix.basename(dekod(m[1])), ohneMarkdown(m[2]).replace(/\.$/, ""));
        }
        const bilder = fs.existsSync(ab(`${BILDER}/${slug}/${datei.replace(".md", "")}`))
            // nur umgewandelte Bilder (WebP, Erd-Referenzen als JPG): neue PNGs sind noch nicht freigegeben
            // → erst scripts/web/bilder-webp.mjs ausführen, dann neu importieren
            ? fs.readdirSync(ab(`${BILDER}/${slug}/${datei.replace(".md", "")}`)).filter((f) => /\.(webp|jpe?g)$/i.test(f)) : [];
        const bildFuer = (id) => {
            const [vor, nr] = [id.replace(/\d+$/, ""), Number(id.match(/(\d+)$/)?.[1])];
            return bilder.find((f) => f.startsWith(id + "_")) ?? bilder.find((f) => {
                const m = f.match(/^(.+?-F[LA](?:-REF)?)(\d+)-(\d+)_/);
                return m && m[1] === vor && nr >= Number(m[2]) && nr <= Number(m[3]);
            });
        };

        for (const a of abschnitte) {
            const titel = a.split("\n")[0].trim();
            const m = titel.match(/^([A-Z0-9]{3,4}-F[LA](?:-REF)?\d+)\s*·\s*(.+)$/);
            if (!m) continue;
            const [, id, nameRoh] = m;
            const zeilen = a.split("\n").slice(1).filter((z) => /^- /.test(z) && !/\]\([^)]+\.(webp|png|jpe?g)\)/i.test(z));
            const dossier = [];
            for (const z of zeilen) {
                const feld = z.match(/^- \*\*([^*]+?):?\*\*:?\s*(.*)$/);
                if (feld) { if (ohneMarkdown(feld[2])) dossier.push([feld[1].replace(/:$/, "").trim(), ohneMarkdown(feld[2])]); }
                else if (ohneMarkdown(z.slice(2))) dossier.push(["Beschreibung", ohneMarkdown(z.slice(2))]);
            }
            // Erde: Referenzarten aus Wikipedia nicht doppelt aufnehmen
            const wiss = nameRoh.match(/\(([^)]+)\)\s*$/)?.[1] ?? null;
            const name = nameRoh.replace(/\s*\([^)]+\)\s*$/, "").trim();
            if (slug === "erde" && (erdNamen.has(name.toLowerCase()) || (wiss && erdNamen.has(wiss.toLowerCase())))) continue;

            const nische = dossier.find(([k]) => /^Größe und Nische/.test(k))?.[1] ?? "";
            // „35–70 cm | Rand …“ oder „9–17 cm; nur …“
            const [groesse, lebensraum] = (nische.match(nische.includes("|") ? /^([^|]*)\|(.*)$/ : /^([^;]*);(.*)$/)?.slice(1) ?? [nische, ""]).map((s) => s.trim().replace(/\.$/, ""));
            const zeile = (re) => dossier.find(([k]) => re.test(k))?.[1];
            const raum = lebensraeume({ id, lebensraum: zeile(/^Lebensraum/), nische: lebensraum || groesse, rolle: zeile(/ökologische Rolle/i), welt });
            const stufe = zeile(/^Gefährdungsstufe/);
            if (slug !== "erde" && !raum.raeume.length) warnungen.push(`${id} ${name}: kein Lebensraum erkannt`);
            if (stufe && !gefaehrdung(stufe)) warnungen.push(`${id} ${name}: unbekannte Gefährdungsstufe „${stufe}“`);
            const koerper = dossier.find(([k]) => /^Körperbau/.test(k))?.[1] ?? dossier.find(([k]) => k === "Beschreibung")?.[1] ?? "";
            const datei2 = bildFuer(id);
            const hinweis = datei2 && (hinweise.get(datei2) ?? hinweise.get(datei2.replace(/\.webp$/i, ".png")));
            if (!datei2) { ausgelassen.push(`${id} ${name}`); continue; }
            if (slug !== "erde" && (!nische || !koerper)) warnungen.push(`${id} ${name}: Steckbrief unvollständig`);
            eintraege.push({
                id,
                name,
                ...(wiss ? { wissenschaftlich: wiss } : {}),
                kategorie,
                gruppe: slug === "erde" ? ["Erdreferenz"] : gruppen(zeile(/^Gruppe/), kategorie),
                lebensraum: raum.raeume,
                ...(raum.abgeleitet && raum.raeume.length ? { lebensraumAbgeleitet: true } : {}),
                ...(gefaehrdung(stufe) ? { gefaehrdung: gefaehrdung(stufe) } : {}),
                nische: lebensraum ? lebensraum[0].toUpperCase() + lebensraum.slice(1) : null,
                planeten: [katalogSlug],
                ...(ort !== "planeten" ? { dossierArt: ort } : {}),
                groesse: groesse || null,
                text: koerper,
                dossier,
                welt: welt || null,
                status: status || "Entwurf",
                bild: datei2 ? {
                    datei: `${BILDER}/${slug}/${datei.replace(".md", "")}/${datei2}`,
                    autor: "APORIA",
                    lizenz: "APORIA-Bildarchiv",
                    // nur echte Hinweise (Sammelbild „links …, rechts …“), nicht den bloßen Artnamen
                    ...(hinweis && hinweis.toLowerCase() !== name.toLowerCase() ? { hinweis } : {}),
                } : null,
                quelle: { titel: `${kategorie === "Pflanzen" ? "Flora" : "Fauna"} · ${slug}`, datei: mdRel, ...(heimatRel ? { heimatwelt: heimatRel } : {}), aporia: true },
            });
            anzahl++;
        }
    }
    welten.push({ slug: katalogSlug, ordner: slug, art: ort, arten: anzahl });
}

const ausgabe = {
    hinweis: "APORIA-Artvorschläge aus Info_material/Flora & Fauna/Planeten – erzeugt von scripts/flora/flora-importieren.mjs, bitte dort neu erzeugen statt von Hand ändern.",
    stand: new Date().toISOString().slice(0, 10),
    eintraege,
};
fs.writeFileSync(ab(ZIEL), JSON.stringify(ausgabe, null, 1) + "\n");
console.log(`${eintraege.length} Arten aus ${welten.filter((w) => w.arten).length} Welten → ${ZIEL} (${(fs.statSync(ab(ZIEL)).size / 1048576).toFixed(1)} MB)`);
for (const w of warnungen) console.warn("Hinweis:", w);
if (ausgelassen.length) console.warn(`Ausgelassen (noch kein WebP-Bild, erst bilder-webp.mjs ausführen): ${ausgelassen.length} Arten – ${ausgelassen.join(", ")}`);

// Widget in den Dossiers: lebenSlug in die Inhaltsdatei eintragen
if (process.argv.includes("--lebenslug")) {
    let n = 0;
    for (const w of welten) {
        if (w.ordner === "erde") continue;   // Erde hat das Widget schon (eigene Seiten)
        const datei = ab(`scripts/planeten/daten/${w.art === "planeten" ? "" : w.art + "/"}${w.ordner}.inhalt.json`);
        if (!fs.existsSync(datei)) { console.warn("Hinweis: keine Inhaltsdatei für", w.ordner); continue; }
        const daten = JSON.parse(fs.readFileSync(datei, "utf8"));
        if (daten.lebenSlug === w.slug) continue;
        const neu = {};
        for (const [k, v] of Object.entries(daten)) { neu[k] = v; if (k === "klasse" || k === "dossierName") neu.lebenSlug = w.slug; }
        neu.lebenSlug ??= w.slug;
        fs.writeFileSync(datei, JSON.stringify(neu, null, 2) + "\n");
        n++;
    }
    console.log(`lebenSlug in ${n} Inhaltsdateien eingetragen`);
}
