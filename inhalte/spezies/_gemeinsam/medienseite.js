// Medienseite einer Spezies: gemeinsame Vorlage für alle Spezies (Schallplatte, Liedtexte, Videoschiene, Bilderstapel).
// Aufruf in <Spezies>/…/medien.js:  import daten from "./medien-daten.js"; medienseiteZeigen(daten);
// Markup und Daten je Spezies schreibt scripts/spezies/medienseite-einbauen.mjs, Farben stehen in deren medien.css.
// Bausteine: GSAP 3.15.1 (alle Bewegungen, lokal unter vendor/, von der Seite vorher geladen)
//   Schallplatte und Tonarm: übernommen aus plattenspieler.js
//   Bilderstapel und Texttabelle: nach React Bits „BounceCards“ und „AnimatedList“ (https://reactbits.dev), hier ohne React
//   Fließender Hintergrund: React Bits „Grainient“ (MIT + Commons Clause, © David Haz), auf reines WebGL übertragen
//   Gebogene Videoschiene, Liedtext am Plattenrand und altes Notizblatt: eigens gebaut
import { bewegungReduziert } from "../../../Men%C3%BCs/adapter/aporia-bewegung.js";

const { gsap } = window;
let wurzel, ebene;
const $ = (name) => wurzel.querySelector(`[data-ms="${name}"]`) ?? ebene.querySelector(`[data-ms="${name}"]`);
const NS = "http://www.w3.org/2000/svg";
const zeitlang = (s) => bewegungReduziert.matches ? 0 : s;
const klemme = (v, a, b) => Math.min(b, Math.max(a, v));
const misch = (a, b, t) => a + (b - a) * t;
const minuten = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, "0")}`;
const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
const svg = (tag, werte = {}, ...kinder) => { const e = document.createElementNS(NS, tag); for (const k in werte) e.setAttribute(k, werte[k]); e.append(...kinder); return e; };
const ZEICHEN = { zurueck: "M6 5h2v14H6zM19 5v14L9 12z", play: "M8 4v16l13-8z", pause: "M6 4h4v16H6zM14 4h4v16h-4z", weiter: "M16 5h2v14h-2zM5 5v14l10-7z", stopp: "M6 6h12v12H6z",
  laut: "M3 9v6h4l5 5V4L7 9zM16.5 12A4.5 4.5 0 0 0 14 7.97v8.05A4.47 4.47 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z", stumm: "M3 9v6h4l5 5V4L7 9zM21.5 9.9 20.1 8.5 18 10.6 15.9 8.5 14.5 9.9 16.6 12 14.5 14.1 15.9 15.5 18 13.4 20.1 15.5 21.5 14.1 19.4 12z",
  kleiner: "M5 16h3v3h2v-5H5zM8 8H5v2h5V5H8zM14 19h2v-3h3v-2h-5zM16 8V5h-2v5h5V8z" };
const zeichen = (name) => svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d: ZEICHEN[name] }));
const taste = (name, titel, klasse, tun) => {
  const b = el("button", `taste ${klasse}`);
  b.type = "button"; b.append(zeichen(name)); b.setAttribute("aria-label", titel); b.title = titel;
  b.setze = (n, t) => { b.querySelector("path").setAttribute("d", ZEICHEN[n]); b.setAttribute("aria-label", t); b.title = t; };
  b.addEventListener("click", tun);
  return b;
};
const wort = (text, tun) => { const b = el("button", "wort", text); b.type = "button"; b.addEventListener("click", tun); return b; };

export function medienseiteZeigen(spezies) {
wurzel = document.querySelector(".ms-seite");
// Solange die Seite noch aufgebaut wird, hat die Vorlage keine Breite. Gezeichnet wird, sobald sie eine hat.
if (!wurzel.clientWidth) {
  const warten = new ResizeObserver(() => { if (wurzel.clientWidth) { warten.disconnect(); medienseiteZeigen(spezies); } });
  return warten.observe(wurzel);
}
ebene = document.querySelector(".ms-ebene");
document.body.append(ebene);   // Vollbild und Großansicht gehören ans Fenster, nicht in den Seitenrahmen
for (const l of spezies.lieder) for (const t of l.teile ?? []) t.strophen = t.strophen.map((s) => s.map((z) => typeof z === "string" ? { z } : z));   // nur Zeilen mit Zeitmarke stehen als { z, t } in den Daten
const breit = () => wurzel.clientWidth;
const stil = getComputedStyle(wurzel), farben = Object.fromEntries(["feld", "nacht", "tisch"].map((n) => [n, stil.getPropertyValue(`--${n}`).trim()]));

/* ==================== Musik ==================== */
const audio = $("audio"), text = $("text"), platte = $("platte"), buehne = $("buehne"), pult = $("pult");
// Schmal ragt die Platte links aus dem Bild: Dort liegen alle Rillen und ein Streifen vom Etikett im sichtbaren Rand, und der Tonarm steht über dem Text statt davor.
const schmal = () => breit() <= 860;
const AUSSEN = 190, MASSE = {
  breit: { INNEN: 60, ETIKETT: 50, bahn: 36, ARM: { x: 432, y: 52, laenge: 262, ruhe: 232 } },
  schmal: { INNEN: 94, ETIKETT: 84, bahn: 69, ARM: { x: 364, y: 34, laenge: 160, ruhe: 199 } },
};
let { INNEN, ETIKETT, bahn: SCHRIFTBAHN, ARM } = MASSE.breit, warSchmal;
let lied, rillen = [], zeilen = [], teileLage = [], aktiv = -1, folgenAb = 0, drehung, arm = { w: 0 }, armG, start, stelle, zeit, zieht = false;

const punkt = (r, w) => `${(200 + r * Math.sin(w)).toFixed(2)} ${(200 - r * Math.cos(w)).toFixed(2)}`;
function boegen(anteile) {
  const abstand = (AUSSEN - INNEN) / Math.max(1, anteile.length - 1);
  let w = 0;
  return anteile.map((a, i) => {
    const r = AUSSEN - i * abstand, weite = Math.max(.05, a * Math.PI * 1.8), ende = w + weite;
    const d = `M${punkt(r, w)}A${r.toFixed(2)} ${r.toFixed(2)} 0 ${weite > Math.PI ? 1 : 0} 1 ${punkt(r, ende)}`;
    w = ende % (Math.PI * 2);
    return { r, d };
  });
}
function armWinkel(r) {
  const dx = 200 - ARM.x, dy = 200 - ARM.y, d = Math.hypot(dx, dy);
  return (Math.atan2(dy, dx) - Math.acos((d * d + ARM.laenge ** 2 - r * r) / (2 * d * ARM.laenge))) * 180 / Math.PI - 90;
}
const armAuf = (r, dauer) => gsap.to(arm, { w: armWinkel(r), duration: zeitlang(dauer), ease: "power2.inOut", overwrite: true, onUpdate: () => armG.setAttribute("transform", `rotate(${arm.w} ${ARM.x} ${ARM.y})`) });

function platteZeichnen() {
  warSchmal = schmal();
  ({ INNEN, ETIKETT, bahn: SCHRIFTBAHN, ARM } = MASSE[warSchmal ? "schmal" : "breit"]);
  const alle = (lied.teile ?? []).flatMap((t) => t.strophen.flat());
  const laengste = Math.max(1, ...alle.map((z) => z.z.length));
  const bahnen = boegen(lied.src ? lied.pegel : alle.map((z) => z.z.length / laengste));
  const pfade = bahnen.map((b) => svg("path", { d: b.d, class: "rille" }));
  rillen = bahnen.map((b, i) => ({ r: b.r, p: pfade[i] }));
  const schrift = svg("textPath", { href: "#ms-etikettbahn", startOffset: "50%", "text-anchor": "middle" });
  schrift.textContent = lied.titel;
  const dreher = el("div", "dreher"), scheibe = el("div", "scheibe"), armfeld = el("div", "arm");
  dreher.append(svg("svg", { viewBox: "0 0 400 400", "aria-hidden": "true" }, ...pfade,
    svg("circle", { cx: 200, cy: 200, r: ETIKETT, class: "etikett" }),
    svg("path", { id: "ms-etikettbahn", d: `M200 ${200 + SCHRIFTBAHN}A${SCHRIFTBAHN} ${SCHRIFTBAHN} 0 1 1 200.1 ${200 + SCHRIFTBAHN}`, fill: "none" }),
    svg("text", { class: "etikett-schrift" }, schrift), svg("circle", { cx: 200, cy: 200, r: 5, class: "loch" })));
  const { x, y, laenge } = ARM;
  armG = svg("g", {}, svg("path", { d: `M${x} ${y - 34}V${y + laenge - 26}`, class: "rohr" }), svg("rect", { x: x - 10, y: y - 44, width: 20, height: 24, rx: 4, class: "gewicht" }), svg("path", { d: `M${x - 7} ${y + laenge - 32}h14v24l-4 8h-6l-4-8z`, class: "kopfstueck" }));
  armfeld.append(svg("svg", { viewBox: "0 0 400 400", "aria-hidden": "true" }, svg("circle", { cx: x, cy: y, r: 24, class: "sockel" }), armG, svg("circle", { cx: x, cy: y, r: 9, class: "lager" })));
  platte.replaceChildren(scheibe, dreher, el("div", "glanz"), armfeld);
  buehne.classList.toggle("nurtext", !lied.src);
  armAuf(ARM.ruhe, 0);

  drehung?.kill();
  drehung = gsap.to(dreher, { rotation: 360, duration: 4, ease: "none", repeat: -1, paused: true });

  const treffer = (e) => {
    const k = scheibe.getBoundingClientRect(), r = Math.hypot(e.clientX - k.left - k.width / 2, e.clientY - k.top - k.height / 2) / k.width * 400;
    return r < ETIKETT ? "mitte" : rillen.reduce((n, x, i) => Math.abs(x.r - r) < Math.abs(rillen[n].r - r) ? i : n, 0);
  };
  const hell = (i) => rillen.forEach((x, k) => x.p.classList.toggle("aktiv", k === i));
  scheibe.addEventListener("pointermove", (e) => { const t = treffer(e); hell(t); if (!lied.src && t !== "mitte") zeileAn(t, true); });
  scheibe.addEventListener("pointerleave", () => lied.src && hell(-1));
  scheibe.addEventListener("click", (e) => {
    const t = treffer(e);
    if (!lied.src) return t === "mitte" || (folgenAb = 0, zeileAn(t, true));
    if (t === "mitte") return umschalten();
    springe(t / rillen.length * dauer());
  });
}

function textZeichnen() {
  zeilen = []; aktiv = -1;
  const feld = document.createDocumentFragment();
  if (!lied.teile) feld.append(el("p", "ohne", "Zu diesem Lied ist noch kein Text hinterlegt."));
  for (const t of lied.teile ?? []) {
    const h = el("h3", "", t.name);
    if (t.stimme) h.append(el("span", "", t.stimme));
    feld.append(h);
    t.strophen.forEach((s, n) => {
      if (n) feld.append(el("div", "luft"));
      for (const z of s) {
        const i = zeilen.length, e = el(lied.src && z.t != null ? "button" : "p", "zeile", z.z);
        if (e.tagName === "BUTTON") { e.type = "button"; e.addEventListener("click", () => springe(z.t)); }
        if (!lied.src) e.addEventListener("pointerenter", () => zeileAn(i, false));
        zeilen.push({ e, t: z.t });
        feld.append(e);
      }
    });
  }
  text.replaceChildren(feld);
  text.scrollTop = 0;
  textMessen();
}
// Jede Zeile rückt so weit ein, dass sie dem Rand der Platte folgt. Gemessen wird hier, beim Scrollen wird nur noch gerechnet.
let mass = {};
function textMessen() {
  const eng = schmal(), R = platte.offsetWidth / 2;
  buehne.style.setProperty("--oben", `${eng ? R * .3 : Math.max(buehne.clientHeight * .31, buehne.querySelector(".liedkopf").offsetHeight + 28)}px`);
  teileLage = [...text.children].map((e) => ({ e, o: e.offsetTop, h: e.offsetHeight }));
  mass = { eng, R, oben: text.offsetTop - platte.offsetTop, zeile: parseFloat(getComputedStyle(text).lineHeight) };
  textBiegen();
}
function textBiegen() {
  const { eng, R, zeile } = mass, rollt = text.scrollTop, oben = mass.oben - rollt - R;
  $("linien").style.setProperty("--roll", `${rollt % zeile}px`);   // Notizlinien laufen mit
  for (const { e, o, h } of teileLage) {
    const m = o + h / 2 + oben;
    if (Math.abs(m) >= R * 1.6) continue;
    // Schmal brechen viele Zeilen um: Dort zählt die Stelle, die der Plattenmitte am nächsten ist, damit keine Reihe auf die Platte ragt.
    const y = eng ? klemme(0, o + oben, o + h + oben) : m, rand = Math.sqrt(Math.max(0, R * R - y * y));
    e.style.transform = `translateX(${(eng ? R * 1.09 - (R - rand) * .6 : rand + R * .27).toFixed(1)}px)`;
  }
}
text.addEventListener("scroll", textBiegen, { passive: true });
for (const art of ["wheel", "touchmove", "keydown"]) text.addEventListener(art, () => { folgenAb = performance.now() + 4000; gsap.killTweensOf(text); }, { passive: true });

function zeileAn(i, rollen) {
  if (i === aktiv) return;
  zeilen[aktiv]?.e.classList.remove("aktiv");
  aktiv = i;
  const z = zeilen[i];
  if (!z) return;
  z.e.classList.add("aktiv");
  if (!lied.src) rillen.forEach((x, k) => x.p.classList.toggle("aktiv", k === i));
  if (rollen && performance.now() > folgenAb) gsap.to(text, { scrollTop: z.e.offsetTop - text.clientHeight * .36, duration: zeitlang(.6), ease: "power2.out", overwrite: true });
}

const dauer = () => audio.duration || lied.dauer;
const abspielen = () => audio.play().catch((e) => { if (e.name === "NotSupportedError") pult.querySelector(".zeit").textContent = "Datei fehlt"; });
const umschalten = () => audio.paused ? abspielen() : audio.pause();
const springe = (t) => { folgenAb = 0; audio.currentTime = t; abspielen(); };
function stand() {
  if (!lied?.src || !stelle) return;
  const t = audio.currentTime, a = klemme(t / dauer(), 0, 1);
  rillen.forEach((x, k) => x.p.classList.toggle("gespielt", k < a * rillen.length));
  if (!zieht) { stelle.value = a * 1000; stelle.style.setProperty("--stand", `${a * 100}%`); }
  stelle.setAttribute("aria-valuetext", `${minuten(t)} von ${minuten(dauer())}`);
  zeit.textContent = `${minuten(t)} / ${minuten(dauer())}`;
  if (!audio.paused) armAuf(AUSSEN - a * (AUSSEN - INNEN), .5);
  if (t > 0 && zeilen.some((z) => z.t != null)) zeileAn(zeilen.findLastIndex((z) => z.t != null && z.t <= t + .15), true);
}
audio.addEventListener("timeupdate", stand);
audio.addEventListener("loadedmetadata", stand);
audio.addEventListener("play", () => {
  film?.halt();
  start.setze("pause", "Pause");
  if (!bewegungReduziert.matches) { drehung.play(); gsap.fromTo(drehung, { timeScale: .05 }, { timeScale: 1, duration: 1.2, overwrite: true }); }
  stand();
});
audio.addEventListener("pause", () => { const d = drehung; start?.setze("play", "Abspielen"); gsap.to(d, { timeScale: .01, duration: .8, overwrite: true, onComplete: () => d.pause() }); });
audio.addEventListener("ended", () => armAuf(ARM.ruhe, 1));

function pultZeichnen() {
  const reihe = el("div", "tasten"), schritt = (n) => () => liedWaehlen(spezies.lieder[(spezies.lieder.indexOf(lied) + n + spezies.lieder.length) % spezies.lieder.length], false, !audio.paused);
  reihe.append(taste("zurueck", "Vorheriges Lied", "", schritt(-1)));
  if (lied.src) reihe.append(start = taste("play", "Abspielen", "start", umschalten));
  reihe.append(taste("weiter", "Nächstes Lied", "", schritt(1)));
  if (!lied.src) {
    stelle = null;
    return pult.replaceChildren(reihe, el("p", "hinweis", `Von diesem Lied gibt es bisher nur den Text. ${matchMedia("(hover: none)").matches ? "Streich" : "Fahr"} über die Platte: Jede Rille ist eine Zeile.`));
  }
  stelle = el("input", "stelle"); Object.assign(stelle, { type: "range", min: 0, max: 1000, value: 0 }); stelle.setAttribute("aria-label", "Stelle im Lied");
  stelle.addEventListener("input", () => { zieht = true; stelle.style.setProperty("--stand", `${stelle.value / 10}%`); zeit.textContent = `${minuten(stelle.value / 1000 * dauer())} / ${minuten(dauer())}`; });
  stelle.addEventListener("change", () => { zieht = false; folgenAb = 0; audio.currentTime = stelle.value / 1000 * dauer(); stand(); });
  zeit = el("span", "zeit");
  const laut = el("input"), feld = el("label", "", "Lautstärke"); Object.assign(laut, { type: "range", min: 0, max: 100, value: audio.volume * 100 });
  const lautAn = () => { audio.volume = laut.value / 100; laut.style.setProperty("--stand", `${laut.value}%`); };
  laut.addEventListener("input", lautAn); lautAn(); feld.append(laut);
  pult.replaceChildren(reihe, stelle, zeit, feld);
}

/* ---------- Auswahl: Plattenstapel und Texttabelle, gefiltert nach Genre und Suche ---------- */
const kiste = $("kiste"), tabelle = $("tabelle"), gleiter = $("gleiter"), koerper = $("zeilen"), suche = $("suche");
let genre = "", platten = [], blaetter = [], vorne = null, ordnung = { nach: "", ab: false };
const passt = (l) => (!genre || l.genre === genre) && `${l.titel} ${l.genre}`.toLocaleLowerCase("de").includes(suche.value.trim().toLocaleLowerCase("de"));

// Eine bedruckte Platte: Rillen aus dem Tonverlauf des Liedes, Etikett mit Titel, Genre und Bild
let pressungen = 0;
function pressung(l) {
  const b = el("button", "pressung"), id = `ms-druck${++pressungen}`;
  b.type = "button"; b.setAttribute("aria-label", `${l.titel}, ${l.genre}, ${minuten(l.dauer)}`);
  const druck = (bahn, inhalt, groesse, platz) => {
    const p = svg("textPath", { href: `#${id}${bahn}`, startOffset: "50%", "text-anchor": "middle" });
    p.textContent = inhalt;
    return svg("text", { "font-size": Math.min(groesse, platz / (inhalt.length * .5)).toFixed(1) }, p);
  };
  b.append(svg("svg", { viewBox: "0 0 400 400", "aria-hidden": "true" },
    svg("path", { class: "rillen", d: boegen(l.pegel).filter((x) => x.r > 146).map((x) => x.d).join("") }),
    svg("circle", { cx: 200, cy: 200, r: 142, class: "etikett" }),
    svg("path", { id: `${id}o`, d: "M108 246A103 103 0 1 1 292 246", fill: "none" }), svg("path", { id: `${id}u`, d: "M108 283A124 124 0 0 0 292 283", fill: "none" }),
    svg("clipPath", { id: `${id}k` }, svg("circle", { cx: 200, cy: 200, r: 86 })),
    svg("image", { href: l.cover, x: 114, y: 114, width: 172, height: 172, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${id}k)` }),
    druck("o", l.titel, 36, 390), druck("u", l.genre, 25, 170),
    svg("circle", { cx: 200, cy: 200, r: 9, class: "loch" })));
  return b;
}

// Schmal führt der Weg direkt zu Titel, Platte und Text, im Querformat zur Platte. Manche Speziesseiten halten den Platz für die Kopfleiste schon selbst frei.
function zurPlatte() {
  const ziel = !schmal() ? $("musik") : innerHeight < 500 ? platte : buehne;
  if (ziel !== $("musik")) ziel.style.scrollMarginTop = `${Math.max(0, 112 - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0))}px`;
  ziel.scrollIntoView({ behavior: bewegungReduziert.matches ? "auto" : "smooth" });
}
function auswahlZeichnen() {
  genre = ""; suche.value = ""; ordnung = { nach: "", ab: false };
  const namen = [...new Set(spezies.lieder.map((l) => l.genre))].sort((a, b) => a.localeCompare(b, "de"));
  $("genres").replaceChildren(...["", ...namen].map((g) => {
    const b = wort(g || "Alle Genres", () => { genre = g; filtern(); });
    b.dataset.genre = g;
    return b;
  }));
  platten = spezies.lieder.filter((l) => l.src).map((l) => {
    const b = pressung(l);
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) kisteLegen(l); });
    l.raus = false;
    l.knopf = b;
    return l;
  });
  kiste.replaceChildren(...platten.map((l) => l.knopf));
  blaetter = spezies.lieder.filter((l) => !l.src).map((l) => {
    const tr = el("tr"), titel = el("td"), b = el("button", "", l.titel);
    l.zeilen = (l.teile ?? []).flatMap((t) => t.strophen.flat()).length;
    b.type = "button"; b.append(svg("svg", { viewBox: "0 0 24 24", class: "notiz", "aria-hidden": "true" }, svg("path", { d: "M5 2.5h10l4.5 4.5v14.5H5zM15 2.5V7h4.5M8.5 11.5h7.5M8.5 14.7h7.5M8.5 17.9h4.5" })));
    titel.append(b); tr.append(titel, el("td", "", l.genre), el("td", "", l.zeilen));
    tr.addEventListener("click", () => { liedWaehlen(l); zurPlatte(); });   // der Text steht oben neben der Platte
    tr.addEventListener("pointerenter", () => gleiten(l));
    b.addEventListener("focus", () => gleiten(l));
    Object.assign(l, { knopf: b, tr, lage: { y: 0, o: 1 } });
    return l;
  });
  filtern(true);
}
function filtern(sofort) {
  for (const b of $("genres").children) b.setAttribute("aria-pressed", String(b.dataset.genre === genre));
  vorne = null;
  kisteLegen(null, sofort ? 0 : .07);
  tabelleOrdnen(sofort);
}
suche.addEventListener("input", () => filtern());

// Die Platten liegen in einer geraden Reihe übereinander, jede gleich weit nach rechts versetzt, und passen immer alle in die Breite.
// Die gewählte zieht sich gerade nach oben heraus und liegt dann ganz sichtbar davor.
let schritt = 0;
function kisteLegen(wahl, staffel = 0) {
  if (wahl && wahl === vorne) return;
  const da = platten.filter(passt), n = da.length, b = platten[0]?.knopf.offsetWidth || 190, breit = kiste.clientWidth;
  vorne = wahl ?? (da.includes(lied) ? lied : da[0]);
  schritt = Math.min(b * .62, (breit - b * 1.02) / Math.max(1, n - 1));
  for (const l of platten) {
    const i = da.indexOf(l), weg = i < 0, raus = l === vorne, k = l.knopf, wechselt = raus !== l.raus;
    k.tabIndex = weg ? -1 : 0; k.style.pointerEvents = weg ? "none" : "";
    if (!wechselt && wahl) continue;   // beim Durchfahren bewegen sich nur die alte und die neue Platte
    l.raus = raus; l.zug?.kill(); gsap.killTweensOf(k);
    const z = raus ? 200 : n - i;
    const ziel = weg ? { x: 0, y: 60, scale: 1, opacity: 0 }
      : raus ? { x: klemme(i * schritt, b * .07, breit - b * 1.07), y: -b * .5, scale: 1.12, opacity: 1 }
      : { x: i * schritt, y: 0, scale: 1, opacity: 1 };
    if (wechselt && wahl) l.zug = gsap.timeline()
      .to(k, { y: -b * .72, scale: 1, duration: zeitlang(raus ? .24 : .18), ease: "power2.out" })
      .set(k, { zIndex: z })
      .to(k, { ...ziel, duration: zeitlang(.45), ease: "power3.out" });
    else { k.style.zIndex = weg ? 0 : z; gsap.to(k, { ...ziel, duration: zeitlang(.55), delay: zeitlang(weg ? 0 : i * staffel), ease: "power3.out" }); }
  }
  const info = el("span");
  if (vorne) info.append(el("b", "", vorne.titel), `${vorne.genre}, ${minuten(vorne.dauer)}${vorne.teile ? ", mit Text" : ""}`);
  else info.textContent = "In dieser Auswahl gibt es noch keine Aufnahme.";
  $("kistentext").replaceChildren(info);
  if (vorne) { const k = el("button", "auflegen"), l = vorne; k.type = "button"; k.addEventListener("click", () => auflegen(l)); $("kistentext").append(k); regalStand(); }
}
// Auflegen heißt abspielen. Liegt die Platte schon auf, hält derselbe Klick sie an.
const auflegen = (l) => l === lied ? umschalten() : liedWaehlen(l, false, true);
function regalStand() {
  const k = kiste.parentElement.querySelector(".auflegen"), an = vorne === lied && !audio.paused;
  if (k) k.textContent = an ? "Pause" : "Abspielen";
  for (const l of platten) l.knopf.classList.toggle("dreht", l === lied && !audio.paused);
}
audio.addEventListener("play", regalStand);
audio.addEventListener("pause", regalStand);
// Entscheidend ist die Stelle im Stapel, nicht das Element unter dem Zeiger: So springt nichts, wenn die Platte unter der Maus wegfährt.
function platteBei(e) {
  const r = kiste.getBoundingClientRect(), da = platten.filter(passt), b = platten[0]?.knopf.offsetWidth ?? 0, x = e.clientX - r.left;
  if (!da.length || e.clientY < r.bottom - b) return;
  if (x > (da.length - 1) * schritt + b) return;
  return da.find((_, i) => x < i * schritt + b * .92) ?? da.at(-1);
}
let kisteVorher = null, finger = false;
kiste.addEventListener("pointerdown", (e) => { kisteVorher = vorne; finger = e.pointerType !== "mouse"; const l = finger && platteBei(e); if (l) kisteLegen(l); });
kiste.addEventListener("pointermove", (e) => { const l = platteBei(e); if (l) kisteLegen(l); });
kiste.addEventListener("click", (e) => {
  const k = e.target.closest(".pressung"), l = e.detail ? vorne : platten.find((x) => x.knopf === k);
  if (!k || !l || (e.detail && finger && kisteVorher !== vorne)) return;   // Finger: erst herausziehen, beim zweiten Tippen auflegen
  auflegen(l);
});

// Texttabelle: nach React Bits „AnimatedList“. Zeilen gleiten beim Sortieren an ihren neuen Platz,
// der Balken folgt der Maus, und beim Scrollen laufen die Zeilen über einen Bogen wie der Liedtext oben.
function tabelleOrdnen(sofort) {
  const alt = new Map(blaetter.filter((l) => l.tr.isConnected).map((l) => [l, l.tr.offsetTop]));
  const neu = blaetter.filter(passt), { nach, ab } = ordnung;
  if (nach) neu.sort((a, b) => (nach === "zeilen" ? a.zeilen - b.zeilen : a[nach].localeCompare(b[nach], "de")) * (ab ? -1 : 1));
  if (neu.length) koerper.replaceChildren(...neu.map((l) => l.tr));
  else { const tr = el("tr", "leer"), td = el("td", "", "In dieser Auswahl gibt es noch keinen Liedtext."); td.colSpan = 3; tr.append(td); koerper.replaceChildren(tr); }
  for (const b of tabelle.querySelectorAll("th button")) {
    const an = b.dataset.nach === nach;
    b.parentElement.setAttribute("aria-sort", an ? (ab ? "descending" : "ascending") : "none");
  }
  neu.forEach((l, i) => {
    const war = alt.get(l);
    l.lage.y = war == null ? 34 : war - l.tr.offsetTop;
    l.lage.o = war == null ? 0 : 1;
    gsap.to(l.lage, { y: 0, o: 1, duration: zeitlang(sofort ? 0 : .6), delay: zeitlang(sofort ? 0 : Math.min(i, 12) * .035), ease: "power3.out", overwrite: true, onUpdate: tabelleBiegen });
  });
  tabelleBiegen();
  gleiten(null);
}
function tabelleBiegen() {
  const kopf = tabelle.querySelector("thead").offsetHeight, h = (tabelle.clientHeight - kopf) / 2;
  for (const l of blaetter) {
    if (!l.tr.isConnected) continue;
    const t = klemme((l.tr.offsetTop + l.tr.offsetHeight / 2 - tabelle.scrollTop - kopf - h) / h, -1.3, 1.3);
    l.tr.style.transform = `translate(${(t * t * 22).toFixed(1)}px, ${l.lage.y.toFixed(1)}px) scale(${(1 - t * t * .05).toFixed(3)})`;
    // Unter der Kopfzeile löst sich eine Zeile auf, das Papier bleibt frei.
    l.tr.style.opacity = l.lage.o * (1 - .45 * Math.min(1, t ** 4)) * klemme(1 + (l.tr.offsetTop - tabelle.scrollTop - kopf) / (l.tr.offsetHeight * .6), 0, 1);
  }
  $("listenlinien").style.setProperty("--roll", `${tabelle.scrollTop}px`);
}
tabelle.addEventListener("scroll", tabelleBiegen, { passive: true });
tabelle.addEventListener("pointerleave", () => gleiten(null));
function gleiten(l) {
  l ??= blaetter.includes(lied) && lied.tr.isConnected ? lied : null;
  gsap.to(gleiter, { ...(l ? { y: l.tr.offsetTop, height: l.tr.offsetHeight } : {}), opacity: l ? 1 : 0, duration: zeitlang(.32), ease: "power3.out", overwrite: true });
}
for (const b of tabelle.querySelectorAll("th button")) b.addEventListener("click", () => { ordnung = { nach: b.dataset.nach, ab: ordnung.nach === b.dataset.nach && !ordnung.ab }; tabelleOrdnen(); });

function liedWaehlen(neu, sofort, spielen) {
  audio.pause();
  lied = neu;
  for (const l of spezies.lieder) l === lied ? l.knopf.setAttribute("aria-current", "true") : l.knopf.removeAttribute("aria-current");
  lied.src ? audio.src = lied.src : audio.removeAttribute("src");
  vorne = null; kisteLegen(); gleiten(null);
  $("liedtitel").textContent = lied.titel;
  $("liedstil").textContent = lied.stil ? `${lied.genre}. ${lied.stil}` : lied.genre;
  folgenAb = 0;
  platteZeichnen(); pultZeichnen(); textZeichnen(); stand();
  const wechsel = platte.querySelectorAll(".scheibe, .dreher, .glanz");
  gsap.fromTo(wechsel, { xPercent: sofort ? 0 : -45, opacity: 0 }, { xPercent: 0, opacity: 1, duration: zeitlang(.7), ease: "power3.out" });
  gsap.fromTo([$("papier"), text], { x: sofort ? 0 : -70, opacity: 0 }, { x: 0, opacity: 1, duration: zeitlang(.8), ease: "power3.out", clearProps: "transform,opacity" });
  if (!bewegungReduziert.matches) gsap.fromTo(rillen.map((x) => x.p), { strokeDasharray: "0 1300" }, { strokeDasharray: "1300 0", duration: 1.6, ease: "power1.in", stagger: { amount: .6 }, clearProps: "strokeDasharray" });
  if (spielen && lied.src) abspielen();
}

/* ==================== Videos auf der Schiene ==================== */
const schiene = $("schiene"), regie = $("regie");
// Eine Lautstärke für alle Videos, sie bleibt beim Wechsel und im Vollbild gleich.
const ton = { laut: 1, stumm: false, regler: [] };
const leinwandVideos = () => ebene.querySelectorAll("video");
function tonSetzen(neu) {
  Object.assign(ton, neu);
  leinwandVideos().forEach((v) => { v.volume = ton.laut; v.muted = ton.stumm; });
  wurzel.querySelectorAll("video").forEach((v) => { v.volume = ton.laut; v.muted = ton.stumm; });
  const stumm = ton.stumm || !ton.laut;
  for (const { b, r } of ton.regler) { b.setze(stumm ? "stumm" : "laut", stumm ? "Ton an" : "Ton aus"); r.value = stumm ? 0 : ton.laut * 100; r.style.setProperty("--stand", `${r.value}%`); }
}
function tonregler() {
  const feld = el("div", "ton"), r = el("input"), b = taste("laut", "Ton aus", "", () => tonSetzen(ton.laut ? { stumm: !ton.stumm } : { laut: .6, stumm: false }));
  Object.assign(r, { type: "range", min: 0, max: 100 }); r.setAttribute("aria-label", "Lautstärke");
  r.addEventListener("input", () => tonSetzen({ laut: r.value / 100, stumm: false }));
  ton.regler.push({ b, r }); feld.append(b, r);
  return feld;
}
let film;
function filmBauen() {
  const liste = spezies.videos, n = liste.length, BILDER = 12;
  const band = svg("path", { class: "band" }), lochA = svg("path", { class: "lochung" }), lochB = svg("path", { class: "lochung" }), kanteA = svg("path", { class: "kante" }), kanteB = svg("path", { class: "kante" });
  schiene.replaceChildren(svg("svg", { "aria-hidden": "true" }, band, kanteA, kanteB, lochA, lochB));
  const clips = liste.map((v) => {
    const c = el("div", `clip${v.hoch ? " hoch" : ""}`), i = el("img"), f = el("video"), an = el("span", "an");
    i.src = v.poster; i.alt = ""; Object.assign(f, { src: v.src, preload: "metadata", playsInline: true, poster: v.poster });
    an.append(zeichen("play")); c.append(i, f, an); c.title = v.titel;
    schiene.append(c);
    return { c, f, v };
  });
  const einzel = Array.from({ length: BILDER }, () => { const e = el("div", "einzel"); schiene.append(e); return e; });
  const marke = (name) => { const m = el("div", "marke"); m.tabIndex = 0; m.setAttribute("role", "slider"); m.setAttribute("aria-label", name); m.title = name; m.setAttribute("aria-valuemin", 0); schiene.append(m); return m; };
  const ein = marke("Anfang des Ausschnitts"), aus = marke("Ende des Ausschnitts"), kopf = el("div", "kopfmarke");
  schiene.append(kopf);

  const z = { pos: Math.floor((n - 1) / 2) };
  let aktuell = z.pos, von = 0, bis = 1, m = {};
  const vorn = () => clips[aktuell], laenge = () => vorn().f.duration || vorn().v.dauer;

  // Maße der Bahn: flach in der Mitte, zu den Seiten wie eine Halfpipe ansteigend
  function messen() {
    const w = schiene.clientWidth, klein = w < 860;
    const B = Math.min(780, w * (klein ? .8 : .47), innerHeight * .58 * 16 / 9), h = klein ? 46 : 64, A = Math.min(230, w * (klein ? .2 : .135));
    const y0 = B * 9 / 16 + (klein ? 24 : 40) + h, half = w / 2;
    m = { w, B, h, A, y0, half, M: B * (klein ? .42 : .31), S: B * .2 };
    m.x1 = B / 2 + m.M / 2 + B * .1; m.x2 = m.M / 2 + m.S / 2 + B * .07;
    m.y = (x) => y0 - A * Math.abs(x / half) ** 3;
    m.winkel = (x) => Math.atan(-3 * A * x * Math.abs(x) / half ** 3);
    schiene.style.height = `${y0 + h}px`;
    const bahn = (versatz) => { let d = ""; for (let x = -half - 40; x <= half + 40; x += 16) { const a = m.winkel(x); d += `${d ? "L" : "M"}${(half + x - Math.sin(a) * versatz).toFixed(1)} ${(m.y(x) + Math.cos(a) * versatz).toFixed(1)}`; } return d; };
    band.setAttribute("d", bahn(0)); band.style.strokeWidth = h;
    kanteA.setAttribute("d", bahn(-h / 2)); kanteB.setAttribute("d", bahn(h / 2));
    lochA.setAttribute("d", bahn(-h * .37)); lochB.setAttribute("d", bahn(h * .37));
    clips.forEach(({ c }) => { c.style.width = `${B}px`; c.style.height = `${B * 9 / 16}px`; });
    zeichnen();
  }
  const setzen = (e, x, b, h, versatz = 0) => { const a = m.winkel(x); e.style.width = `${b}px`; e.style.height = `${h}px`; e.style.transform = `translate(${m.half + x - b / 2}px, ${m.y(x) + versatz - h / 2}px) rotate(${a}rad)`; };
  const anteilX = (a) => (a - .5) * m.B * .94;

  function zeichnen() {
    clips.forEach(({ c }, i) => {
      const d = i - z.pos, a = Math.abs(d), s = Math.sign(d);
      // Je näher ein Video der Auswahl kommt, desto größer wird es.
      const b = a < 1 ? misch(m.B, m.M, 1 - (1 - a) ** 1.4) : misch(m.M, m.S, Math.min(1, a - 1));
      const x = s * (a < 1 ? a * m.x1 : m.x1 + (a - 1) * m.x2), w = m.winkel(x), ab = m.h / 2 + 12;
      c.style.transform = `translate(${m.half + x - m.B / 2 + Math.sin(w) * ab}px, ${m.y(x) - Math.cos(w) * ab - m.B * 9 / 16}px) rotate(${w}rad) scale(${b / m.B})`;
      c.style.zIndex = 20 - Math.round(a * 2);
      c.style.visibility = Math.abs(x) - b > m.half ? "hidden" : "";
      c.classList.toggle("vorn", a < .5);
    });
    for (const l of [lochA, lochB]) l.style.strokeDashoffset = z.pos * m.x1;
    const da = klemme(1 - Math.abs(z.pos - aktuell) * 4, 0, 1), bb = m.B * .94 / BILDER;
    einzel.forEach((e, i) => { setzen(e, anteilX((i + .5) / BILDER), bb - 3, m.h * .5); e.style.opacity = da ? "" : 0; });
    marken(da);
  }
  function marken(da = 1) {
    setzen(ein, anteilX(von), 34, m.h * 1.02); setzen(aus, anteilX(bis), 34, m.h * 1.02);
    const t = klemme(vorn().f.currentTime / laenge() || 0, 0, 1);
    setzen(kopf, anteilX(t), 20, m.h * 1.24);
    for (const e of [ein, aus, kopf]) e.style.opacity = da;
    einzel.forEach((e, i) => e.classList.toggle("aus", (i + 1) / BILDER <= von + .02 || i / BILDER >= bis - .02));
    [[ein, von], [aus, bis]].forEach(([e, a]) => { e.setAttribute("aria-valuemax", Math.round(laenge())); e.setAttribute("aria-valuenow", (a * laenge()).toFixed(1)); e.setAttribute("aria-valuetext", minuten(a * laenge())); });
  }

  const titel = el("h3"), info = el("p"), uhr = el("span", "zeit"), schnitt = el("span", "schnitt"), tasten = el("div", "tasten"), reihe = el("div", "reihe");
  const spielt = taste("play", "Abspielen", "start", () => umschaltenVideo());
  tasten.append(taste("zurueck", "Vorheriges Video", "", () => geh(aktuell - 1)), spielt, taste("weiter", "Nächstes Video", "", () => geh(aktuell + 1)));
  const ganz = wort("Ganzes Video", () => { von = 0; bis = 1; anzeige(); });
  ton.regler = [];
  const vollbild = wort("Vollbild", () => oeffnen());
  reihe.append(uhr, tasten, tonregler(), vollbild);
  const schnittreihe = el("div", "reihe"); schnittreihe.append(schnitt, ganz);
  regie.replaceChildren(titel, info, reihe, schnittreihe);

  /* Vollbild: dasselbe Video auf eigener Fläche, mit eigenem Menü, das bei Bewegung oder Antippen erscheint */
  const kino = $("kino"), leinwand = el("div", "leinwand"), kTitel = el("p"), kZeit = el("span", "zeit"), kStelle = el("input", "stelle"), oben = el("div", "menue oben"), unten = el("div", "menue unten"), kReihe = el("div", "reihe"), kTon = tonregler();
  let menueUhr, kZieht = false, letzterTipp = 0;
  Object.assign(kStelle, { type: "range", min: 0, max: 1000, value: 0 }); kStelle.setAttribute("aria-label", "Stelle im Video");
  const kSpielt = taste("pause", "Pause", "start", () => umschaltenVideo());
  const kZu = wort("Verkleinern", () => schliessen()); kZu.prepend(zeichen("kleiner"));
  const kTasten = el("div", "tasten");
  kTasten.append(taste("zurueck", "Vorheriges Video", "", () => geh(aktuell - 1)), kSpielt, taste("stopp", "Stopp", "", () => stoppen()), taste("weiter", "Nächstes Video", "", () => geh(aktuell + 1)));
  oben.append(kTitel, kZu); kReihe.append(kTasten, kZeit, kTon, taste("kleiner", "Vollbild verlassen", "ende", () => schliessen())); unten.append(kStelle, kReihe);
  kino.replaceChildren(leinwand, oben, unten);
  function menueZeigen() {
    kino.classList.add("wach");
    clearTimeout(menueUhr);
    menueUhr = setTimeout(() => { if (!vorn().f.paused && !kZieht && !kino.querySelector(".menue :focus-visible")) kino.classList.remove("wach"); }, 2800);
  }
  const holenKino = () => { leinwand.append(vorn().f); kTitel.textContent = vorn().v.titel; };
  const bringen = () => { const { c, f } = vorn(); c.insertBefore(f, c.querySelector(".an")); };
  function oeffnen() {
    const lief = !vorn().f.paused;
    kino.hidden = false; document.documentElement.style.overflow = "hidden";
    holenKino(); kinoStand(); kino.focus({ preventScroll: true });
    kino.requestFullscreen?.().catch(() => {});   // Ohne Vollbildrecht (z. B. iPhone) füllt die Fläche trotzdem das Fenster.
    if (lief) vorn().f.play().catch(() => {}); else umschaltenVideo();
    menueZeigen();
  }
  function schliessen() {
    if (kino.hidden) return;
    const { f } = vorn(), lief = !f.paused;
    bringen(); kino.hidden = true; document.documentElement.style.overflow = "";
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (lief) f.play().catch(() => {});
    vollbild.focus({ preventScroll: true });
  }
  function stoppen() { const { f } = vorn(); f.pause(); f.currentTime = von * laenge(); menueZeigen(); }
  function kinoStand() {
    if (kino.hidden) return;
    const { f } = vorn(), a = klemme(f.currentTime / laenge() || 0, 0, 1);
    kSpielt.setze(...(f.paused ? ["play", "Abspielen"] : ["pause", "Pause"]));
    if (!kZieht) { kStelle.value = a * 1000; kStelle.style.setProperty("--stand", `${a * 100}%`); }
    kZeit.textContent = `${minuten(f.currentTime)} / ${minuten(laenge())}`;
  }
  kStelle.addEventListener("input", () => {
    kZieht = true; const a = kStelle.value / 1000;
    if (a < von || a > bis) { von = 0; bis = 1; }
    kStelle.style.setProperty("--stand", `${a * 100}%`); suche(a); menueZeigen();
  });
  kStelle.addEventListener("change", () => { kZieht = false; menueZeigen(); });
  kino.onpointermove = (e) => { if (e.pointerType === "mouse") menueZeigen(); };
  leinwand.onclick = (e) => {
    if (e.pointerType === "mouse") { umschaltenVideo(); return menueZeigen(); }
    // Finger: einmal tippen zeigt oder versteckt das Menü, doppelt tippen verkleinert
    if (e.timeStamp - letzterTipp < 300) return schliessen();
    letzterTipp = e.timeStamp;
    kino.classList.contains("wach") && !vorn().f.paused ? kino.classList.remove("wach") : menueZeigen();
  };
  leinwand.ondblclick = (e) => { if (e.pointerType !== "touch") schliessen(); };
  kino.onkeydown = (e) => {
    const inTaste = e.target.closest("button"), { f } = vorn();
    menueZeigen();
    if (e.key === "Escape" || e.key === "f") schliessen();
    else if (e.key === " " && !inTaste) umschaltenVideo();
    else if (e.key === "m") tonSetzen({ stumm: !ton.stumm });
    else if (e.target.type === "range") return;
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") f.currentTime = klemme(f.currentTime + (e.key === "ArrowLeft" ? -5 : 5), 0, laenge());
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") tonSetzen({ laut: klemme(ton.laut + (e.key === "ArrowUp" ? .1 : -.1), 0, 1), stumm: false });
    else return;
    e.preventDefault();
  };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) schliessen(); });

  function anzeige() {
    const { f } = vorn(), l = laenge();
    uhr.textContent = `${minuten(f.currentTime)} / ${minuten(l)}`;
    const beschnitten = von > 0 || bis < 1;
    schnitt.textContent = beschnitten ? `Ausschnitt ${minuten(von * l)} bis ${minuten(bis * l)}` : "Zieh an den Griffen, um einen Ausschnitt zu wählen.";
    ganz.hidden = !beschnitten;
    marken(); kinoStand();
  }
  function zeigen() {
    const { v } = vorn();
    titel.textContent = v.titel;
    info.textContent = v.text ?? "";
    einzel.forEach((e, i) => { e.style.backgroundImage = `url("${v.streifen}")`; e.style.backgroundPosition = `${i / (BILDER - 1) * 100}% 0`; });
    anzeige();
  }
  function geh(i, ruck = .9) {
    i = klemme(i, 0, n - 1);
    if (i !== aktuell) {
      const imKino = !kino.hidden, lief = !vorn().f.paused;
      halt(); if (imKino) bringen();
      aktuell = i; von = 0; bis = 1;
      if (imKino) holenKino();
      if (imKino || lief) umschaltenVideo();
      zeigen();
    }
    gsap.to(z, { pos: i, duration: zeitlang(ruck), ease: "power3.out", overwrite: true, onUpdate: zeichnen });
    if (bewegungReduziert.matches) { z.pos = i; zeichnen(); }
  }
  function halt() { clips.forEach(({ f }) => f.pause()); }
  function umschaltenVideo() {
    const { f } = vorn();
    if (!f.paused) return f.pause();
    audio.pause();
    const a = f.currentTime / laenge();
    if (a < von || a >= bis - .01) f.currentTime = von * laenge();
    f.play().catch(() => { info.textContent = "Das Video konnte nicht geladen werden."; });
  }
  clips.forEach(({ c, f }) => {
    f.addEventListener("play", () => { c.classList.add("spielt"); spielt.setze("pause", "Pause"); if (!kino.hidden) menueZeigen(); });
    f.addEventListener("pause", () => { c.classList.remove("spielt"); if (f === vorn().f) { spielt.setze("play", "Abspielen"); kinoStand(); if (!kino.hidden) menueZeigen(); } });
    f.addEventListener("loadedmetadata", () => f === vorn().f && anzeige());
    f.addEventListener("seeked", () => f === vorn().f && anzeige());
    f.addEventListener("ended", () => { if (f === vorn().f && von > 0) { f.currentTime = von * laenge(); f.play(); } });
  });
  const takt = () => {
    const { f } = vorn();
    if (f.paused) return;
    if (bis < 1 && f.currentTime >= bis * laenge()) f.currentTime = von * laenge();
    anzeige();
  };
  gsap.ticker.add(takt);

  // Ziehen: am Film entlang, an den Griffen oder auf den Einzelbildern (Stelle suchen)
  const anteil = (e) => klemme((e.clientX - schiene.getBoundingClientRect().left - m.half) / (m.B * .94) + .5, 0, 1);
  const suche = (a) => { vorn().f.currentTime = klemme(a, von, Math.max(von, bis - .005)) * laenge(); };
  const griff = (g, a) => { const min = Math.min(.5, .5 / laenge()); g === ein ? von = klemme(a, 0, bis - min) : bis = klemme(a, von + min, 1); if (von < .015) von = 0; if (bis > .985) bis = 1; suche(g === ein ? von : bis); anzeige(); };
  let zug = null;
  schiene.onpointerdown = (e) => {
    if (e.button) return;
    const ziel = e.target.closest(".marke, .einzel, .clip");
    zug = { x: e.clientX, pos: z.pos, ziel, art: ziel?.classList[0] ?? "clip", weg: 0, tempo: 0, t: e.timeStamp };
    schiene.setPointerCapture(e.pointerId);
    if (zug.art === "einzel") suche(anteil(e));
  };
  schiene.onpointermove = (e) => {
    if (!zug) return;
    if (zug.art === "marke") return griff(zug.ziel, anteil(e));
    if (zug.art === "einzel") return suche(anteil(e));
    const dx = e.clientX - zug.x;
    if (Math.abs(dx) < 6 && !zug.weg) return;
    schiene.classList.add("zieht");
    const neu = klemme(zug.pos - dx / m.x1, -.35, n - .65);
    zug.tempo = (neu - z.pos) / Math.max(1, e.timeStamp - zug.t); zug.t = e.timeStamp; zug.weg = dx;
    gsap.killTweensOf(z); z.pos = neu; zeichnen();
  };
  schiene.onpointerup = schiene.onpointercancel = (e) => {
    if (!zug) return;
    const { art, ziel, weg, tempo } = zug;
    zug = null; schiene.classList.remove("zieht");
    if (art !== "clip") return;
    if (weg) return geh(Math.round(z.pos + tempo * 180), .6);
    if (!ziel || e.type === "pointercancel") return;
    const i = clips.findIndex((k) => k.c === ziel);
    if (i === aktuell) return umschaltenVideo();
    geh(i);
    if (vorn().f.paused) umschaltenVideo();   // ein Klick genügt: das Video rückt in die Mitte und läuft
  };
  schiene.onkeydown = (e) => {
    const r = { ArrowLeft: -1, ArrowRight: 1 }[e.key], g = e.target.closest(".marke");
    if (g && r) griff(g, (g === ein ? von : bis) + r * .02);
    else if (r) geh(aktuell + r);
    else if (e.key === " " || e.key === "Enter") umschaltenVideo();
    else return;
    e.preventDefault();
  };
  messen(); zeigen(); tonSetzen({});
  return { messen, halt };
}

/* ==================== Bilderstapel ==================== */
// Je Genre ein Stapel. Nur der vordere ordnet sich, langsam und Bild für Bild; alle anderen bleiben durcheinander.
// Ziehen wirft den vorderen Stapel in die Ecke, der nächste kommt in die Mitte.
const tisch = $("tisch"), unterschrift = $("unterschrift"), gross = $("gross");
const AM_RAND = 3, SICHTBAR = 5;   // Stapel je Seite, Bilder je Randstapel: mehr würde nur laden, ohne dass man es sieht
const TEMPO = { flug: .8, warten: .44, takt: .315, legen: 1.12 };   // Sekunden: Wurf, Pause davor, Abstand je Bild, Weg eines Bildes
let stapel;
function stapelBauen() {
  const bilder = spezies.bilder;
  const zufall = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };   // fester Zufall
  const karten = bilder.map((b, i) => { const k = el("div", "karte"), im = el("img"); im.alt = b.titel; im.decoding = "async"; im.draggable = false; k.append(im); k.nr = i; return k; });
  const gruppen = [...new Set(bilder.map((b) => b.genre))].map((name) => {
    const nr = bilder.flatMap((b, i) => b.genre === name ? [i] : []), schild = el("button", "schild", name);
    schild.type = "button"; schild.append(el("span", "", nr.length === 1 ? "1 Bild" : `${nr.length} Bilder`));
    return { name, nr, schild };
  });
  tisch.replaceChildren(...karten, ...gruppen.map((g) => g.schild));
  // Ebenen: Ein Bild wird nur angehoben, wenn es jemand anfasst. Beim Einordnen behält es seine Ebene und gleitet sichtbar aus dem Haufen.
  let oben = 100;
  const heben = (k) => { k.z = ++oben; k.style.zIndex = k.z; };
  karten.forEach((k, i) => { k.z = gruppen[0].nr.includes(i) ? 60 + i : 1 + Math.floor(zufall(i, 3) * 20); k.style.zIndex = k.z; });
  let aktiv = gruppen[0], fokus = -1, fertig = false, begonnen = false, ecke = 0, wurf = 0, m;
  const geordnet = new Set(), rest = gruppen.slice(1), haelfte = Math.ceil(rest.length / 2);
  const seiten = { [1]: rest.slice(0, haelfte), [-1]: rest.slice(haelfte).reverse() };

  function messen() {
    const w = tisch.clientWidth, h = tisch.clientHeight, klein = w < 860, s = klein ? klemme(w * .3, 96, 150) : klemme(w * .145, 120, 215);
    const rand = klein ? 62 : klemme(w * .1, 100, 170);
    m = { w, h, s, klein, rand, bereich: klein ? w : w - rand * 4, mass: klein ? .42 : Math.min(.5, (h / 3 - 66) / 2 / (.86 * s)) };   // drei Stapel samt Schild passen übereinander
    karten.forEach((k, i) => { const r = klemme(bilder[i].b / bilder[i].h, .5, 1.8); k.b = s * Math.sqrt(r); k.h = s / Math.sqrt(r); Object.assign(k.style, { width: `${k.b}px`, height: `${k.h}px`, marginLeft: `${-k.b / 2}px`, marginTop: `${-k.h / 2}px` }); });
    alles(0);
  }
  // Plätze am Rand: unten, oben, dann dazwischen
  const platz = (seite, nr) => !m.klein && seiten[seite].length > 2 ? { x: seite * (m.w / 2 - m.rand), y: [m.h / 3, -m.h / 3, 0][Math.min(nr, 2)] - 33 } : ({ x: seite * (m.w / 2 - m.rand - (nr > 1 ? m.rand * .3 : 0)), y: m.h * (m.klein ? [.31, -.37, -.02] : [.18, -.29, -.05])[Math.min(nr, 2)] });
  const haufen = (i, ort, weite, mass) => { const a = i * 2.4 + zufall(i, 1), r = Math.sqrt(.15 + zufall(i, 4)) * weite; return { x: ort.x + Math.cos(a) * r, y: ort.y + Math.sin(a) * r * .7, rotation: (zufall(i, 2) - .5) * 80, scale: mass }; };
  const platzX = (g, j) => g.nr.length < 2 ? 0 : (j / (g.nr.length - 1) * 2 - 1) * (m.bereich / 2 - m.s * .75);

  // Bilder werden erst geladen, wenn sie zu sehen sind
  let nah = false;
  const laden = (i) => { const im = karten[i].firstChild; if (nah && !im.src) im.src = bilder[i].klein ?? bilder[i].src; };
  const amRandSichtbar = (nr) => nr < (m.klein ? 2 : AM_RAND);
  function lage(i) {
    const g = aktiv, j = g.nr.indexOf(i);
    if (j < 0) {
      for (const seite of [-1, 1]) { const nr = seiten[seite].findIndex((x) => x.nr.includes(i)); if (nr >= 0) return { ...haufen(i, platz(seite, nr), m.s * .2, m.mass), autoAlpha: amRandSichtbar(nr) && seiten[seite][nr].nr.indexOf(i) < SICHTBAR ? 1 : 0 }; }
    }
    if (!geordnet.has(i)) return { autoAlpha: 1, ...(ecke ? haufen(i, platz(ecke, 0), m.s * .3, .7) : haufen(i, { x: 0, y: m.h * .02 }, m.s * .62, 1)) };
    const x = platzX(g, j), t = x / (m.bereich / 2 || 1), d = j - fokus, a = Math.abs(d), rand = m.bereich / 2;
    const p = { x, y: m.h * (.15 * t * t + .03), rotation: t * 11, scale: 1, autoAlpha: 1 };
    if (fokus < 0) return p;
    if (!d) return { autoAlpha: 1, x: klemme(x, -rand + karten[i].b * .7, rand - karten[i].b * .7), y: p.y * .5 - m.h * .05, rotation: 0, scale: Math.min(1.7, m.h * .78 / karten[i].h, m.bereich * .8 / karten[i].b) };
    p.x = klemme(p.x + Math.sign(d) * m.s * .55 / a ** .8, -rand + m.s * .5, rand - m.s * .5);   // Nachbarn weichen aus (React Bits „BounceCards“)
    return p;
  }
  const legen = (i, vars) => { const ort = lage(i); if (ort.autoAlpha) laden(i); gsap.to(karten[i], { ...ort, overwrite: true, ...vars, duration: zeitlang(vars.duration), delay: zeitlang(vars.delay ?? 0) }); };
  function schilder(dauer) {
    for (const g of gruppen) {
      const seite = [-1, 1].find((s) => seiten[s].includes(g)), da = seite && amRandSichtbar(seiten[seite].indexOf(g));
      g.schild.tabIndex = da ? 0 : -1;
      if (da) { const o = platz(seite, seiten[seite].indexOf(g)); gsap.to(g.schild, { x: m.klein ? seite * Math.min(m.w / 2 - m.rand, m.w / 2 - g.schild.offsetWidth / 2) : o.x, y: o.y + m.s * m.mass * .86 + 14, opacity: 1, duration: zeitlang(dauer), overwrite: true }); }
      else gsap.to(g.schild, { opacity: 0, duration: zeitlang(.2), overwrite: true });
      g.schild.style.pointerEvents = da ? "" : "none";
      g.wort.setAttribute("aria-pressed", String(!seite));
    }
  }
  function beschriften() {
    const b = bilder[aktiv.nr[fokus]];
    unterschrift.replaceChildren(b ? b.titel : aktiv.name, el("span", "", b ? b.zusatz ?? aktiv.name : gruppen.length > 1 ? "Zieh den Stapel nach links oder rechts, um ihn wegzuwerfen." : "Zieh die Bilder zur Seite, dann ordnen sie sich neu."));
  }
  function alles(dauer) { karten.forEach((k, i) => legen(i, { duration: dauer, ease: "power3.out" })); schilder(dauer); beschriften(); }
  function neuerFokus(j) { if (!fertig || j === fokus) return; fokus = j; heben(karten[aktiv.nr[j]]); aktiv.nr.forEach((i) => legen(i, { duration: .5, ease: "power3.out" })); beschriften(); }

  // Langsam einordnen: Ein Bild nach dem anderen löst sich aus dem Haufen.
  let uhren = [];
  function ordnen(warten = TEMPO.warten) {
    if (begonnen) return;
    begonnen = true;
    const g = aktiv, takt = Math.min(TEMPO.takt, 3.75 / g.nr.length), diese = ++wurf;
    const spaeter = (s, tun) => uhren.push(setTimeout(() => diese === wurf && tun(), bewegungReduziert.matches ? 0 : s * 1000));
    // Von oben nach unten vom Haufen nehmen
    [...g.nr].sort((a, b) => karten[b].z - karten[a].z).forEach((i, n) => spaeter(warten + n * takt, () => { geordnet.add(i); legen(i, { duration: TEMPO.legen * (.88 + zufall(i, 9) * .24), ease: "power2.inOut" }); }));
    spaeter(warten + g.nr.length * takt + TEMPO.legen * .8, () => { fertig = true; });
  }
  function werfen(richtung, ziel, schwung) {
    uhren.forEach(clearTimeout); uhren = []; wurf++;
    const alt = aktiv, gegen = seiten[-richtung], gleich = seiten[richtung];
    geordnet.clear(); fokus = -1; fertig = begonnen = false; ecke = 0;
    if (ziel) { for (const s of [-1, 1]) { const n = seiten[s].indexOf(ziel); if (n >= 0) seiten[s].splice(n, 1); } aktiv = ziel; }
    else aktiv = gegen.shift() ?? gleich.pop() ?? alt;
    if (aktiv !== alt) gleich.unshift(alt); else ecke = richtung;   // nur ein Genre: dieselben Bilder landen in der Ecke
    if (aktiv !== alt) [...aktiv.nr].sort((a, b) => karten[a].z - karten[b].z).forEach((i) => heben(karten[i]));
    // Aus der Hand geworfen behält der Stapel seinen Schwung, sonst schiebt er sich sanft an und aus.
    const ease = schwung ? "power2.out" : "power2.inOut";
    karten.forEach((k, i) => {
      const fliegt = alt.nr.includes(i) || aktiv.nr.includes(i);
      legen(i, { duration: fliegt ? TEMPO.flug + zufall(i, 5) * .22 : .8, delay: fliegt ? zufall(i, 6) * .12 : 0, ease });
    });
    schilder(.8); beschriften(); ordnen(TEMPO.flug + TEMPO.warten);
  }
  const holen = (g) => werfen(seiten[1].includes(g) ? -1 : 1, g);
  for (const g of gruppen) { g.schild.addEventListener("click", (e) => { if (!e.detail) holen(g); }); g.wort = wort(g.name, () => g === aktiv ? ordnen(.2) : holen(g)); }
  $("gruppen").replaceChildren(...gruppen.map((g) => g.wort));

  /* Maus und Finger */
  const ort = (e) => { const r = tisch.getBoundingClientRect(); return { x: e.clientX - r.left - m.w / 2, y: e.clientY - r.top - m.h / 2 }; };
  const amRand = (p) => { for (const s of [-1, 1]) { const n = seiten[s].findIndex((g, nr) => { if (!amRandSichtbar(nr)) return false; const o = platz(s, nr); return Math.hypot(p.x - o.x, p.y - o.y) < m.s * m.mass * .8; }); if (n >= 0) return seiten[s][n]; } };
  const naechste = (p) => aktiv.nr.reduce((n, _, j) => Math.abs(platzX(aktiv, j) - p.x) < Math.abs(platzX(aktiv, n) - p.x) ? j : n, 0);
  let zug = null, scharf = true, lauer = null, lauerZiel = null;
  const lauerAus = () => { clearTimeout(lauer); lauerZiel = null; };

  tisch.onpointerenter = (e) => { if (e.pointerType === "mouse") ordnen(.26); };
  tisch.onpointerdown = (e) => {
    if (e.button) return;
    lauerAus();
    zug = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, tempo: 0, fokus, karte: e.target.closest(".karte"), schild: gruppen.find((g) => g.schild === e.target.closest(".schild")), start: aktiv.nr.map((i) => +gsap.getProperty(karten[i], "x")) };
    tisch.setPointerCapture(e.pointerId);
  };
  tisch.onpointermove = (e) => {
    const p = ort(e);
    if (zug) {
      const dx = e.clientX - zug.x;
      if (!zug.dx && Math.abs(dx) < 8) return;
      if (!zug.dx) { uhren.forEach(clearTimeout); uhren = []; wurf++; tisch.classList.add("zieht"); }
      zug.tempo = (dx - zug.dx) / Math.max(1, e.timeStamp - zug.t); zug.t = e.timeStamp; zug.dx = dx || .01;
      // Jedes Bild hängt unterschiedlich nach, so wirkt der Stapel lose.
      aktiv.nr.forEach((i, j) => gsap.to(karten[i], { x: zug.start[j] + dx * (.65 + zufall(i, 7) * .5), rotation: lage(i).rotation + dx * (zufall(i, 8) - .35) * .09, duration: zeitlang(.18), overwrite: true }));
      return;
    }
    if (e.pointerType !== "mouse") return;
    // Maus über einem anderen Stapel: kurz verweilen, dann fliegt er in die Mitte. Erst nach dem Verlassen wieder scharf.
    const g = amRand(p);
    tisch.style.cursor = g ? "pointer" : "";
    if (!g) { scharf = true; lauerAus(); if (Math.abs(p.x) < m.bereich / 2) neuerFokus(naechste(p)); }
    else if (scharf && lauerZiel !== g) { lauerAus(); lauerZiel = g; lauer = setTimeout(() => { scharf = false; lauerZiel = null; holen(g); }, 240); }
  };
  tisch.onpointerleave = () => { lauerAus(); scharf = true; };
  tisch.onpointerup = tisch.onpointercancel = (e) => {
    if (!zug) return;
    const z = zug, p = ort(e);
    zug = null; tisch.classList.remove("zieht");
    if (z.dx) {
      const weit = Math.abs(z.dx) > m.w * .1, schnell = Math.abs(z.tempo) > .45 && Math.sign(z.tempo) === Math.sign(z.dx);
      if (e.type === "pointerup" && (weit || schnell)) return werfen(Math.sign(z.dx), null, true);
      aktiv.nr.forEach((i) => legen(i, { duration: .6, ease: "back.out(1.4)" }));
      if (!fertig) { begonnen = false; ordnen(.6); }
      return;
    }
    if (e.type === "pointercancel") return;
    const g = z.schild ?? amRand(p);
    if (g && g !== aktiv) { scharf = false; return holen(g); }
    if (!begonnen) return ordnen(.1);
    if (!fertig) { const j = aktiv.nr.indexOf(z.karte?.nr); if (j >= 0) oeffnen(j); return; }
    const j = z.karte && aktiv.nr.includes(z.karte.nr) && z.karte.nr === aktiv.nr[z.fokus] ? z.fokus : naechste(p);
    j === z.fokus ? oeffnen(j) : neuerFokus(j);
  };
  tisch.onkeydown = (e) => {
    const r = { ArrowLeft: -1, ArrowRight: 1 }[e.key], n = aktiv.nr.length;
    if (e.target !== tisch) return;
    if (r && !begonnen) ordnen(.1);
    else if (r && fertig) { const j = fokus < 0 ? (r > 0 ? 0 : n - 1) : fokus + r; j < 0 || j >= n ? werfen(-r) : neuerFokus(j); }
    else if (e.key === "Enter" && fokus >= 0) oeffnen(fokus);
    else if (!r) return;
    e.preventDefault();
  };
  // Ohne Maus gibt es kein Drüberfahren: dort beginnt das Ordnen, sobald der Tisch gut zu sehen ist.
  const waechter = new IntersectionObserver(([s]) => { if (s.isIntersecting && matchMedia("(hover: none), (pointer: coarse)").matches) ordnen(.9); }, { threshold: .6 });
  waechter.observe(tisch);

  const lader = new IntersectionObserver(([s]) => { if (!s.isIntersecting) return; nah = true; lader.disconnect(); karten.forEach((_, i) => { if (lage(i).autoAlpha) laden(i); }); }, { rootMargin: "700px" });
  lader.observe(tisch);

  let offen = 0;
  const zeigen = () => { const b = bilder[aktiv.nr[offen]], i = gross.querySelector("img"); i.src = b.src; i.alt = b.titel; gross.querySelector("p").textContent = b.titel; };
  const oeffnen = (j) => { offen = j; zeigen(); gross.showModal(); };
  const blaettern = (s) => { offen = (offen + s + aktiv.nr.length) % aktiv.nr.length; zeigen(); neuerFokus(offen); };
  messen();
  return { messen, blaettern };
}
gross.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b?.dataset.schritt) stapel.blaettern(+b.dataset.schritt); else if (b || e.target === gross) gross.close(); });
gross.addEventListener("keydown", (e) => { const r = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (r) stapel.blaettern(r); });

/* ==================== Fließender Hintergrund ==================== */
// Quelle: React Bits – Grainient. Übernommen sind Farbverlauf, Verwirbelung, Seidenglanz und Korn; Maus-Effekte sind weggelassen.
const GRUND_ECKEN = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const GRUND_FARBE = `#version 300 es
precision highp float;
uniform float uAspect, uTime, uScale, uFlow, uSilk, uGrain;
uniform vec3 uRamp[4];
uniform vec2 uSeed;
in vec2 vUv;
out vec4 outColor;
const vec2 DIR = vec2(0.5, 0.866);
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash2(i), f), b = dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), c = dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), d = dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 0.5 + 0.5 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec2 drift(vec2 p, float t) {
  vec2 w1 = vec2(noise(p * 0.85 + vec2(t * 0.11, t * 0.07)), noise(p * 0.85 + vec2(4.1, 1.7) - vec2(t * 0.08, t * 0.12)));
  vec2 w2 = vec2(noise(p * 1.55 + w1 * 1.8 + vec2(1.3, 7.1) + t * 0.05), noise(p * 1.55 + w1 * 1.8 + vec2(6.4, 2.2) - t * 0.06));
  return (w1 - 0.5) * 1.1 + (w2 - 0.5) * 0.55;
}
float coord(vec2 p) { vec2 q = p / uScale + vec2(-DIR.y, DIR.x) * uTime * 0.12; return dot(p + drift(q + uSeed, uTime) * uFlow * uScale, DIR) / (0.5 * uAspect + 0.87) + 0.5; }
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float raw = coord(p), s = fract(raw * 0.75) * 2.0;
  s = clamp(s > 1.0 ? 2.0 - s : s, 0.0, 1.0) * 3.0;
  vec3 farbe = mix(mix(mix(uRamp[0], uRamp[1], smoothstep(0.0, 1.0, s)), uRamp[2], smoothstep(1.0, 2.0, s)), uRamp[3], smoothstep(2.0, 3.0, s));
  vec2 hang = vec2(coord(p + vec2(0.004, 0.0)) - raw, coord(p + vec2(0.0, 0.004)) - raw) / 0.004 * uSilk * 2.2;
  vec3 licht = normalize(vec3(-DIR.y, DIR.x, 1.2));
  farbe *= 1.0 + (dot(normalize(vec3(-hang, 1.0)), licht) - licht.z) * 0.55 * uSilk;
  farbe += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 7.13) - 1.0) * uGrain;
  outColor = vec4(clamp(farbe, 0.0, 1.0), 1.0);
}`;
function grundBauen(abschnitt, verlauf, werte) {
  const flaeche = el("canvas", "grund"), gl = flaeche.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return () => {};   // ohne WebGL bleibt der ruhige CSS-Verlauf stehen
  const p = gl.createProgram();
  for (const [art, text] of [[gl.VERTEX_SHADER, GRUND_ECKEN], [gl.FRAGMENT_SHADER, GRUND_FARBE]]) { const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("Hintergrund:", gl.getProgramInfoLog(p)); return () => {}; }
  gl.useProgram(p);
  const ort = (n) => gl.getUniformLocation(p, n);
  for (const [n, v] of Object.entries(werte)) Array.isArray(v) ? gl.uniform2f(ort(n), ...v) : gl.uniform1f(ort(n), v);
  abschnitt.prepend(flaeche);
  let zeit = 0, zuletzt = 0, sichtbar = false;
  const malen = () => { gl.uniform1f(ort("uTime"), zeit); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const schleife = (t) => {
    if (!sichtbar) return;
    requestAnimationFrame(schleife);
    if (t - zuletzt < 31) return;   // 30 Bilder je Sekunde reichen für die langsame Bewegung
    const laut = audio.paused || !lied?.pegel ? 0 : lied.pegel[Math.floor(audio.currentTime / dauer() * lied.pegel.length)] ?? 0;
    zeit += Math.min(.1, (t - zuletzt) / 1000) * (.55 + laut * 2.2); zuletzt = t;   // Musik bringt den Verlauf in Bewegung
    malen();
  };
  new ResizeObserver(() => {
    const w = abschnitt.offsetWidth, h = abschnitt.offsetHeight, f = Math.min(.6, 1000 / Math.max(w, h));
    flaeche.width = Math.max(1, w * f); flaeche.height = Math.max(1, h * f);
    gl.viewport(0, 0, flaeche.width, flaeche.height); gl.uniform1f(ort("uAspect"), w / h); malen();
  }).observe(abschnitt);
  new IntersectionObserver(([s]) => { const war = sichtbar; sichtbar = s.isIntersecting && !bewegungReduziert.matches; if (sichtbar && !war) requestAnimationFrame(schleife); }).observe(abschnitt);
  return () => { gl.uniform3fv(ort("uRamp"), verlauf(farben).flat()); malen(); };
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mische = (a, b, t) => rgb(a).map((v, i) => misch(v, rgb(b)[i], t));
const kraft = (hex, k) => rgb(hex).map((v) => Math.min(1, v * k));   // heller oder dunkler, ohne grau zu werden
const gruende = [
  grundBauen($("musik"), (f) => [rgb(f.nacht), mische(f.nacht, f.feld, .6), rgb(f.feld), kraft(f.feld, 1.3)], { uScale: 1.1, uFlow: 1.5, uSilk: .8, uGrain: .02, uSeed: [3.2, 1.4] }),
  grundBauen($("bilder"), (f) => [kraft(f.tisch, .88), rgb(f.tisch), mische(f.tisch, "#ffffff", .3), mische(f.tisch, "#ffffff", .62)], { uScale: 1.2, uFlow: 1.4, uSilk: .45, uGrain: .018, uSeed: [8.6, 5.1] }),
];

/* ==================== Start ==================== */
for (const farbe of gruende) farbe();
$("musik").classList.toggle("ohne-platten", !spezies.lieder.some((l) => l.src));
$("musik").classList.toggle("ohne-texte", spezies.lieder.every((l) => l.src));
auswahlZeichnen();
liedWaehlen(spezies.lieder[0], true);
film = spezies.videos.length ? filmBauen() : null;
stapel = stapelBauen();

// Es läuft immer nur ein Ton: Startet anderswo auf der Seite etwas (z. B. im Klangarchiv), hält die Vorlage an und umgekehrt.
document.addEventListener("play", (e) => { for (const m of document.querySelectorAll("audio, video")) if (m !== e.target && !m.paused) m.pause(); }, true);

// Alte Adressen: Musik stand früher im Klangarchiv (#klang-…)
const anker = decodeURIComponent(location.hash.slice(1)), archiv = document.querySelector("[data-klangarchiv]");
if (anker.startsWith("klang-") && (!archiv || archiv.dataset.ohne?.split(" ").includes(anker.slice(6)))) $("musik").scrollIntoView();

let breite = breit();
new ResizeObserver(() => {
  if (schmal() !== warSchmal) { platteZeichnen(); if (!audio.paused && !bewegungReduziert.matches) drehung.play(); stand(); }   // Handy gedreht: Platte und Tonarm im anderen Maß
  textMessen();
  if (breit() === breite) return;
  breite = breit(); film?.messen(); stapel.messen(); vorne = null; kisteLegen(); gleiten(null); tabelleBiegen();
}).observe(wurzel);
document.fonts?.ready.then(() => { textMessen(); gleiten(null); tabelleBiegen(); });
}
