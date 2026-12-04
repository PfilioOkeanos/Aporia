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
//   - jede Bilddatei unter assets/, die eine Medienseite verwendet (HTML/CSS)
//   - Spezies-Bilder, die in inhalte/medien/medien.json eingetragen sind (Bildarchive der Medienseiten)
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
const TEXT = /\.(html?|css|js|mjs|json|svg|webmanifest)$/i;

const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
const kodiere = (p) => p.split("/").map((t) => encodeURIComponent(t).replace(/[()']/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
const dekodiere = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// Zeichenketten, die wie Pfade aussehen: in Anführungszeichen (HTML, CSS, JS, JSON) und url(...) ohne Anführungszeichen
const ZEICHENKETTE = /(["'`])([^"'`\n<>]{0,4000}?)\1/g;   // auch leere (alt=""), sonst verrutschen die Paare
const URL_OHNE = /url\(\s*([^"'()\s][^()\s]*)\s*\)/g;
const URL_MIT = /url\(\s*(["'])([^"'\n]+?)\1\s*\)/g;   // zuerst prüfen: steckt oft in einem style="…"-Attribut

export function medienAufteilen({ ziel, medienZiel, basis, medienBasis }) {
    const rel = (wurzel, p) => path.relative(wurzel, p).split(path.sep).join("/").normalize("NFC");
    const ab = (wurzel, r) => path.join(wurzel, ...r.split("/"));
    fs.rmSync(medienZiel, { recursive: true, force: true });

    const haupt = new Set(walk(ziel).map((p) => rel(ziel, p)));
    const medien = new Set();

    // Pfad einer Zeichenkette auflösen (relativ zur Datei, fest ab /Aporia/ oder /Aporia-Medien/)
    const aufloesen = (roh, datei, wurzelRelativ = false) => {
        const [pfad, ...rest] = roh.split(/(?=[?#])/);
        const suffix = rest.join("");
        if (!pfad || pfad.includes("${") || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(pfad)) return null;
        let r;
        if (pfad.startsWith(medienBasis)) r = dekodiere(pfad.slice(medienBasis.length));
        else if (pfad.startsWith(basis)) r = dekodiere(pfad.slice(basis.length));
        else if (pfad.startsWith("/")) return null;
        else r = wurzelRelativ ? dekodiere(pfad) : path.posix.join(path.posix.dirname(datei), dekodiere(pfad));
        r = path.posix.normalize(r).normalize("NFC");
        if (r.startsWith("..") || !VERWEISBAR.test(r)) return null;
        return { r, suffix, fest: pfad.startsWith("/") };
    };
    const verweise = (text, datei) => {
        const liste = [];
        const katalog = datei.endsWith("asset-catalog.json");   // Pfade im Katalog gelten ab der Projektwurzel
        for (const m of text.matchAll(URL_MIT)) { const v = aufloesen(m[2], datei); if (v) liste.push(v); }
        for (const m of text.matchAll(ZEICHENKETTE)) { const v = aufloesen(m[2], datei, katalog); if (v) liste.push(v); }
        for (const m of text.matchAll(URL_OHNE)) { const v = aufloesen(m[1], datei); if (v) liste.push(v); }
        return liste;
    };

    // ---------- 1. Auswahl ----------
    const seiten = [...haupt].filter((r) => MEDIEN_SEITE.test(r));
    for (const r of seiten) medien.add(r);
    for (const r of haupt) if (MEDIENORDNER.test(r)) medien.add(r);
    for (const r of seiten.filter((r) => /\.(html?|css)$/i.test(r))) {
        for (const v of verweise(fs.readFileSync(ab(ziel, r), "utf8"), r)) {
            if (v.r.startsWith("assets/") && MEDIENDATEI.test(v.r) && haupt.has(v.r)) medien.add(v.r);
        }
    }
    const json = "inhalte/medien/medien.json";
    if (haupt.has(json)) {
        for (const v of verweise(fs.readFileSync(ab(ziel, json), "utf8"), json)) {
            if (SPEZIESBILDER.test(v.r) && MEDIENDATEI.test(v.r) && haupt.has(v.r)) medien.add(v.r);
        }
    }

    // ---------- 2. Verschieben ----------
    for (const r of medien) {
        const nach = ab(medienZiel, r);
        fs.mkdirSync(path.dirname(nach), { recursive: true });
        fs.renameSync(ab(ziel, r), nach);
        haupt.delete(r);
    }

    // ---------- 3. Verweise umschreiben ----------
    let geaendert = 0;
    const umschreiben = (wurzel, eigene, andere, andereBasis) => {
        for (const p of walk(wurzel)) {
            const datei = rel(wurzel, p);
            if (!TEXT.test(datei) || datei.startsWith("_aporia/")) continue;
            const alt = fs.readFileSync(p, "utf8");
            const katalog = datei.endsWith("asset-catalog.json");
            const ersetze = (roh, wurzelRelativ) => {
                const v = aufloesen(roh, datei, wurzelRelativ);
                if (!v) return null;
                if (andere.has(v.r)) return andereBasis + kodiere(v.r) + v.suffix;                 // liegt auf der anderen Seite
                if (v.fest && eigene.has(v.r)) return (wurzel === medienZiel ? medienBasis : basis) + kodiere(v.r) + v.suffix;
                return null;
            };
            let neu = alt.replace(URL_MIT, (m, q, roh) => { const n = ersetze(roh, false); return n ? `url(${q}${n}${q})` : m; });
            neu = neu.replace(ZEICHENKETTE, (m, q, roh) => { const n = ersetze(roh, katalog); return n ? q + n + q : m; });
            neu = neu.replace(URL_OHNE, (m, roh) => { const n = ersetze(roh, false); return n ? `url(${n})` : m; });
            if (neu !== alt) { fs.writeFileSync(p, neu); geaendert++; }
        }
    };
    umschreiben(ziel, haupt, medien, medienBasis);
    umschreiben(medienZiel, medien, haupt, basis);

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

    console.log(`Medienseite: ${seiten.filter((r) => /\.html?$/i.test(r)).length} Medienseiten und ${medien.size - seiten.length} Mediendateien nach _medien/ verschoben, ${geaendert} Textdateien mit seitenübergreifenden Verweisen`);
    return { medien };
}
