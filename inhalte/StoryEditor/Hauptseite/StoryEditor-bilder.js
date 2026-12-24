// Eigene Bilder der Schreibenden. Sie liegen in der Datenbank des Browsers (IndexedDB), weil der Textspeicher zu klein für Bilder ist.
// Im Text steht nur <img data-aporia-bild="Kennung">, die Adresse wird beim Anzeigen eingesetzt.
const NAME = "aporia-story-bilder", LAGER = "bilder", KANTE = 1600;
export const BILD_KENNUNG = /^[a-z0-9-]{6,64}$/i;
const adressen = new Map();
let datenbank;

function oeffnen() {
    datenbank ??= new Promise((ja, nein) => {
        const anfrage = indexedDB.open(NAME, 1);
        anfrage.onupgradeneeded = () => anfrage.result.createObjectStore(LAGER);
        anfrage.onsuccess = () => ja(anfrage.result);
        anfrage.onerror = () => { datenbank = null; nein(anfrage.error); };
    });
    return datenbank;
}
async function zugriff(art, tun) {
    const db = await oeffnen();
    return new Promise((ja, nein) => {
        const vorgang = db.transaction(LAGER, art), anfrage = tun(vorgang.objectStore(LAGER));
        vorgang.oncomplete = () => ja(anfrage.result);
        vorgang.onerror = vorgang.onabort = () => nein(vorgang.error);
    });
}
const lesen = kennung => zugriff("readonly", lager => lager.get(kennung));
const schreiben = (kennung, blob) => zugriff("readwrite", lager => lager.put(blob, kennung));

// Fotos vom Handy sind mehrere MB groß. 1.600 px reichen zum Lesen.
export async function verkleinern(blob) {
    const bild = await createImageBitmap(blob, { imageOrientation: "from-image" });
    const mass = Math.min(1, KANTE / Math.max(bild.width, bild.height));
    if (mass === 1 && blob.size < 400_000) return blob;
    const flaeche = document.createElement("canvas");
    flaeche.width = Math.round(bild.width * mass); flaeche.height = Math.round(bild.height * mass);
    const stift = flaeche.getContext("2d");
    stift.drawImage(bild, 0, 0, flaeche.width, flaeche.height);
    const als = (typ, guete) => new Promise(fertig => flaeche.toBlob(fertig, typ, guete));
    let klein = await als("image/webp", .84);
    if (klein?.type !== "image/webp") {   // Safari schreibt kein WebP
        stift.globalCompositeOperation = "destination-over"; stift.fillStyle = "#fff"; stift.fillRect(0, 0, flaeche.width, flaeche.height);
        klein = await als("image/jpeg", .85);
    }
    return klein && klein.size < blob.size ? klein : blob;
}

export async function bildAblegen(datei) {
    const kennung = `b${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await schreiben(kennung, await verkleinern(datei));
    navigator.storage?.persist?.().catch(() => {});   // bittet den Browser, die Bilder nicht von selbst zu löschen
    return kennung;
}

export async function bilderEinsetzen(wurzel) {
    await Promise.all([...wurzel.querySelectorAll("img[data-aporia-bild]")].map(async bild => {
        const kennung = bild.dataset.aporiaBild;
        try {
            if (!adressen.has(kennung)) {
                const blob = await lesen(kennung);
                if (!blob) return;
                adressen.set(kennung, URL.createObjectURL(blob));
            }
            bild.src = adressen.get(kennung);
        } catch (fehler) { console.warn("Eigenes Bild konnte nicht geladen werden.", fehler); }
    }));
}

export const alsDatenadresse = blob => new Promise((ja, nein) => {
    const leser = new FileReader();
    leser.onload = () => ja(leser.result);
    leser.onerror = () => nein(leser.error);
    leser.readAsDataURL(blob);
});
export async function bildAlsDatenadresse(kennung) {
    const blob = await lesen(kennung);
    return blob ? alsDatenadresse(blob) : "";
}

// Für die Sicherungsdatei: alle Bilder, die im Text (auch in Papierkorb und Versionen) vorkommen
export async function bilderSammeln(text) {
    const kennungen = new Set([...text.matchAll(/data-aporia-bild=\\?"([a-z0-9-]+)/gi)].map(treffer => treffer[1])), bilder = {};
    for (const kennung of kennungen) {
        const adresse = await bildAlsDatenadresse(kennung);
        if (adresse) bilder[kennung] = adresse;
    }
    return bilder;
}
export async function bilderEinlesen(bilder) {
    for (const [kennung, adresse] of Object.entries(bilder ?? {})) {
        const teile = BILD_KENNUNG.test(kennung) && /^data:(image\/(?:png|jpeg|webp|gif|avif));base64,([a-z0-9+/=]+)$/i.exec(adresse);
        if (!teile || await lesen(kennung)) continue;
        await schreiben(kennung, new Blob([Uint8Array.from(atob(teile[2]), z => z.charCodeAt(0))], { type: teile[1] }));
    }
}
