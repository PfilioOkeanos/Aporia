// Neue Bilder als WebP ins Repo · PNG-Originale wandern aus dem Repo in einen Sicherungsordner
// Aufruf: node scripts/web/bilder-webp.mjs [--probe] <Ordner …>
//   z. B.  node scripts/web/bilder-webp.mjs "assets/bilder/Flora & Fauna/Planeten"
//
// Warum: Unkomprimierte PNGs (2–4 MB je Bild) lassen das Repo zu stark wachsen (Push-Grenze 2 GB, Pages-Runner).
// Ins Repo kommt eine WebP-Fassung mit max. 1.400 px – dieselbe Größe, die webseite-bauen.mjs online ausliefert.
//   - verarbeitet nur PNGs, die Git noch nicht kennt (getrackte Bilder bleiben unverändert)
//   - legt <name>.webp neben das PNG, prüft die WebP-Datei und verschiebt erst dann das PNG nach
//     BILD_ORIGINALE (Standard: ../../../Bild-Originale, also D:\Aporia_BauListe\Bild-Originale) mit gleichem Pfad
//   - schreibt Verweise auf diese PNGs in Markdown-Dateien unter Info_material/ auf .webp um
//   --probe: nur zählen und Größe schätzen, nichts schreiben
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SICHERUNG = path.resolve(process.env.BILD_ORIGINALE ?? path.join(ROOT, "..", "..", "..", "Bild-Originale"));
const MAX_PX = 1400, QUALITAET = 75;
const args = process.argv.slice(2);
const probe = args.includes("--probe");
const ordner = args.filter((a) => !a.startsWith("--"));
if (!ordner.length) { console.error("Bitte Ordner angeben, z. B. \"assets/bilder/Flora & Fauna/Planeten\""); process.exit(1); }

let sharp;
try { sharp = (await import("sharp")).default; } catch { console.error("sharp fehlt – bitte zuerst: npm install --no-save sharp"); process.exit(1); }

const git = (...a) => execFileSync("git", ["-c", "core.quotepath=false", ...a], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
const neu = ordner.flatMap((o) => git("ls-files", "--others", "--exclude-standard", "--", o).split("\n")).filter((r) => /\.png$/i.test(r));
console.log(`${neu.length} neue PNG-Dateien${probe ? " (Probelauf)" : ""} · Sicherung: ${SICHERUNG}`);
if (!neu.length) process.exit(0);

let vorher = 0, nachher = 0, fertig = 0, fehler = 0;
const umbenannt = new Map();   // alter Dateiname → neuer Dateiname (für Markdown-Verweise)
let i = 0;
const arbeiter = async () => {
    while (i < neu.length) {
        const r = neu[i++];
        const quelle = path.join(ROOT, ...r.split("/"));
        const ziel = quelle.replace(/\.png$/i, ".webp");
        const groesse = fs.statSync(quelle).size;
        vorher += groesse;
        try {
            const puffer = await sharp(quelle, { limitInputPixels: false }).rotate()
                .resize({ width: MAX_PX, height: MAX_PX, fit: "inside", withoutEnlargement: true })
                .webp({ quality: QUALITAET, effort: 5 }).toBuffer();
            const meta = await sharp(puffer).metadata();   // lesbar?
            if (!meta.width || !puffer.length) throw new Error("WebP leer");
            nachher += puffer.length;
            if (!probe) {
                if (fs.existsSync(ziel)) throw new Error("WebP existiert schon: " + ziel);
                fs.writeFileSync(ziel, puffer);
                const sicher = path.join(SICHERUNG, ...r.split("/"));
                fs.mkdirSync(path.dirname(sicher), { recursive: true });
                fs.copyFileSync(quelle, sicher);
                if (fs.statSync(sicher).size !== groesse) throw new Error("Sicherungskopie unvollständig");
                fs.rmSync(quelle);
            }
            umbenannt.set(path.basename(r), path.basename(ziel));
        } catch (e) { fehler++; console.warn("FEHLER", r, e.message); }
        if (++fertig % 200 === 0) console.log(`  ${fertig}/${neu.length}`);
    }
};
await Promise.all(Array.from({ length: Math.max(2, Math.min(8, os.cpus().length)) }, arbeiter));
console.log(`PNG ${(vorher / 1048576).toFixed(0)} MB → WebP ${(nachher / 1048576).toFixed(0)} MB · ${fehler} Fehler`);

// Markdown-Verweise (roh oder URL-kodiert) auf .webp umschreiben
if (!probe && umbenannt.size) {
    const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
    let dateien = 0;
    for (const md of walk(path.join(ROOT, "Info_material")).filter((p) => p.endsWith(".md"))) {
        const alt = fs.readFileSync(md, "utf8");
        const neuText = alt.replace(/([^\s()\[\]<>"']+?)\.png\b/gi, (m, vor) => {
            const name = decodeURIComponent(vor.split("/").pop().replace(/%(?![0-9A-F]{2})/gi, "%25")) + ".png";
            return umbenannt.has(name) ? `${vor}.webp` : m;
        });
        if (neuText !== alt) { fs.writeFileSync(md, neuText); dateien++; }
    }
    console.log(`${dateien} Markdown-Dateien mit umgeschriebenen Bildverweisen`);
}
if (fehler) process.exit(1);
