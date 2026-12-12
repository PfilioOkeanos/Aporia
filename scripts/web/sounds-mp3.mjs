// Neue Sounds als MP3 ins Repo · die WAV-Originale bleiben nur lokal (per .gitignore nicht auf GitHub)
// Aufruf: node scripts/web/sounds-mp3.mjs [--probe] [Ordner …]      (Standard: assets/audio)
//
// Warum: Eine WAV hat 60–90 MB. Online reicht eine MP3 mit 96 kbit/s (etwa 2–3 MB je Lied).
//   - verarbeitet nur WAVs, die Git nicht kennt (bereits eingecheckte WAVs bleiben, wie sie sind)
//   - legt <name>.mp3 neben die WAV; eine vorhandene MP3 wird nur ersetzt, wenn die WAV neuer ist
//   - die WAV bleibt liegen: lokal (Live Server) spielen die Seiten weiter die WAV ab
//   - Verweise bleiben auf .wav – webseite-bauen.mjs schreibt sie online auf .mp3 um und nimmt die MP3 von hier
//   --probe: nur auflisten, nichts schreiben
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BITRATE = process.env.SOUNDS_BITRATE ?? "96k";
const args = process.argv.slice(2);
const probe = args.includes("--probe");
const ordner = args.filter((a) => !a.startsWith("--"));
if (!ordner.length) ordner.push("assets/audio");

try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { console.error("ffmpeg fehlt – bitte installieren (z. B. winget install Gyan.FFmpeg)"); process.exit(1); }

const git = (...a) => execFileSync("git", ["-c", "core.quotepath=false", ...a], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
// --ignored: neue WAVs sind per .gitignore ausgeschlossen, sollen hier aber gefunden werden
const neu = [...new Set(ordner.flatMap((o) => [
    ...git("ls-files", "--others", "--exclude-standard", "--", o).split("\n"),
    ...git("ls-files", "--others", "--ignored", "--exclude-standard", "--", o).split("\n"),
]))].filter((r) => /\.wav$/i.test(r)).sort();
console.log(`${neu.length} neue WAV-Dateien${probe ? " (Probelauf)" : ""} · ${BITRATE}`);

let vorher = 0, nachher = 0, fertig = 0, uebersprungen = 0, fehler = 0;
for (const r of neu) {
    const quelle = path.join(ROOT, ...r.split("/"));
    const ziel = quelle.replace(/\.wav$/i, ".mp3");
    const groesse = fs.statSync(quelle).size;
    if (fs.existsSync(ziel) && fs.statSync(ziel).mtimeMs >= fs.statSync(quelle).mtimeMs) { uebersprungen++; continue; }
    vorher += groesse;
    if (probe) { console.log("  " + r); continue; }
    try {
        const tmp = ziel + ".tmp.mp3";
        execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", quelle, "-codec:a", "libmp3lame", "-b:a", BITRATE, tmp]);
        if (!fs.statSync(tmp).size) throw new Error("MP3 leer");
        fs.renameSync(tmp, ziel);
        nachher += fs.statSync(ziel).size;
        fertig++;
        console.log(`  ${(groesse / 1048576).toFixed(0).padStart(4)} MB → ${(fs.statSync(ziel).size / 1048576).toFixed(1).padStart(4)} MB  ${r}`);
    } catch (e) { fehler++; console.warn("FEHLER", r, e.message); }
}
console.log(`${fertig} umgewandelt, ${uebersprungen} schon aktuell · WAV ${(vorher / 1048576).toFixed(0)} MB → MP3 ${(nachher / 1048576).toFixed(1)} MB · ${fehler} Fehler`);
if (fehler) process.exit(1);
