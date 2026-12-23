import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { medienAufteilen } from "./medien-aufteilen.mjs";

test("kopiert den Medienkatalog zu Aporia-Medien und behält ihn auf Aporia", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "aporia-medien-test-"));
    const site = path.join(root, "site");
    const medien = path.join(root, "medien");
    const sounds = path.join(root, "sounds");
    const katalogPfad = path.join(site, "inhalte", "medien", "medien.json");
    const audioPfad = path.join(site, "assets", "audio", "Digitaliden 01.mp3");
    fs.mkdirSync(path.dirname(katalogPfad), { recursive: true });
    fs.mkdirSync(path.dirname(audioPfad), { recursive: true });
    fs.writeFileSync(audioPfad, "audio");
    fs.writeFileSync(katalogPfad, JSON.stringify({
        version: 1,
        media: {
            digitaliden: {
                audio: {
                    musik_kulturelle_musik: {
                        items: [{ title: "Digitaliden 01", src: "../../assets/audio/Digitaliden 01.mp3" }],
                    },
                },
            },
        },
    }));

    try {
        medienAufteilen({
            ziel: site,
            medienZiel: medien,
            basis: "/Aporia/",
            medienBasis: "/Aporia-Medien/",
            zusatz: [{
                kennung: "SOUNDS",
                name: "Sounds-Seite",
                ordner: "_sounds",
                repo: "Aporia_Sounds",
                kurz: "[Sounds] ",
                inhalt: "Audiodateien",
                ziel: sounds,
                basis: "/Aporia_Sounds/",
                nimmt: (p) => p.startsWith("assets/audio/"),
            }],
        });

        assert.equal(fs.existsSync(katalogPfad), true);
        const aporiaKatalog = JSON.parse(fs.readFileSync(katalogPfad, "utf8"));
        const medienKatalogPfad = path.join(medien, "inhalte", "medien", "medien.json");
        const medienKatalog = JSON.parse(fs.readFileSync(medienKatalogPfad, "utf8"));
        const lese = (config) => config.media.digitaliden.audio.musik_kulturelle_musik.items;

        assert.equal(lese(aporiaKatalog)[0].src, "/Aporia_Sounds/assets/audio/Digitaliden%2001.mp3");
        assert.equal(lese(medienKatalog)[0].src, "/Aporia_Sounds/assets/audio/Digitaliden%2001.mp3");
        assert.equal(fs.existsSync(path.join(sounds, "assets", "audio", "Digitaliden 01.mp3")), true);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});

test("nimmt Bilder mit, die nur in medien-daten.js stehen", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "aporia-medien-test-"));
    const site = path.join(root, "site");
    const medien = path.join(root, "medien");
    const ordner = "inhalte/spezies/Gruppe/Probe/Unterseiten/Medien";
    const bild = "assets/bilder/Alle Spezies+Übersicht/Gruppe/Probe/bild eins.webp";
    for (const [datei, inhalt] of [
        [`${ordner}/medien.html`, "<!doctype html><script type=\"module\" src=\"medien.js\"></script>"],
        [`${ordner}/medien-daten.js`, `export default { bilder: [{ src:\n"../../../../../../${encodeURI(bild)}"\n}] };`],
        [bild, "bild"],
        ["inhalte/medien/medien.json", JSON.stringify({ version: 1, media: {} })],
    ]) {
        fs.mkdirSync(path.dirname(path.join(site, datei)), { recursive: true });
        fs.writeFileSync(path.join(site, datei), inhalt);
    }
    try {
        medienAufteilen({ ziel: site, medienZiel: medien, basis: "/Aporia/", medienBasis: "/Aporia-Medien/" });
        assert.equal(fs.existsSync(path.join(medien, bild)), true);
        assert.equal(fs.existsSync(path.join(medien, ordner, "medien-daten.js")), true);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
