// Lesefassung: eine einzelne HTML-Datei mit allen Kapiteln, Bildern und anklickbaren Zweigen. Sie läuft ohne Internet auf jedem Gerät.
// Ohne JavaScript (z. B. in der Dateivorschau am iPhone) stehen alle Kapitel untereinander, die Zweige springen als Verweise.
import { alsDatenadresse, bildAlsDatenadresse, verkleinern } from "./StoryEditor-bilder.js";

const sicher = wert => String(wert ?? "").replace(/[&<>"']/g, z => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]);

async function kapitelInhalt(html) {
    const seite = new DOMParser().parseFromString(html || "", "text/html").body;
    await Promise.all([...seite.querySelectorAll("img")].map(async bild => {
        try {
            if (bild.dataset.aporiaBild) bild.setAttribute("src", await bildAlsDatenadresse(bild.dataset.aporiaBild));
            else {
                const antwort = await fetch(bild.getAttribute("src"));
                if (antwort.ok) bild.setAttribute("src", await alsDatenadresse(await verkleinern(await antwort.blob())));
            }
        } catch { /* Archivbild gerade nicht erreichbar: Die Adresse bleibt stehen und lädt, sobald Internet da ist. */ }
        if (!bild.getAttribute("src")) bild.replaceWith(`[Bild: ${bild.alt || "fehlt"}]`);
    }));
    seite.querySelectorAll(".aporia-media-note").forEach(notiz => { notiz.style.left = `${Number(notiz.dataset.aporiaX) || 50}%`; notiz.style.top = `${Number(notiz.dataset.aporiaY) || 50}%`; });
    seite.querySelectorAll("[contenteditable]").forEach(teil => teil.removeAttribute("contenteditable"));
    return seite.innerHTML;
}

export async function lesefassung(geschichte) {
    const kapitel = geschichte.chapters, nummer = new Map(kapitel.map((k, i) => [k.id, i]));
    const ziele = new Set(geschichte.decisions.flatMap(e => e.choices.map(w => w.nextChapterId)).filter(Boolean));
    const teile = await Promise.all(kapitel.map(async (k, i) => {
        const fragen = geschichte.decisions.filter(e => e.chapterId === k.id).map(e => {
            const wege = e.choices.map(w => ({ ziel: nummer.get(w.nextChapterId), text: w.text?.trim() })).filter(w => w.text || w.ziel != null);
            return wege.length ? `<nav class="wahl">${e.prompt?.trim() ? `<p>${sicher(e.prompt)}</p>` : ""}${wege.map(w => `<a href="#${w.ziel == null ? "ende" : `k${w.ziel}`}">${sicher(w.text || kapitel[w.ziel].title)}</a>`).join("")}</nav>` : "";
        }).join("");
        // Ohne Frage geht es zum nächsten Kapitel weiter, außer dieses gehört zu einem anderen Zweig.
        const naechstes = kapitel[i + 1];
        const weiter = fragen || (naechstes && !ziele.has(naechstes.id) ? `<nav class="wahl"><a href="#k${i + 1}">Weiter: ${sicher(naechstes.title || `Kapitel ${i + 2}`)}</a></nav>` : `<nav class="wahl"><a href="#ende">Ende</a></nav>`);
        return `<section id="k${i}"><h2>${sicher(k.title || `Kapitel ${i + 1}`)}</h2>${await kapitelInhalt(k.content)}${weiter}</section>`;
    }));
    const titel = sicher(geschichte.title || "Unbenannte Geschichte");
    return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titel}</title>
<style>
:root{color-scheme:light dark;--grund:light-dark(#f6f8f9,#0c151e);--schrift:light-dark(#17212a,#e1e8ed);--weg:light-dark(#176179,#86d8ee);--linie:light-dark(#c3d0d8,#263b4d)}
body{margin:0;background:var(--grund);color:var(--schrift);font:1.15rem/1.75 Georgia,serif;overflow-wrap:break-word}
main{max-width:38rem;margin:auto;padding:2rem 1.25rem 5rem}
h1{font-size:2.2rem;line-height:1.15;font-weight:500}h2,h3,h4,h5,h6{line-height:1.25;font-weight:500}section>h2{font-size:1.6rem;margin-top:2.5rem}
img,video{max-width:100%;height:auto;border-radius:.4rem;display:block;margin:auto}figure{margin:1.6rem 0;text-align:center}figcaption{font-size:.95rem;opacity:.8}
.aporia-media-frame{position:relative;width:fit-content;margin:auto}.aporia-media-note{position:absolute;transform:translate(-50%,-50%);padding:.1rem .4rem;border-radius:.3rem;background:#040c11cc;color:#fff4d2;font-size:.95rem}
blockquote{margin:1.4rem 0;padding-left:1rem;border-left:3px solid var(--weg)}
.wahl{display:grid;gap:.7rem;margin-top:2.5rem;padding-left:1.1rem;border-left:3px solid var(--weg)}.wahl p{margin:0;font-size:1.25rem}
.wahl a,button{display:block;min-height:1.5rem;padding:.7rem 1rem;border:1px solid var(--linie);border-radius:.5rem;color:var(--weg);background:none;font:inherit;line-height:1.35;text-align:left;text-decoration:none;cursor:pointer}
a:focus-visible,button:focus-visible{outline:3px solid var(--weg);outline-offset:2px}
.zurueck{margin-top:1rem;border:0;padding-left:0}[hidden]{display:none!important}
</style></head><body><main><h1>${titel}</h1>
${teile.join("\n")}
<section id="ende"><h2>Ende</h2><nav class="wahl"><a href="#k0">Von vorn lesen</a></nav></section>
<button class="zurueck" hidden>Einen Schritt zurück</button></main>
<script>
const teile=[...document.querySelectorAll("section")],zurueck=document.querySelector(".zurueck"),weg=[teile[0].id];
function zeige(){const an=weg.at(-1);teile.forEach(t=>t.hidden=t.id!==an);document.querySelector("h1").hidden=weg.length>1;zurueck.hidden=weg.length<2;scrollTo(0,0)}
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();const z=a.getAttribute("href").slice(1);if(z==="k0"&&weg.at(-1)==="ende")weg.length=1;else weg.push(z);zeige()}else if(e.target===zurueck){weg.pop();zeige()}});
zeige();
</script></body></html>`;
}
