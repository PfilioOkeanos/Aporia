// Webfassung aufteilen · Medienseiten der Spezies und ihre Dateien auf eine zweite GitHub-Pages-Seite
// (aufgerufen von webseite-bauen.mjs, nachdem _site/ gebaut ist)
//
// Warum: Eine GitHub-Pages-Seite darf höchstens 1 GB groß sein. Die Medienseiten (Bilder, Audio, Video, 3D)
// sind der größte Teil. Sie werden deshalb im Repo „Aporia-Medien“ veröffentlicht:
//   https://pfiliookeanos.github.io/Aporia/          ← Hauptseite (_site/)
//   https://pfiliookeanos.github.io/Aporia-Medien/   ← Medienseiten + Mediendateien (_medien/)
// Beide liegen unter derselben Adresse (gleiche Herkunft): Links, fetch(), Module und localStorage funktionieren
// seitenübergreifend. Beide Bäume haben denselben Ordneraufbau wie das Repo.
//
// Was nach _medien/ wandert:
//   - jede Spezies-Medienseite: inhalte/spezies/<Gruppe>/<Spezies>/**/Medien/<Datei> (HTML/CSS/JS)
//   - alle Dateien unter assets/audio/, assets/videos/ und assets/Modelle/ (3D, FBX über Git LFS)
//   - jede Bilddatei unter assets/, die eine Medienseite verwendet (HTML/CSS/JS, auch medien-daten.js)
//   - Spezies-Bilder, die in inhalte/medien/medien.json eingetragen sind (Bildarchive der Medienseiten)
// Zusatzseiten (Liste „zusatz“, festgelegt in webseite-bauen.mjs) nehmen reine Dateiordner ab, z. B.
//   https://pfiliookeanos.github.io/Aporia_Sounds/   ← alle Audiodateien unter assets/ (_sounds/)
//   …/<Flora-Repo>/ und …/<Himmelskörper-Repo>/     ← Bilder unter assets/bilder/Flora & Fauna/ bzw. Himmelskörper/
// Eine Zusatzseite nimmt ihre Dateien von der Hauptseite und von der Medienseite.
// Verweise werden umgeschrieben: zeigt eine Datei auf etwas, das auf der anderen Seite liegt, wird der Verweis
// zu einem festen Pfad (/Aporia/… bzw. /Aporia-Medien/…). Verweise innerhalb einer Seite bleiben relativ.
// Sicherheitsnetze: an den alten Adressen der Medienseiten liegt eine Weiterleitung, und die 404-Seite von
// Aporia-Medien leitet unbekannte Pfade auf dieselbe Adresse der Hauptseite um.
import fs from "node:fs";
import path from "node:path";

const MEDIEN_SEITE = /^inhalte\/spezies\/.+\/Medien\/[^/]+$/i;
const MEDIENORDNER = /^assets\/(audio|videos|Modelle)\//i;
const SPEZIESBILDER = /^assets\/bilder\/Alle Spezies\+Übersicht\//i;
const MEDIENDATEI = /\.(webp|png|jpe?g|gif|avif|svg|mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|m4v|glb|gltf|fbx|obj|usdz)$/i;
const VERWEISBAR = /\.(html?|css|m?js|json|webp|png|jpe?g|gif|avif|svg|mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|m4v|glb|gltf|fbx|obj|usdz|vtt|txt|md)$/i;
export const AUDIO = /\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i;
// Dateien, deren Pfade ab der Projektwurzel gelten. ROH: Das Skript der Seite kodiert die Pfade selbst
// (zuUrl in flora-daten.js / heimatwelt-verweis.js) – dort werden feste Pfade unkodiert eingesetzt.
const WURZELRELATIV = /(^|\/)asset-catalog\.json$|^inhalte\/Flora & Fauna\/daten\/(aporia-arten|flora-fauna)\.json$|^inhalte\/spezies\/_gemeinsam\/heimatwelten\.js$/;
const ROH = /^inhalte\/Flora & Fauna\/daten\/(aporia-arten|flora-fauna)\.json$|^inhalte\/spezies\/_gemeinsam\/heimatwelten\.js$/;
const TEXT = /\.(html?|css|js|mjs|json|svg|webmanifest)$/i;

const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
const kodiere = (p) => p.split("/").map((t) => encodeURIComponent(t).replace(/[()']/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
const dekodiere = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// Zeichenketten, die wie Pfade aussehen: in Anführungszeichen (HTML, CSS, JS, JSON) und url(...) ohne Anführungszeichen
const ZEICHENKETTE = /(["'`])([^"'`\n<>]{0,4000}?)\1/g;   // auch leere (alt=""), sonst verrutschen die Paare
// JSON kennt nur doppelte Anführungszeichen: Ein Apostroph in einem Dateinamen („Bloober's …“) darf die Paare nicht verschieben
const JSON_KETTE = /(")((?:[^"\\\n]|\\.)*)\1/g;
const ketten = (datei) => /\.json$/i.test(datei) ? JSON_KETTE : ZEICHENKETTE;
const URL_OHNE = /url\(\s*([^"'()\s][^()\s]*)\s*\)/g;
const URL_MIT = /url\(\s*(["'])([^"'\n]+?)\1\s*\)/g;   // zuerst prüfen: steckt oft in einem style="…"-Attribut

// zusatz: [{ name, repo, ziel, basis, nimmt(r) → boolean, inhalt }]
export function medienAufteilen({ ziel, medienZiel, basis, medienBasis, zusatz = [] }) {
    const rel = (wurzel, p) => path.relative(wurzel, p).split(path.sep).join("/").normalize("NFC");
    const ab = (wurzel, r) => path.join(wurzel, ...r.split("/"));
    fs.rmSync(medienZiel, { recursive: true, force: true });
    for (const z of zusatz) { fs.rmSync(z.ziel, { recursive: true, force: true }); z.menge = new Set(); }

    const haupt = new Set(walk(ziel).map((p) => rel(ziel, p)));
    const medien = new Set();

    const BASEN = [basis, medienBasis, ...zusatz.map((z) => z.basis)].sort((a, b) => b.length - a.length);
    // Pfad einer Zeichenkette auflösen (relativ zur Datei, fest ab /Aporia/ oder /Aporia-Medien/)
    const aufloesen = (roh, datei, wurzelRelativ = false) => {
        const [pfad, ...rest] = roh.split(/(?=[?#])/);
        const suffix = rest.join("");
        if (!pfad || pfad.includes("${") || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(pfad)) return null;
        let r;
        const b = BASEN.find((x) => pfad.startsWith(x));
        if (b) r = dekodiere(pfad.slice(b.length));
        else if (pfad.startsWith("/")) return null;
        else r = wurzelRelativ ? dekodiere(pfad) : path.posix.join(path.posix.dirname(datei), dekodiere(pfad));
        r = path.posix.normalize(r).normalize("NFC");
        if (r.startsWith("..") || !VERWEISBAR.test(r)) return null;
        return { r, suffix, fest: pfad.startsWith("/") };
    };
    const verweise = (text, datei) => {
        const liste = [];
        const katalog = WURZELRELATIV.test(datei);   // Pfade im Katalog gelten ab der Projektwurzel
        for (const m of text.matchAll(URL_MIT)) { const v = aufloesen(m[2], datei); if (v) liste.push(v); }
        for (const m of text.matchAll(ketten(datei))) { const v = aufloesen(m[2], datei, katalog); if (v) liste.push(v); }
        for (const m of text.matchAll(URL_OHNE)) { const v = aufloesen(m[1], datei); if (v) liste.push(v); }
        return liste;
    };

    // ---------- 1. Auswahl ----------
    const seiten = [...haupt].filter((r) => MEDIEN_SEITE.test(r));
    for (const r of seiten) medien.add(r);
    for (const r of haupt) if (MEDIENORDNER.test(r)) medien.add(r);
    for (const r of seiten.filter((r) => /\.(html?|css|js)$/i.test(r))) {
        for (const v of verweise(fs.readFileSync(ab(ziel, r), "utf8"), r)) {
            if (v.r.startsWith("assets/") && MEDIENDATEI.test(v.r) && haupt.has(v.r)) medien.add(v.r);
        }
    }
    const json = "inhalte/medien/medien.json";
    if (haupt.has(json)) {
        medien.add(json);
        for (const v of verweise(fs.readFileSync(ab(ziel, json), "utf8"), json)) {
            if (SPEZIESBILDER.test(v.r) && MEDIENDATEI.test(v.r) && haupt.has(v.r)) medien.add(v.r);
        }
    }

    // Zusatzseiten nehmen ihre Dateien – egal ob eine Medienseite oder die Hauptseite sie verwendet
    for (const z of zusatz) for (const r of haupt) if (z.nimmt(r) && !zusatz.some((x) => x !== z && x.menge.has(r))) { z.menge.add(r); medien.delete(r); }

    // ---------- 2. Verschieben ----------
    for (const [menge, wohin] of [[medien, medienZiel], ...zusatz.map((z) => [z.menge, z.ziel])]) for (const r of menge) {
        const nach = ab(wohin, r);
        fs.mkdirSync(path.dirname(nach), { recursive: true });
        if (r === json) fs.copyFileSync(ab(ziel, r), nach);
        else {
            fs.renameSync(ab(ziel, r), nach);
            haupt.delete(r);
        }
    }

    // ---------- 3. Verweise umschreiben ----------
    let geaendert = 0;
    // andere: [[Menge, Basis], …] – die Dateien der übrigen Seiten
    const umschreiben = (wurzel, eigene, eigeneBasis, andere) => {
        for (const p of walk(wurzel)) {
            const datei = rel(wurzel, p);
            if (!TEXT.test(datei) || datei.startsWith("_aporia/")) continue;
            const alt = fs.readFileSync(p, "utf8");
            const katalog = WURZELRELATIV.test(datei);
            const k = ROH.test(datei) ? (r) => r : kodiere;
            const ersetze = (roh, wurzelRelativ) => {
                const v = aufloesen(roh, datei, wurzelRelativ);
                if (!v) return null;
                for (const [menge, b] of andere) if (menge.has(v.r)) return b + k(v.r) + v.suffix;   // liegt auf einer anderen Seite
                if (v.fest && eigene.has(v.r)) return eigeneBasis + k(v.r) + v.suffix;
                return null;
            };
            let neu = alt.replace(URL_MIT, (m, q, roh) => { const n = ersetze(roh, false); return n ? `url(${q}${n}${q})` : m; });
            neu = neu.replace(ketten(datei), (m, q, roh) => { const n = ersetze(roh, katalog); return n ? q + n + q : m; });
            neu = neu.replace(URL_OHNE, (m, roh) => { const n = ersetze(roh, false); return n ? `url(${n})` : m; });
            if (neu !== alt) { fs.writeFileSync(p, neu); geaendert++; }
        }
    };
    const Z = zusatz.map((z) => [z.menge, z.basis]);
    umschreiben(ziel, haupt, basis, [[medien, medienBasis], ...Z]);
    umschreiben(medienZiel, medien, medienBasis, [[haupt, basis], ...Z]);
    for (const z of zusatz) umschreiben(z.ziel, z.menge, z.basis, [[haupt, basis], [medien, medienBasis], ...Z.filter(([m]) => m !== z.menge)]);

    // ---------- 4. Sicherheitsnetze und Zusatzdateien ----------
    const weiter = (ziel) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Weiterleitung · APORIA</title>`
        + `<meta http-equiv="refresh" content="0; url=${ziel}"><script>location.replace(${JSON.stringify(ziel)} + location.search + location.hash)</script></head>`
        + `<body><p>Diese Seite ist umgezogen: <a href="${ziel}">weiter</a></p></body></html>\n`;
    for (const r of seiten.filter((r) => /\.html?$/i.test(r))) {
        const p = ab(ziel, r);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, weiter(medienBasis + kodiere(r)));
    }
    const nach404 = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>APORIA</title><script>
var p = location.pathname, b = ${JSON.stringify(medienBasis)};
if (p.indexOf(b) === 0) location.replace(${JSON.stringify(basis)} + p.slice(b.length) + location.search + location.hash);
</script></head><body><p>Nicht gefunden. <a href="${basis}">Zum APORIA-Weltenarchiv</a></p></body></html>\n`;
    fs.writeFileSync(path.join(medienZiel, "404.html"), nach404);
    fs.writeFileSync(path.join(medienZiel, "index.html"), weiter(basis));
    fs.writeFileSync(path.join(medienZiel, ".nojekyll"), "");
    fs.writeFileSync(path.join(medienZiel, "robots.txt"), "User-agent: *\nDisallow: /\n");
    fs.writeFileSync(path.join(medienZiel, "README.md"), "# Aporia-Medien\n\nAutomatisch erzeugt von `scripts/web/webseite-bauen.mjs` im Repo **Aporia** – bitte hier nichts von Hand ändern, jeder Push auf `main` von Aporia überschreibt dieses Repo.\n\nEnthält die Medienseiten der Spezies und ihre Bilder, Audio- und Videodateien. Hauptseite: https://pfiliookeanos.github.io/Aporia/\n");

    for (const z of zusatz) {
        fs.mkdirSync(z.ziel, { recursive: true });
        fs.writeFileSync(path.join(z.ziel, "404.html"), nach404.split(JSON.stringify(medienBasis)).join(JSON.stringify(z.basis)));
        fs.writeFileSync(path.join(z.ziel, "index.html"), weiter(basis));
        fs.writeFileSync(path.join(z.ziel, ".nojekyll"), "");
        fs.writeFileSync(path.join(z.ziel, "robots.txt"), "User-agent: *\nDisallow: /\n");
        fs.writeFileSync(path.join(z.ziel, "README.md"), `# ${z.repo}\n\nAutomatisch erzeugt von \`scripts/web/webseite-bauen.mjs\` im Repo **Aporia** – bitte hier nichts von Hand ändern, jeder Push auf \`main\` von Aporia überschreibt dieses Repo.\n\nEnthält ${z.inhalt}. Hauptseite: https://pfiliookeanos.github.io/Aporia/\n`);
        console.log(`${z.name}: ${z.menge.size} Dateien nach ${path.basename(z.ziel)}/ verschoben`);
    }
    console.log(`Medienseite: ${seiten.filter((r) => /\.html?$/i.test(r)).length} Medienseiten und ${medien.size - seiten.length} Mediendateien nach _medien/ verschoben, ${geaendert} Textdateien mit seitenübergreifenden Verweisen`);
    return { medien, zusatz };
}
