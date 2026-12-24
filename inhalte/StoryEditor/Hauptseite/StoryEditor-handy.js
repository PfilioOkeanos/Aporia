// StoryEditor am Handy: Das Blatt nimmt die ganze Seite ein, alles andere sitzt in der Leiste am Daumen.
//   Leiste unten:       Geschichten, Schreiben, Zweige, Herunterladen
//   beim Schreiben:     Überschrift, Fett, Kursiv, Liste, Bild, Rückgängig, Wiederholen, Fertig (direkt über der Tastatur)
//   Bild angetippt:     Größe, Hoch, Runter, Bildtext, Löschen
// Daten und Speichern bleiben in StoryEditor.js (werkstatt), der PC-Editor ist davon unberührt.
// Bausteine: Symbole aus Lucide 1.96.0 (ISC, https://lucide.dev), Bögen als <dialog> des Browsers.
import { bildAblegen, bilderEinsetzen } from "./StoryEditor-bilder.js";
import { lesefassung } from "./StoryEditor-lesefassung.js";

const ZEICHEN = {
    buch: "M12 5v16M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z",
    stift: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4",
    zweig: "M15 6a9 9 0 0 0-9 9V3M21 6a3 3 0 1 1-6 0a3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0",
    laden: "M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5",
    einlesen: "M12 3v12M17 8l-5-5-5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
    bild: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 9a2 2 0 1 1-4 0a2 2 0 0 1 4 0M21 15l-3.086-3.086a2 2 0 0 0-2.828 0L6 21",
    titel: "M18 20V4M6 12h12M6 20V4", fett: "M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8", kursiv: "M19 4h-9M14 20H5M15 4L9 20",
    liste: "M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13", zurueck: "M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11", vor: "M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13",
    fertig: "M20 6L9 17l-5-5", plus: "M5 12h14M12 5v14", weg: "M10 11v6M14 11v6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
    hoch: "M5 12l7-7 7 7M12 19V5", runter: "M12 5v14M19 12l-7 7-7-7", groesse: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7", zu: "M18 6L6 18M6 6l12 12", mehr: "M12 12h.01M19 12h.01M5 12h.01",
    kamera: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4zM15 13a3 3 0 1 1-6 0a3 3 0 0 1 6 0",
    ordner: "M6 14l1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
    links: "M15 18l-6-6 6-6", uhr: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2", auge: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0M15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0",
    teilen: "M21 5a3 3 0 1 1-6 0a3 3 0 0 1 6 0M9 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0M21 19a3 3 0 1 1-6 0a3 3 0 0 1 6 0M8.59 13.51l6.83 3.98M15.41 6.51L8.59 10.49"
};
const ABSAETZE = [["p", "Text"], ["h1", "Überschrift groß"], ["h2", "Überschrift mittel"], ["h3", "Überschrift klein"], ["blockquote", "Zitat"]];
const BREITEN = [["180", "klein"], ["280", "mittel"], ["", "groß"]];
const JE_SEITE = 24;

const el = (art, klasse, inhalt) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (inhalt != null) e.append(...[inhalt].flat().filter(teil => teil != null)); return e; };
function zeichen(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), pfad = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); pfad.setAttribute("d", ZEICHEN[name]); svg.append(pfad);
    return svg;
}
// text sichtbar oder (nur Symbol) als Beschriftung für Vorlesehilfen
function knopf(klasse, symbol, text, tun, nurSymbol = false) {
    const b = el("button", klasse, [symbol && zeichen(symbol), nurSymbol ? null : el("span", "", text)]);
    b.type = "button";
    if (nurSymbol) { b.setAttribute("aria-label", text); b.title = text; }
    b.addEventListener("click", tun);
    return b;
}

export function handySteuerung(werkstatt) {
    const { editor, handyView, getStory, getChapter, renderAll, scheduleSave, saveEditorContent, createId, createChapter } = werkstatt;
    const an = () => handyView.matches;
    const kapitelName = kapitel => kapitel?.title?.trim() || "Kapitel ohne Titel";
    const geschichtenName = geschichte => geschichte?.title?.trim() || "Geschichte ohne Titel";
    const flaeche = editor.closest(".story-editor-panel");
    editor.setAttribute("data-ohne-touch-aktiv", "");

    /* ---------- Bögen von unten ---------- */
    let offen = null;
    function bogen(titel, fuellen) {
        offen?.close();
        const d = el("dialog", "sh-bogen"), inhalt = el("div", "sh-inhalt"), kopf = el("h2", "", titel);
        d.setAttribute("aria-label", titel);
        d.append(el("header", "", [kopf, knopf("sh-rund", "zu", "Schließen", () => d.close(), true)]), inhalt);
        d.addEventListener("click", e => { if (e.target === d) d.close(); });
        d.addEventListener("close", () => { d.remove(); if (offen === d) offen = null; weiterZeichnen(); });
        d.neu = () => { const oben = d.scrollTop; inhalt.replaceChildren(); fuellen(inhalt, d); d.scrollTop = oben; };
        d.titel = text => { kopf.textContent = text; };
        document.body.append(d);
        offen = d; d.neu(); d.showModal();
        kopf.tabIndex = -1; kopf.focus({ preventScroll: true });   // sonst springt am Handy sofort die Tastatur auf
        return d;
    }
    // Eine Frage mit Eingabefeld (statt prompt)
    function fragen(titel, wert, knopftext) {
        return new Promise(fertig => {
            const d = el("dialog", "sh-bogen"), feld = el("input"), form = el("form", "sh-inhalt", [el("label", "sh-feld", [el("span", "", titel), feld]), el("div", "sh-paar", [knopf("sh-knopf", null, "Abbrechen", () => d.close()), el("button", "sh-knopf sh-haupt", knopftext)])]);
            let antwort = null;
            feld.value = wert; feld.enterKeyHint = "done";
            form.addEventListener("submit", e => { e.preventDefault(); antwort = feld.value.trim(); d.close(); });
            d.addEventListener("click", e => { if (e.target === d) d.close(); });
            d.addEventListener("close", () => { d.remove(); fertig(antwort); });
            d.append(form); document.body.append(d); d.showModal(); feld.focus(); feld.select();
        });
    }
    const meldung = el("div", "sh-meldung"); meldung.setAttribute("role", "status");
    let meldungZeit = 0;
    function melden(text) {
        (offen?.open ? offen : document.body).append(meldung);   // über dem offenen Bogen, der alles andere verdeckt
        meldung.textContent = text; meldung.classList.add("da");
        clearTimeout(meldungZeit); meldungZeit = setTimeout(() => { meldung.classList.remove("da"); }, 3200);
    }

    /* ---------- Seite: Stand unter dem Titel, Zweige unter dem Text ---------- */
    const stand = el("p", "sh-stand"), weiter = el("section", "sh-weiter");
    weiter.setAttribute("aria-label", "Wie es nach diesem Kapitel weitergeht");
    editor.before(stand); editor.after(weiter);
    const standZeigen = () => { stand.textContent = `${werkstatt.statusLabel.textContent}, ${werkstatt.elements.wordCount.textContent}`; stand.dataset.state = werkstatt.statusLabel.dataset.state ?? ""; };
    for (const ziel of [werkstatt.statusLabel, werkstatt.elements.wordCount]) new MutationObserver(standZeigen).observe(ziel, { childList: true, characterData: true, subtree: true, attributes: true });

    function kapitelOeffnen(id, geschichte = getStory()) {
        werkstatt.state.activeStoryId = geschichte.id; werkstatt.state.activeChapterId = id;
        renderAll(); scheduleSave(); offen?.close();
        scrollTo({ top: 0, behavior: "instant" });
    }
    const fragenVon = kapitel => getStory()?.decisions.filter(frage => frage.chapterId === kapitel?.id) ?? [];
    const zielVon = wahl => getStory().chapters.find(kapitel => kapitel.id === wahl.nextChapterId);
    function weiterZeichnen() {
        weiter.replaceChildren();
        const kapitel = getChapter();
        weiter.hidden = !kapitel;
        if (!kapitel) return;
        const alle = fragenVon(kapitel);
        for (const frage of alle) {
            weiter.append(el("p", "", frage.prompt?.trim() || "Wie geht es weiter?"));
            for (const wahl of frage.choices) {
                const ziel = zielVon(wahl), b = knopf("sh-weg", null, wahl.text?.trim() || "Antwort ohne Text", () => ziel ? kapitelOeffnen(ziel.id) : zweigeBogen());
                b.append(el("small", "", ziel ? `führt zu „${kapitelName(ziel)}“` : "führt zum Ende")); weiter.append(b);
            }
        }
        weiter.append(knopf("sh-text", "zweig", alle.length ? "Zweige bearbeiten" : "Hier verzweigen", () => zweigeBogen(!alle.length)));
    }

    /* ---------- Leiste ---------- */
    const leiste = el("div", "sh-leiste"), wahlzeile = el("div", "sh-wahlzeile");
    leiste.setAttribute("data-ohne-touch-aktiv", "");
    const teil = (klasse, name, ...knoepfe) => { const t = el("div", klasse, knoepfe); t.setAttribute("role", "toolbar"); t.setAttribute("aria-label", name); return t; };
    const reiter = teil("sh-reiter", "StoryEditor",
        knopf("", "buch", "Geschichten", () => geschichtenBogen()), knopf("", "stift", "Schreiben", () => ansEnde()),
        knopf("", "zweig", "Zweige", () => zweigeBogen()), knopf("", "laden", "Herunterladen", () => ladenBogen()));
    const befehl = (name, wert = null) => { editor.focus({ preventScroll: true }); document.execCommand(name, false, wert); if (name.startsWith("insert")) listeOrdnen(); saveEditorContent(); schriftZeigen(); };
    const absatzKnopf = knopf("", "titel", "Überschrift", () => { wahlzeile.hidden = !wahlzeile.hidden; absatzKnopf.setAttribute("aria-expanded", String(!wahlzeile.hidden)); }, true);
    const fettKnopf = knopf("", "fett", "Fett", () => befehl("bold"), true), kursivKnopf = knopf("", "kursiv", "Kursiv", () => befehl("italic"), true), listenKnopf = knopf("", "liste", "Aufzählung", () => befehl("insertUnorderedList"), true);
    const schreiben = teil("sh-schreiben", "Text gestalten", absatzKnopf, fettKnopf, kursivKnopf, listenKnopf,
        knopf("", "bild", "Bild einfügen", () => bildBogen(), true), knopf("", "zurueck", "Rückgängig", () => befehl("undo"), true), knopf("", "vor", "Wiederholen", () => befehl("redo"), true),
        knopf("sh-fertig", "fertig", "Fertig mit Schreiben", () => editor.blur(), true));
    const groesseKnopf = knopf("", "groesse", "Größe", () => bildGroesse());
    const bildteil = teil("sh-reiter sh-bildteil", "Bild bearbeiten", groesseKnopf, knopf("", "hoch", "Hoch", () => bildSchieben(-1)), knopf("", "runter", "Runter", () => bildSchieben(1)),
        knopf("", "stift", "Bildtext", () => bildText()), knopf("", "weg", "Löschen", () => bildLoeschen()));
    for (const [art, name] of ABSAETZE) {
        const b = knopf("", null, name, () => { befehl("formatBlock", `<${art}>`); wahlzeile.hidden = true; absatzKnopf.setAttribute("aria-expanded", "false"); });
        b.dataset.art = art; wahlzeile.append(b);
    }
    wahlzeile.hidden = true;
    // Tippen auf die Leiste darf dem Text weder Schreibmarke noch Tastatur wegnehmen
    for (const art of ["mousedown", "pointerdown"]) leiste.addEventListener(art, e => { if (editor.contains(document.activeElement)) e.preventDefault(); });
    leiste.append(wahlzeile, schreiben, bildteil, reiter);
    document.body.append(leiste);

    let bildwahl = null, stelle = null;
    function leisteZeigen() {
        const schreibt = editor.contains(document.activeElement), tippt = document.activeElement?.matches?.("input:not([type=file]), textarea");
        schreiben.hidden = !schreibt; bildteil.hidden = schreibt || !bildwahl; reiter.hidden = schreibt || !!bildwahl;
        leiste.hidden = !!tippt && !schreibt;
        if (!schreibt) wahlzeile.hidden = true;
        requestAnimationFrame(tastatur);
    }
    function schriftZeigen() {
        const knoten = getSelection().anchorNode, start = knoten?.nodeType === 1 ? knoten : knoten?.parentElement;
        const block = start && editor.contains(start) ? start.closest("h1,h2,h3,h4,h5,h6,blockquote,p") : null, art = block?.closest("blockquote") ? "blockquote" : block?.tagName.toLowerCase() ?? "p";
        for (const b of wahlzeile.children) b.setAttribute("aria-pressed", String(b.dataset.art === art));
        absatzKnopf.classList.toggle("an", /^h\d|blockquote/.test(art));
        for (const [b, name] of [[fettKnopf, "bold"], [kursivKnopf, "italic"], [listenKnopf, "insertUnorderedList"]]) { let ist = false; try { ist = document.queryCommandState(name); } catch { /* ohne Auswahl */ } b.setAttribute("aria-pressed", String(ist)); }
    }
    // Die Leiste sitzt auf der Tastatur (iPhone und Android melden deren Höhe über visualViewport).
    function tastatur() {
        const sicht = visualViewport;
        if (!sicht || sicht.scale > 1.05) return;
        const unten = Math.max(0, innerHeight - sicht.offsetTop - sicht.height);
        document.documentElement.style.setProperty("--sh-tastatur", `${unten}px`);
        document.documentElement.style.setProperty("--sh-sicht", `${sicht.height}px`);
        markeZeigen();
    }
    function markeZeigen() {
        if (!an() || !editor.contains(document.activeElement)) return;
        const wahl = getSelection();
        if (!wahl.rangeCount) return;
        const bereich = wahl.getRangeAt(0);
        let lage = bereich.getClientRects()[0];
        if (!lage) { const k = bereich.startContainer; lage = (k.nodeType === 1 ? k.childNodes[bereich.startOffset] ?? k : k.parentElement); lage = (lage.nodeType === 1 ? lage : lage.parentElement).getBoundingClientRect(); lage = { top: lage.top, bottom: Math.min(lage.bottom, lage.top + 32) }; }
        const grenze = leiste.getBoundingClientRect().top - 16;
        if (lage.bottom > grenze) scrollBy({ top: lage.bottom - grenze, behavior: "instant" });
    }
    visualViewport?.addEventListener("resize", tastatur);
    visualViewport?.addEventListener("scroll", tastatur);

    /* ---------- Schreiben ---------- */
    function markeNach(knoten, ende = false) {
        const bereich = document.createRange(), wahl = getSelection();
        bereich.selectNodeContents(knoten); bereich.collapse(!ende);
        wahl.removeAllRanges(); wahl.addRange(bereich);
    }
    const leererAbsatz = () => el("p", "", el("br"));
    const istSchreibbar = knoten => knoten?.nodeType === 1 && /^(P|H\d|UL|OL|BLOCKQUOTE|DIV)$/.test(knoten.tagName);
    // Hinter Bildern und am Schluss gibt es immer eine Zeile zum Weiterschreiben.
    function ansEnde() {
        if (!getChapter()) return geschichtenBogen();
        if (!istSchreibbar(editor.lastElementChild) || (editor.lastChild !== editor.lastElementChild && editor.lastChild?.textContent.trim())) editor.append(leererAbsatz());
        editor.focus({ preventScroll: true });
        markeNach(editor.lastElementChild, true);
        leisteZeigen(); markeZeigen();
    }
    // Chrome setzt Listen in den Absatz hinein. Dort gehören sie nicht hin, beim Speichern entstünden Leerzeilen.
    function listeOrdnen() {
        const wahl = getSelection(), liste = (wahl.anchorNode?.nodeType === 1 ? wahl.anchorNode : wahl.anchorNode?.parentElement)?.closest("ul,ol");
        if (liste?.parentElement?.tagName !== "P") return;
        const { anchorNode, anchorOffset } = wahl;
        liste.parentElement.replaceWith(liste);
        wahl.collapse(anchorNode, anchorOffset);
    }
    document.execCommand("defaultParagraphSeparator", false, "p");
    editor.addEventListener("focus", () => { if (!an()) return; if (!editor.firstElementChild && !editor.textContent.trim()) { editor.replaceChildren(leererAbsatz()); markeNach(editor.firstChild); } bildAbwaehlen(); });
    document.addEventListener("focusin", leisteZeigen);
    document.addEventListener("focusout", () => setTimeout(leisteZeigen));
    document.addEventListener("selectionchange", () => {
        const wahl = getSelection();
        if (!an() || !wahl.rangeCount || !editor.contains(wahl.anchorNode)) return;
        stelle = wahl.getRangeAt(0).cloneRange();
        if (!schreiben.hidden) { schriftZeigen(); markeZeigen(); }
    });
    editor.addEventListener("input", markeZeigen);
    // Eingefügtes behält Absätze, Überschriften und Betonungen, aber keine fremden Farben und Schriften.
    editor.addEventListener("paste", e => {
        const html = an() && e.clipboardData?.getData("text/html");
        if (!html) return;
        e.preventDefault();
        document.execCommand("insertHTML", false, werkstatt.sanitizeHtml(html));
    });

    /* ---------- Tippen auf das Blatt: Freie Textfelder, Auswahlrahmen und Ziehgriffe gibt es nur mit der Maus ---------- */
    for (const art of ["pointerdown", "contextmenu", "dragstart"]) flaeche.addEventListener(art, e => { if (an() && editor.contains(e.target)) e.stopPropagation(); }, true);
    flaeche.addEventListener("click", e => {
        if (!an() || !editor.contains(e.target)) return;
        e.stopPropagation();
        const figur = e.target.closest("figure");
        if (figur) { if (e.target.closest("video")) { bildWaehlen(figur); return; } e.preventDefault(); bildWaehlen(figur); }
        else if (e.target === editor && (!editor.lastElementChild || e.clientY > editor.lastElementChild.getBoundingClientRect().bottom)) ansEnde();
        else bildAbwaehlen();
    }, true);

    /* ---------- Bilder ---------- */
    function vorbereiten() {
        if (an()) editor.querySelectorAll("figure").forEach(figur => { figur.contentEditable = "false"; });
        bildwahl = null; leisteZeigen(); weiterZeichnen(); standZeigen();
    }
    editor.addEventListener("story:gezeichnet", vorbereiten);
    function bildWaehlen(figur) {
        editor.blur(); getSelection().removeAllRanges();
        bildwahl?.classList.remove("sh-gewaehlt"); bildwahl = figur; figur.classList.add("sh-gewaehlt");
        groesseZeigen(); leisteZeigen();
    }
    function bildAbwaehlen() { bildwahl?.classList.remove("sh-gewaehlt"); bildwahl = null; leisteZeigen(); }
    const bildVon = figur => figur?.querySelector("img, video");
    const breiteVon = figur => { const w = Number(bildVon(figur)?.getAttribute("width")) || 0; return !w || w > 330 ? 2 : w > 230 ? 1 : 0; };
    const groesseZeigen = () => { groesseKnopf.lastElementChild.textContent = `Größe: ${BREITEN[breiteVon(bildwahl)][1]}`; };
    function bildGroesse() {
        const [breite] = BREITEN[(breiteVon(bildwahl) + 1) % 3], bild = bildVon(bildwahl);
        bild.removeAttribute("height"); breite ? bild.setAttribute("width", breite) : bild.removeAttribute("width");
        groesseZeigen(); saveEditorContent();
    }
    function bildSchieben(richtung) {
        const nachbar = richtung < 0 ? bildwahl.previousElementSibling : bildwahl.nextElementSibling;
        if (!nachbar) return melden(richtung < 0 ? "Das Bild steht schon ganz oben." : "Das Bild steht schon ganz unten.");
        richtung < 0 ? nachbar.before(bildwahl) : nachbar.after(bildwahl);
        saveEditorContent(); bildwahl.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    async function bildText() {
        const figur = bildwahl, alt = figur.querySelector("figcaption"), text = await fragen("Text unter dem Bild", alt?.textContent ?? "", "Übernehmen");
        if (text === null) return;
        const zeile = alt ?? el("figcaption");
        zeile.textContent = text; text ? figur.append(zeile) : zeile.remove();
        const bild = figur.querySelector("img"); if (bild && text) bild.alt = text;
        saveEditorContent();
    }
    function bildLoeschen() {
        const figur = bildwahl; bildAbwaehlen(); figur.classList.remove("sh-gewaehlt");
        werkstatt.moveSelectedObjectsToTrash([figur]);
        melden("Bild gelöscht. Es liegt im Papierkorb unter Geschichten.");
    }
    function figurEinfuegen(bild, quelle, text) {
        const figur = el("figure", "", [el("div", "aporia-media-frame", bild), text ? el("figcaption", "", text) : null]);
        figur.firstChild.dataset.aporiaMediaFrame = ""; figur.dataset.aporiaMediaKey = quelle; figur.contentEditable = "false";
        let block = stelle && editor.contains(stelle.startContainer) ? stelle.startContainer : null;
        while (block && block.parentNode !== editor && block !== editor) block = block.parentNode;
        if (block === editor) block = editor.childNodes[stelle.startOffset - 1] ?? null;
        block ? block.after(figur) : editor.append(figur);
        if (block?.nodeType === 1 && /^(P|DIV)$/.test(block.tagName) && !block.textContent.trim() && !block.querySelector("img,video")) block.remove();
        if (!istSchreibbar(figur.nextElementSibling)) figur.after(leererAbsatz());
        markeNach(figur.nextElementSibling); stelle = getSelection().getRangeAt(0).cloneRange();
        saveEditorContent(); offen?.close(); bildWaehlen(figur);
        bild.addEventListener("load", () => figur.scrollIntoView({ block: "center", behavior: "smooth" }), { once: true });
    }
    async function eigenesBild(datei) {
        if (!datei) return;
        melden("Bild wird vorbereitet …");
        try {
            const bild = el("img"); bild.alt = "";
            bild.dataset.aporiaBild = await bildAblegen(datei);
            const huelle = el("div", "", bild); await bilderEinsetzen(huelle);
            figurEinfuegen(bild, "eigenes-bild");
            melden("Bild eingefügt");
        } catch (fehler) {
            console.error("Bild konnte nicht eingefügt werden.", fehler);
            melden(fehler?.name === "QuotaExceededError" ? "Der Speicher ist voll. Lade eine Sicherung herunter und lösche alte Bilder." : "Dieses Bild lässt sich nicht öffnen. Nimm eine JPG-, PNG- oder WebP-Datei.");
        }
    }
    function dateiwahl(symbol, text, erlaubt, tun, kamera) {
        const feld = el("input"); feld.type = "file"; feld.accept = erlaubt; if (kamera) feld.setAttribute("capture", "environment");
        feld.addEventListener("change", () => { const datei = feld.files[0]; feld.value = ""; tun(datei); });
        return el("label", "sh-zeile", [zeichen(symbol), el("span", "", text), feld]);
    }
    function bildBogen() {
        if (!getChapter()) return geschichtenBogen();
        editor.blur();
        bogen("Bild einfügen", inhalt => inhalt.append(
            dateiwahl("bild", "Aus deinen Fotos wählen", "image/*", eigenesBild), dateiwahl("kamera", "Foto aufnehmen", "image/*", eigenesBild, true),
            knopf("sh-zeile", "ordner", "Aus dem APORIA-Archiv", () => archivBogen())));
    }
    const ohneEndung = name => name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim();
    function archivBogen() {
        let weg = [], anzahl = JE_SEITE, suche = "", katalog = null, fehler = false, alleBilder = [];
        const feld = el("input"), ergebnis = el("div", "sh-archiv");
        feld.type = "search"; feld.placeholder = "Bilder suchen"; feld.setAttribute("aria-label", "Bilder im Archiv suchen");
        feld.addEventListener("input", () => { suche = feld.value.trim().toLocaleLowerCase("de"); anzahl = JE_SEITE; zeichnen(); });
        const istBild = datei => /\.(png|jpe?g|webp|gif|avif)$/i.test(datei.name);
        const sammeln = (knoten, pfad) => [...knoten.files.filter(istBild).map(datei => ({ datei, pfad })), ...Object.entries(knoten.children).flatMap(([name, kind]) => sammeln(kind, [...pfad, name]))];
        const d = bogen("APORIA-Archiv", inhalt => inhalt.append(el("div", "sh-suche", feld), ergebnis));
        function zeichnen() {
            ergebnis.replaceChildren();
            if (!katalog) return ergebnis.append(el("p", "sh-hinweis", fehler ? "Das Archiv ist gerade nicht erreichbar. Prüfe deine Internetverbindung und öffne es noch einmal." : "Archiv wird geladen …"));
            const knoten = weg.reduce((k, name) => k.children[name], katalog), treffer = suche ? alleBilder.filter(({ datei, pfad }) => `${datei.name} ${pfad.join(" ")}`.toLocaleLowerCase("de").includes(suche)) : knoten.files.filter(istBild).map(datei => ({ datei, pfad: weg }));
            if (!suche) {
                if (weg.length) ergebnis.append(knopf("sh-zeile", "links", weg.at(-1), () => { weg = weg.slice(0, -1); anzahl = JE_SEITE; zeichnen(); d.scrollTop = 0; }));
                for (const [name, kind] of Object.entries(knoten.children)) if (kind.zahl ??= sammeln(kind, []).length) {
                    const b = knopf("sh-zeile", "ordner", name, () => { weg = [...weg, name]; anzahl = JE_SEITE; zeichnen(); d.scrollTop = 0; });
                    b.append(el("small", "", String(kind.zahl))); ergebnis.append(b);
                }
            }
            const gitter = el("div", "sh-gitter");
            for (const { datei, pfad } of treffer.slice(0, anzahl)) {
                const name = ohneEndung(datei.name), bild = el("img"); bild.loading = "lazy"; bild.decoding = "async"; bild.alt = name; bild.src = datei.url;
                const b = el("button", "", bild); b.type = "button"; b.title = name;
                b.addEventListener("click", () => { const neu = el("img"); neu.src = datei.url; neu.alt = name; figurEinfuegen(neu, ["Bilder", ...pfad, datei.name].join(".")); });
                gitter.append(b);
            }
            if (treffer.length) ergebnis.append(gitter);
            if (treffer.length > anzahl) ergebnis.append(knopf("sh-knopf", null, `Mehr zeigen (${treffer.length - anzahl} weitere)`, () => { anzahl += JE_SEITE; zeichnen(); }));
            if (suche && !treffer.length) ergebnis.append(el("p", "sh-hinweis", "Kein Bild gefunden. Versuch es mit einem kürzeren Wort."));
        }
        zeichnen();
        werkstatt.loadAssetCatalog().then(k => { katalog = k?.roots?.Bilder ?? null; fehler = !katalog; if (katalog) alleBilder = sammeln(katalog, []); zeichnen(); });
    }

    /* ---------- Geschichten und Kapitel ---------- */
    function mitMenue(zeile, menue) {   // Knöpfe zu einer Zeile klappen darunter auf
        const b = knopf("sh-rund", "mehr", "Mehr", () => { menue.hidden = !menue.hidden; b.setAttribute("aria-expanded", String(!menue.hidden)); }, true);
        menue.hidden = true; b.setAttribute("aria-expanded", "false");
        return el("li", "", [el("div", "sh-reihe", [zeile, b]), menue]);
    }
    const zeileMit = (text, klein, aktiv, tun) => { const b = knopf("sh-eintrag", null, text, tun); b.append(el("small", "", klein)); if (aktiv) b.setAttribute("aria-current", "true"); return b; };
    const woerter = html => (werkstatt.contentText(html.replace(/<\/(p|h\d|li|div|blockquote)>/gi, " ")).trim().match(/\S+/g) ?? []).length;
    function kapitelAnlegen(titel) {
        const geschichte = getStory(), kapitel = createChapter(titel || `Kapitel ${geschichte.chapters.length + 1}`);
        geschichte.chapters.push(kapitel);
        return kapitel;
    }
    function geschichtenBogen() {
        const suchfeld = el("input"); suchfeld.type = "search"; suchfeld.placeholder = "In allen Texten suchen"; suchfeld.setAttribute("aria-label", suchfeld.placeholder);
        const listen = el("div"), d = bogen("Geschichten", inhalt => { inhalt.append(el("div", "sh-suche", suchfeld), listen); zeichnen(); });
        suchfeld.addEventListener("input", zeichnen);
        function zeichnen() {
            listen.replaceChildren();
            const { state } = werkstatt, wort = suchfeld.value.trim().toLocaleLowerCase("de");
            if (wort) {
                const treffer = state.stories.flatMap(g => g.chapters.map(k => ({ g, k, text: werkstatt.contentText(k.content) }))).filter(({ g, k, text }) => `${g.title} ${k.title} ${text}`.toLocaleLowerCase("de").includes(wort));
                for (const { g, k, text } of treffer.slice(0, 40)) { const i = text.toLocaleLowerCase("de").indexOf(wort); listen.append(zeileMit(kapitelName(k), i < 0 ? geschichtenName(g) : `… ${text.slice(Math.max(0, i - 25), i + 60)} …`, false, () => kapitelOeffnen(k.id, g))); }
                if (!treffer.length) listen.append(el("p", "sh-hinweis", "Nichts gefunden."));
                return;
            }
            const alle = el("ul", "sh-liste");
            for (const g of state.stories) {
                const aktiv = g.id === state.activeStoryId, punkt = mitMenue(
                    zeileMit(geschichtenName(g), g.chapters.length === 1 ? "1 Kapitel" : `${g.chapters.length} Kapitel`, aktiv, () => { state.activeStoryId = g.id; state.activeChapterId = g.chapters[0]?.id ?? null; renderAll(); scheduleSave(); zeichnen(); }),
                    el("div", "sh-paar", [knopf("sh-knopf", "stift", "Umbenennen", async () => { const t = await fragen("Name der Geschichte", g.title, "Umbenennen"); if (t) { g.title = t; renderAll(); scheduleSave(); zeichnen(); } }),
                        knopf("sh-knopf sh-gefahr", "weg", "Löschen", () => { werkstatt.moveToTrash("story", g, g.title); zeichnen(); melden(`„${geschichtenName(g)}“ liegt im Papierkorb.`); })]));
                if (aktiv) {
                    const kapitel = el("ol", "sh-kapitel");
                    g.chapters.forEach((k, i) => {
                        const schieben = um => { [g.chapters[i], g.chapters[i + um]] = [g.chapters[i + um], g.chapters[i]]; werkstatt.renderChapterList(); scheduleSave(); zeichnen(); };
                        const hoch = knopf("sh-knopf", "hoch", "Hoch", () => schieben(-1)), runter = knopf("sh-knopf", "runter", "Runter", () => schieben(1));
                        hoch.disabled = !i; runter.disabled = i === g.chapters.length - 1;
                        const n = woerter(k.content);
                        kapitel.append(mitMenue(zeileMit(kapitelName(k), n === 1 ? "1 Wort" : `${n} Wörter`, k.id === state.activeChapterId, () => kapitelOeffnen(k.id, g)),
                            el("div", "sh-paar", [hoch, runter, knopf("sh-knopf", "stift", "Umbenennen", async () => { const t = await fragen("Name des Kapitels", k.title, "Umbenennen"); if (t) { k.title = t; renderAll(); scheduleSave(); zeichnen(); } }),
                                knopf("sh-knopf sh-gefahr", "weg", "Löschen", () => { werkstatt.moveToTrash("chapter", k, k.title, g.id); zeichnen(); melden(`„${kapitelName(k)}“ liegt im Papierkorb.`); })])));
                    });
                    punkt.append(kapitel, knopf("sh-text", "plus", "Neues Kapitel", () => { kapitelOeffnen(kapitelAnlegen().id); ansEnde(); }));
                }
                alle.append(punkt);
            }
            listen.append(alle, knopf("sh-knopf sh-haupt", "plus", "Neue Geschichte", async () => {
                const t = await fragen("Wie heißt deine Geschichte?", "", "Anlegen");
                if (t === null) return;
                const g = werkstatt.createStory(t || `Neue Geschichte ${state.stories.length + 1}`); state.stories.push(g); kapitelOeffnen(g.chapters[0].id, g);
            }));
            const fassungen = knopf("sh-zeile", "uhr", "Frühere Fassungen dieses Kapitels", () => { d.close(); werkstatt.openVersions(); });
            const korb = knopf("sh-zeile", "weg", "Papierkorb", () => papierkorbBogen()); korb.append(el("small", "", String(state.trash.length)));
            if (getChapter()) listen.append(fassungen);
            listen.append(korb);
        }
    }
    function papierkorbBogen() {
        const d = bogen("Papierkorb", inhalt => {
            const { state } = werkstatt;
            if (!state.trash.length) return inhalt.append(el("p", "sh-hinweis", "Der Papierkorb ist leer."));
            const arten = { story: "Geschichte", chapter: "Kapitel", media: "Bild" };
            for (const ding of [...state.trash].reverse()) inhalt.append(el("div", "sh-korb", [el("p", "", [ding.title || "Ohne Titel", el("small", "", arten[ding.type] ?? "Text")]), el("div", "sh-paar", [
                knopf("sh-knopf", "zurueck", "Zurückholen", () => { werkstatt.restoreTrashItem(ding); d.neu(); melden("Zurückgeholt"); }),
                knopf("sh-knopf sh-gefahr", "weg", "Endgültig löschen", () => { if (!confirm(`„${ding.title || "Ohne Titel"}“ endgültig löschen? Das lässt sich nicht rückgängig machen.`)) return; state.trash = state.trash.filter(x => x.id !== ding.id); renderAll(); scheduleSave(); d.neu(); })])]));
        });
    }

    /* ---------- Zweige ---------- */
    function zweigeBogen(gleichNeu = false) {
        if (!getChapter()) return geschichtenBogen();
        const geaendert = () => { werkstatt.renderDecisions(); scheduleSave(); };
        const neueFrage = () => { getStory().decisions.push({ id: createId(), chapterId: getChapter().id, prompt: "", choices: [1, 2].map(() => ({ id: createId(), text: "", nextChapterId: "" })) }); geaendert(); };
        if (gleichNeu) neueFrage();
        const d = bogen("Zweige", (inhalt, selbst) => {
            const geschichte = getStory(), kapitel = getChapter(), alle = fragenVon(kapitel);
            selbst.titel(`Zweige nach „${kapitelName(kapitel)}“`);
            if (!alle.length) inhalt.append(el("p", "sh-hinweis", "Stell am Ende dieses Kapitels eine Frage. Jede Antwort führt zu einem anderen Kapitel."));
            for (const frage of alle) {
                const karte = el("section", "sh-frage"), text = el("textarea");
                text.rows = 2; text.value = frage.prompt ?? ""; text.placeholder = "Was tut die Figur jetzt?"; text.addEventListener("input", () => { frage.prompt = text.value; geaendert(); });
                karte.append(el("label", "sh-feld", [el("span", "", "Frage"), text]));
                frage.choices.forEach((wahl, i) => {
                    const antwort = el("input"), ziel = el("select");
                    antwort.value = wahl.text ?? ""; antwort.placeholder = "z. B. Die Tür öffnen"; antwort.enterKeyHint = "done"; antwort.addEventListener("input", () => { wahl.text = antwort.value; geaendert(); });
                    ziel.setAttribute("aria-label", `Antwort ${i + 1} führt zu`);
                    ziel.append(new Option("Ende der Geschichte", ""), ...geschichte.chapters.map(k => new Option(kapitelName(k), k.id)), new Option("＋ Neues Kapitel anlegen", "neu"));
                    ziel.value = geschichte.chapters.some(k => k.id === wahl.nextChapterId) ? wahl.nextChapterId : "";
                    ziel.addEventListener("change", () => {
                        if (ziel.value === "neu") { const neu = kapitelAnlegen(wahl.text?.trim()); wahl.nextChapterId = neu.id; werkstatt.renderChapterList(); melden(`Kapitel „${kapitelName(neu)}“ angelegt`); }
                        else wahl.nextChapterId = ziel.value;
                        geaendert(); d.neu();
                    });
                    karte.append(el("div", "sh-antwort", [
                        el("label", "sh-feld", [el("span", "", `Antwort ${i + 1}`), antwort]), el("label", "sh-feld", [el("span", "", "führt zu"), ziel]),
                        el("div", "sh-paar", [wahl.nextChapterId && zielVon(wahl) ? knopf("sh-text", "stift", "Weiterschreiben", () => { kapitelOeffnen(wahl.nextChapterId); ansEnde(); }) : null,
                            frage.choices.length > 1 ? knopf("sh-text sh-gefahr", "weg", "Entfernen", () => { frage.choices.splice(i, 1); geaendert(); d.neu(); }) : null])]));
                });
                karte.append(el("div", "sh-paar", [knopf("sh-knopf", "plus", "Antwort", () => { frage.choices.push({ id: createId(), text: "", nextChapterId: "" }); geaendert(); d.neu(); }),
                    knopf("sh-knopf sh-gefahr", "weg", "Frage löschen", () => { if (!confirm("Diese Frage mit allen Antworten löschen? Die Kapitel bleiben erhalten.")) return; geschichte.decisions = geschichte.decisions.filter(x => x.id !== frage.id); geaendert(); d.neu(); })]));
                inhalt.append(karte);
            }
            inhalt.append(knopf(`sh-knopf${alle.length ? "" : " sh-haupt"}`, "plus", alle.length ? "Weitere Frage" : "Frage stellen", () => { neueFrage(); d.neu(); }));
            if (geschichte.decisions.length) {
                const karte = el("ol", "sh-karte");
                for (const k of geschichte.chapters) {
                    const b = zeileMit(kapitelName(k), "", k === kapitel, () => { werkstatt.state.activeChapterId = k.id; renderAll(); scheduleSave(); d.neu(); d.scrollTop = 0; }); b.lastChild.remove();
                    const wege = fragenVon(k).flatMap(f => f.choices).map(w => el("li", "", [w.text?.trim() || "Antwort ohne Text", el("small", "", zielVon(w) ? `führt zu „${kapitelName(zielVon(w))}“` : "führt zum Ende")]));
                    karte.append(el("li", "", [b, wege.length ? el("ul", "", wege) : null]));
                }
                inhalt.append(el("h3", "", "Alle Wege der Geschichte"), karte);
            }
        });
    }

    /* ---------- Herunterladen ---------- */
    function ladenBogen() {
        if (editor.contains(document.activeElement)) editor.blur();
        const angebot = (symbol, name, was, tun) => { const b = knopf("sh-zeile sh-angebot", symbol, name, async () => { b.disabled = true; try { await tun(); } catch (fehler) { console.error(fehler); melden("Das hat nicht geklappt. Versuch es noch einmal."); } b.disabled = false; }); b.append(el("small", "", was)); return b; };
        bogen("Herunterladen", inhalt => {
            const geschichte = getStory();
            if (geschichte) {
                const datei = async () => new File([await lesefassung(geschichte)], `${werkstatt.fileName(geschichte)}.html`, { type: "text/html" });
                const geladen = name => melden(`„${name}“ liegt in deinen Downloads.`);
                inhalt.append(el("h3", "", geschichtenName(geschichte)),
                    angebot("laden", "Zum Lesen", "Eine Seite mit Bildern und anklickbaren Zweigen. Öffnet sich auf jedem Gerät, auch ohne Internet.", async () => { const d = await datei(); werkstatt.downloadFile(d.name, d, d.type); geladen(d.name); }),
                    angebot("laden", "Als Text", "Markdown-Datei zum Weiterbearbeiten in anderen Programmen. Eigene Bilder sind nicht dabei.", async () => { werkstatt.exportMarkdown(); geladen(`${werkstatt.fileName(geschichte)}.md`); }),
                    angebot("auge", "Probelesen", "Die Geschichte durchspielen, so wie andere sie lesen.", async () => {
                        const html = await lesefassung(geschichte), rahmen = el("iframe"); rahmen.setAttribute("sandbox", "allow-scripts"); rahmen.title = geschichtenName(geschichte); rahmen.srcdoc = html;
                        bogen("Probelesen", i => i.append(rahmen)).classList.add("sh-lesen");
                    }));
                if (navigator.canShare?.({ files: [new File(["x"], "x.html", { type: "text/html" })] })) inhalt.append(angebot("teilen", "Teilen", "Die Lesefassung direkt an eine andere App schicken.", async () => {
                    try { await navigator.share({ files: [await datei()], title: geschichtenName(geschichte) }); } catch (fehler) { if (fehler.name !== "AbortError") throw fehler; }
                }));
            }
            inhalt.append(el("h3", "", "Alle Geschichten"), el("p", "sh-hinweis", "Deine Geschichten liegen nur in diesem Browser. Lade regelmäßig eine Sicherung herunter, damit nichts verloren geht."),
                angebot("laden", "Sicherung", "Alles in einer Datei: Texte, Kapitel, Zweige und eigene Bilder.", async () => { await werkstatt.exportJson(); melden("„aporia-geschichten.json“ liegt in deinen Downloads."); }),
                dateiwahl("einlesen", "Sicherung oder Markdown einlesen", ".json,.md,.markdown,text/markdown,application/json", async datei => {
                    if (!datei) return;
                    try { await werkstatt.importFile(datei); offen?.close(); melden("Eingelesen. Deine bisherigen Geschichten sind noch da."); }
                    catch (fehler) { console.error(fehler); melden("Diese Datei lässt sich nicht einlesen. Nimm eine Sicherung aus dem StoryEditor oder eine Markdown-Datei."); }
                }));
        });
    }

    handyView.addEventListener("change", () => { offen?.close(); renderAll(); if (!an()) editor.querySelectorAll("figure").forEach(figur => figur.removeAttribute("contenteditable")); });
    vorbereiten(); tastatur();
}
