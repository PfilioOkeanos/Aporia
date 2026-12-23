# Spezies-Baukasten

Erzeugt die Dossierseiten der Spezies aus dem, was im Projekt liegt. Wer Texte, Bilder oder Klänge ergänzt, baut die Seiten einfach neu – es muss nichts von Hand eingetragen werden.

## Befehle

| Befehl | Wirkung |
|---|---|
| `npm run spezies` | alle Spezies aus `spezies.json` mit der Standardvorlage neu bauen |
| `npm run spezies -- Kolonialwesen Elektrozoiden` | nur die genannten Spezies (Ordnernamen) |
| `npm run spezies:pruefen` | prüfen, ob jede Zeile der Info-Dateien auf den Seiten steht |
| `node scripts/spezies/eigene/pyronoiden.mjs` | ausgearbeitete Spezies mit eigener Hauptseite neu bauen (ebenso kryonoiden, floranoiden, symbionten, lithoiden, plasmoiden) |
| `node scripts/spezies/medienseite-einbauen.mjs [Spezies …]` | Gemeinsame Medienvorlage (Schallplatte mit Liedtexten, Videoschiene, Bilderstapel) in die Medienseiten setzen oder auffrischen, ohne Namen für alle 68. Läuft am Ende von `bauen.mjs` von selbst mit; nach einem direkt gestarteten `eigene/*.mjs` einmal von Hand. Neue Bilder, Klänge und Videos kommen aus der Seite bzw. `medien.json`, Liedtexte aus `Info_material/…/Lieder/*.md`. Farben, Schrift, Genres und Zeitmarken je Spezies stehen in `medienseite-angaben.json`, Aussehen und Verhalten in `inhalte/spezies/_gemeinsam/medienseite.css` und `.js`. |
| `node scripts/spezies/eigene/aerothanen.mjs` | Aerothanen mit eigener Marke „Perlmutt & Sturmlicht“ neu bauen: alle 12 Seiten aus Infomaterial und Bildern. Neue Bilder in den passenden Ordner unter `assets/…/Aerothanen/` legen, Vorschau erzeugen (`vorschau/<ordner>/*.jpg`, max. 1.400 px) und das Skript ausführen. Die Seiten sind ein durchgehender Fluss ohne Kästen: eine bildschirmfeste Himmelsebene (`.ae-himmel`, `position: fixed`) blendet beim Lesen zum Bild des Kapitels in Bildschirmmitte über (`data-himmel`); Kapitel bekommen passende Bilder automatisch (Titelwörter, T-/F-Nummern), Bilder zu Zwischenüberschriften stehen als Einschub im Text – kein Werk erscheint zweimal, alle im Bildarchiv der Medienseite. Die Heimatwelt-Seite ist nur eine Zusammenfassung; die vollständigen Heimatwelt- und Sternensystem-Texte stehen im Planetendossier Saelith III. Seiten mit eigenem Design setzen `body[data-eigenes-design]` (keine gemeinsame Kapitel-Gestaltung); das Emblem in der Reiter-Leiste trägt `data-kapitel-aus`. |
| `node scripts/spezies/eigene/humanoide-hauptseite.mjs` | Übersichtsseite der Humanoiden neu bauen (Aufbau nach dem Vorbild der Astralizes-Hauptseite: Bühne mit überblendenden Bildern, klebender Kapitelplan, Kapitelkacheln, Lesefluss ohne Rahmenbilder, Porträt-Bildband mit Großansicht). Vorschauen (`vorschau/<Ordner>/*.jpg`) erzeugt das Skript selbst mit sharp; neue Porträts einfach nach `assets/…/Humanoide/Unterseiten/Medien/` legen. Die Unterseiten nutzen weiter `Hauptseite/Spezies.css`, die Übersicht hat `humanoide-hauptseite.css`. |
| `node scripts/spezies/ergaenzen.mjs` | auf älteren, von Hand gebauten Seiten fehlende Info-Kapitel als Bereich „Aus dem Infomaterial“ einfügen |

## Woher die Inhalte kommen

| Inhalt | Ordner | Verwendung |
|---|---|---|
| Infotexte | `Info_material/Alle_spezies_daten/<Gruppe>/<Spezies>/` | automatisch den Reitern zugeordnet (Ordnernamen wie `Biologie`, `02_Geschichte_Entwicklung/geschichte.md`, `Gameplay`, `Forschung`, `Medien`) |
| Bilder | `assets/bilder/Alle Spezies+Übersicht/<Gruppe>/<Spezies>/` | Gestaltung: je Seite ein Kopfbild und höchstens zwei Einschübe zwischen den Kapiteln, jedes Bild nur einmal (`bildordnerJeReiter` wählt den Ordner je Reiter). **Bildarchiv/Karussell nur auf der Medienseite** (Unterordner = Filterkategorie) – die Medienseiten liegen online im Repo Aporia-Medien, Bildarchive auf anderen Seiten würden die Trennung aushebeln. |
| Klänge | `assets/audio/Alle Spezies+Übersicht/<Gruppe>/<Spezies>/<Kategorie>/` | Eintrag in `inhalte/medien/medien.json` → Klangarchiv auf der Medienseite |
| Videos | `assets/videos/Alle Spezies+Übersicht/<Gruppe>/<Spezies>/` | Eintrag in `medien.json` → Videoplayer |
| Kurzprofil | Karte auf der Übersichtsseite der Gruppe | Untertitel, Steckbriefwerte, Route |

**Unterseite „Technologien“:** Spezies, die Technologien herstellen, bekommen einen zusätzlichen Reiter `Unterseiten/Technologien/technologien.html`, sobald im Infomaterial ein Ordner `Technologien` liegt (sonst entfällt er). Die Standardvorlage erledigt das automatisch; eigene Bauskripte nutzen `TECHNIK_REITER` und `routenSetzen()` aus `standard.mjs` (Beispiel: `eigene/echonoiden.mjs`). Von Hand gebaute Seiten (WaldFeen) haben die Seite in ihrem eigenen Aufbau.

**Sternsystem im Infomaterial:** Ein Ordner `Sternensystem`/`SternenSystem` fließt in die Heimatwelt-Seite der Spezies ein und ist Grundlage für `scripts/planeten/systeme/<name>-system.json`. Bestehende Namen im Archiv haben Vorrang: Doppelte Namen werden zuerst im Infomaterial umbenannt.

Markdown-Regeln: Kapitel mit `##` (oder `###`, wenn `##` nur der Dateititel ist); Nummern wie `3.1` oder Kürzel wie `A01 –` werden zur Kapitelnummer; `**Begriff:** Wert` und `Begriff: Wert` werden zu Steckbriefzeilen.

## Neue Spezies auf die Standardvorlage setzen

In `spezies.json` unter `standard` eine Zeile ergänzen: `{ "gruppe": "…", "ordner": "…" }`. Optional `farbton` (0–360) für die Farbwelt, `quellen` für eine abweichende Zuordnung der Info-Dateien und `forschungszweige` für Verweise ins Forschungsarchiv. Weitere Angaben: `zweitton` (Gegenfarbe), `titelmotiv` (Dateiname des Kopfbilds), `hauptseitenStil` (eigene CSS-Datei im Ordner `hauptseite/` für das Branding der Spezies, z. B. Pyrokariden), `markenStil` (CSS-Datei in `hauptseite/`, die auf allen Seiten der Spezies eingebunden wird – z. B. Kryotharen: Tauchstufen je Reiter), `einleitung` (Titel des Kapitels, aus dem die Einleitung der Hauptseite stammt), `bildordnerJeReiter` (Bildordner je Reiter, `Ordner/.` = nur Bilder direkt in diesem Ordner).

Forschung/Technologien: Bilder mit Code im Dateinamen (`F01`, `T03`) stehen als Bildtafel beim passenden Eintrag, mit Legende (Kategorie, Im Bild – bei Forschungsgeräten das Gerät –, Ort bzw. Bauform, Verweis F ↔ T); jedes Bild einmal je Seite. Fragenprotokolle (`Fragenprotokoll_*.md`) sind Arbeitsgrundlage und kommen nicht auf die Seiten.

## Was der Baukasten schreibt

Seiten (HTML/CSS/JS) und `<spezies>-basis.css/js` der Spezies, fehlende Unterseiten-Routen in `Menüs/adapter/aporia-routes.js`, den Klang-/Videoblock in `medien.json` (nur Blöcke mit `"_baukasten": true`, von Hand gepflegte bleiben unverändert) und auf der Übersichtskarte Link, eigenes Bild und „Offen“-Werte aus dem Steckbrief.

Gemeinsame Bausteine: `inhalte/spezies/_gemeinsam/` (`spezies-standard.css`, `bilder-karussell.*`, `klangarchiv.*`, `medien-player.*`, `galerie-zoom.js`).

## Website online (GitHub Pages)

Die Website ist unter **https://pfiliookeanos.github.io/Aporia/** erreichbar (z. B. am Handy).

- **Zwei Seiten wegen der 1-GB-Grenze:** Die Medienseiten aller Spezies (`…/Medien/medien.html`) samt ihren Bildern sowie `assets/audio` und `assets/videos` werden im Repo **Aporia-Medien** veröffentlicht (https://pfiliookeanos.github.io/Aporia-Medien/). Das erledigt `scripts/web/medien-aufteilen.mjs` beim Bauen automatisch: Es erzeugt `_medien/` neben `_site/` und schreibt seitenübergreifende Verweise auf feste Pfade (`/Aporia/…` ↔ `/Aporia-Medien/…`) um. Lokal ändert sich nichts – alle Dateien bleiben in diesem Repo, die Seiten verweisen weiter relativ. Beide Seiten liegen unter derselben Adresse, Links, Module und Mediendaten funktionieren seitenübergreifend; an den alten Adressen der Medienseiten liegt eine Weiterleitung. Die Action schiebt `_medien/` mit dem Secret `MEDIEN_TOKEN` (Fine-grained Token, „Contents: Read and write“ nur für Aporia-Medien) dorthin. Ohne Aufteilung bauen: `MEDIEN_AUFTEILEN=nein`.
- Bei jedem Push auf `main` baut die GitHub Action `.github/workflows/pages.yml` mit `scripts/web/webseite-bauen.mjs` eine verkleinerte Webfassung (`_site/`) und veröffentlicht sie. Das Repo selbst bleibt unverändert.
- Webfassung: PNG → WebP (max. 1.400 px), große JPG und WebP verkleinert, WAV → MP3; Verweise werden automatisch umgeschrieben. Grenze von GitHub Pages: 1 GB.
- Lokaler Probelauf: `npm install --no-save sharp` und `node scripts/web/webseite-bauen.mjs` (ohne ffmpeg bleiben WAV-Dateien erhalten).
- Online nicht verfügbar: Funktionen des lokalen Servers (z. B. 3D-Modelle hochladen) und die FBX-Modelle aus Git LFS. Suchmaschinen sind über `robots.txt` ausgesperrt.
- Bildpfade in CSS-Variablen (`style="--art:url('…')"`) schreibt das Bauskript online auf feste Pfade ab `/Aporia/` um.

## Handy-Schicht (gilt automatisch für alle Seiten)

Es gibt **eine** Website für PC und Handy. Die Handy-Anpassungen hängen zentral an der Topbar – jede Seite mit `<div data-aporia-topbar></div>` und `Top_bar.js` bekommt sie ohne Zusatzarbeit:

- `Menüs/adapter/aporia-handy.js` – Steuerung: stellt jedes Stylesheet beim Laden um (siehe unten), aktiviert Hover-Effekte per Touch und hält Endlos-Animationen außerhalb des Bildschirms an.
- `Menüs/adapter/aporia-bewegung.js` – Schalter „Animationen“ (Seitenleiste → Darstellung). CSS schreibt weiter `@media (prefers-reduced-motion: reduce) { … }`; das wird automatisch auf den Schalter umgestellt. Die Geräteeinstellung gilt nur beim ersten Besuch als Vorschlag.
  JavaScript fragt **nicht** `matchMedia("(prefers-reduced-motion…)")`, sondern `import { bewegungReduziert } from ".../Menüs/adapter/aporia-bewegung.js"` (gleiche Form: `.matches`, `"change"`).
- **Hover am Handy:** Jede `:hover`-Regel bekommt auf Touch-Geräten eine Zwillingsregel mit `.ist-aktiv`. Ein Element im Inhalt erhält `.ist-aktiv`, wenn es angetippt wird (bis zum nächsten Tippen woanders). Ausnahme setzen: `data-ohne-touch-aktiv`. Am PC testen: `?touch-test` an die Adresse hängen.
- **Hover in JavaScript** (z. B. animierte Logos): `import { istTouch, beobachteMitte } from ".../Menüs/adapter/aporia-handy.js"` – `beobachteMitte(karte, aktiv => …)` meldet am Handy, ob die Karte in der Bildschirmmitte steht.
- Topbar am Handy: eine Zeile mit Menü-Knopf und Klapp-Knopf (▴). Topbar und „zweite Leisten“ (Spezies-Reiter, Saalplan) bleiben beim Scrollen oben; ▴ klappt beide ein, die Lasche ▾ wieder aus (gemerkt). Untermenüs öffnen direkt unter dem Menüpunkt im Pergament-Ton. Wann die Handy-Ansicht gilt, steht in `HANDY_MEDIA` (aporia-handy.js) und gleichlautend in `Top_bar.css`/`Side_bar.css`: schmal, Touch bis 1024 px oder Handy quer.
- Seitenleiste am Handy: offen schiebt sie die Seite daneben zusammen; Wischen nach links schließt sie. `body { overflow-x: clip }` verhindert seitliches Verschieben. Hohe klebende Seitenspalten (Kapitel, Sprungmarken) kleben am Handy nicht (`.aporia-handy-statisch`).
- Spezies-Seiten wechseln über die Reiter-Leiste; Titelzeile „· Hauptreiter“, Blätter-Knöpfe und „Themenbereiche“ entfallen (auch in den Generatoren). Unten baut `Menüs/adapter/aporia-kapitel-weiter.js` (über Top_bar.js) automatisch „← Vorheriges Kapitel · Kapitel n/m · Nächstes Kapitel →“ aus der Reiter-Leiste – Vorbild sind die Planeten-Unterseiten.
- Planetendossier-Hauptseite: „Alle Kapitel“ ist ausgeblendet (bleibt im HTML als Bildquelle der Kapitelseiten); stattdessen „Erstes Kapitel →“ (planetendossier.js).
- Inhalts-Übersichten (`inhalte/Archivansicht.css`): am Handy passt die Szene in die Bildschirmbreite und steht mittig; darüber und darunter erscheint das Szenenbild gespiegelt als Hintergrund. Weitere Seitentyp-Skripte fürs Handy können über die Liste `ERWEITERUNGEN` in aporia-handy.js automatisch geladen werden.
- Prüfen: `node scripts/web/handy-pruefen.mjs` meldet Seiten ohne Topbar, direkte Abfragen von „Bewegung reduzieren“, Skripte, die nur auf Mausbewegung reagieren, und animierte SVGs mit Farbfläche (`feFlood`).
- **Grafikfehler am Handy vermeiden** (weiße, flackernde Kacheln): keine `feFlood`-Leuchtfilter in animierten SVGs (Leuchten per `feGaussianBlur` des Motivs); keine seitenhohen, endlos animierten Hintergrundebenen (`position: absolute; inset: 0` über die ganze Seite) – solche Ebenen `position: fixed` und damit bildschirmgroß anlegen; `backdrop-filter` nicht über endlos animierten Ebenen.
