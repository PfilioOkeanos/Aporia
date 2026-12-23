// Flora & Fauna · Filterkategorien des Artenkatalogs
// Die Dossiers beschreiben Lebensraum und Gruppe frei („Gebirge, windgeschützte Hochlandspalten“, „vogelähnliches Flügeltier“).
// Für die Filter wird daraus die gemeinsame Liste, die auch die Erdarten (flora-fauna.json) benutzen.
// Der genaue Wortlaut bleibt im Steckbrief stehen.

const LEBENSRAEUME = ["Wald", "Regenwald", "Grasland", "Savanne", "Wüste", "Gebirge", "Höhle", "Moor", "Süßwasser", "Küste", "Meer", "Luft", "Boden", "Polargebiet", "Kulturland"];

// Reihenfolge = Reihenfolge der Ausgabe
const RAUM_WORTE = [
    ["Regenwald", /regenwald|regenwäld/],
    ["Wald", /wald|wäld|baum|bäum|krone(?!nloch)|unterholz|gehölz|totholz|laubstreu|stämme|dickicht|hain\b|borke|geäst|astober|astgabel|zweig/],
    ["Höhle", /höhle|grotte|kaverne|unterirdisch|lichtlos|felskammer|tiefenkammer|hohlr[aä]um|lavaröhre|lavatunnel|schacht|stollen|untergrund|tiefengang|gewölbe/],
    ["Moor", /moor|sumpf|sümpf|marsch|torf|morast|feuchtwiese|feuchtgebiet|verlandung/],
    ["Küste", /küste|strand|gezeiten|brandung|bucht|lagune|delta|watt\b|watten|flutkante|flutsaum|mangrove|ästuar|brackwasser|spülsaum|spülschwelle|riff|insel|klippe|tiden|uferplatte|mündung/],
    ["Meer", /meer(?!rettich)|ozean|tiefsee|hydrothermal|pelagi|freiwasser|offenes wasser|seegras|kelp|tang\b|schelf|schwarze raucher|submarin|unterwasser|salzwasser/],
    ["Süßwasser", /süßwasser|fluss|flüss|bach|bäche|(?<![a-zäöüß])see[ns]?(?![a-zäöüß])|seeufer|seerand|seegrund|binnensee|kaltsee|kratersee|bergsee|eissee|binnenmeer|seen(?:rand|ufer|boden|platte)|quell|tümpel|teich|weiher|rinnsal|strom(?:schnelle|ufer|aue)|(?<!ab)wasserfall|wasserfläch|wasserläuf|wasserstell|wasserlinse|altarm|uferzone|uferkante|uferrand|flachufer|uferböschung|(?<![a-zäöüß])ufer|solenbecken|solebecken|solenrinne|solequell|kondensatbecken|wasserbecken|tauwasser|schmelzwasser|becken(?=.*wasser)|flachwasser|stillwasser|kanal|kanäle|rinne[n]?.*(?:wasser|nass|überflut)|gewässer|wasserführend|altwasser|rückwasser|mischwasser|binnenwasser|kaskade|nebenarm|seitenarm|wasserhaut|wasserschicht|wassergefüllt|wasserfilm|wasserlinie|solefilm|kühler sole|fließrinne|überlaufen/],
    ["Polargebiet", /polar|gletscher|eis(?!en|enhalt)(?:unterseite|saum|haut|steg|grenze|bank|bänke|rand|kante|decke|kruste|fläche|spalt|feld|schild|saum|hang|wand|ebene|platte|höhle|riss|kluft|schelf|zone)?\b|dämmerungseis|packeis|permafrost|frostboden|tundra|schnee|firn/],
    ["Wüste", /wüste|düne|trockenbecken|salzfläche|salzpfanne|salzsenke|salzkruste|salzebene|verdunstungs|sandebene|sandmeer|sandfläche|(?:trocken|arid)[a-zäöüß]* (?:sand|ebene|becken|binnen)|steinsteppe|staubebene|sandfeld|salzboden|sandboden|flugsand/],
    ["Savanne", /savanne/],
    ["Grasland", /gras(?!s)|steppe|wiese|weide(?:land|fläche)|prärie|offene ebene|ebene[n]?\b|matten(?:land|flur)|heide|offenland|staudenflur|lichtung/],
    ["Gebirge", /gebirg|\bberg|berg(?:hang|hänge|flanke|wald|kamm|rücken|pass)|hochland|hochfläche|hochebene|hang\b|hänge|felshang|fels|gipfel|grat\b|grate\b|kamm|kämme|klamm|schlucht|canyon|steil|vulkan|lava(?!röhre|tunnel)|basalt|krater|geröll|schutt|schotter|spalte|kluft|klüfte|terrasse|plateau|kante|überhang|vorsprung|vorsprüng|obsidian|gestein|kliff|mineralrücken|riss|fumarol|hügel|tafelberg|kuppe|flanke|schlacke|bims|kalkfug|sickerfug|vertikalfug|mineralwänd|kammerwänd|bruchzone|bruchfeld|hangrinne|abkühlung|glutgr[aä]ben|schmelz(?!wasser)|thermal|geotherm|silikatstein|steinen|austritt|seitenwänd|nebeltäler|talnisch|talrand/],
    ["Kulturland", /kulturland|kulturpflanz|siedlung|acker|felder der|anbau|garten|gärten|plantage|bewirtschaft|kultursockel|kulturfläche|kulturbänk|gepflegt|betreut|versorgungsstreifen|pflanzstreifen/],
    ["Luft", /luft(?!feucht|dicht|arm|trock|leer|halt|raum(?:los))|wolken|aufwind|aerosol|schwebezone|atmosphär|windström|höhenwind|tröpfchen|wirbel(?!säule|los)|thermik|luftschicht|strahlstrom|scherzone|mischschicht|mischzone(?!n? hydro)|lebensschicht|driftbahn|driftlinie|dunstschicht|nebelschicht|sturmzone|fallwind|windfenster|jetstream|schwebend/],
    ["Boden", /boden|böden|erdreich|lehm|ton(?:rand|fläche|hang|ig|boden|schicht)|toniger ton|\bton\b|schlamm|schlick|sediment|humus|streu|sand|kies|aschen?(?:feld|fläche|boden|ebene|hang|lage|schicht)|\basche\b|substrat|grund\b|niederung|mulde|senke|\btal\b|flusstal|talgrund|verwitterung|polster|regolith|staub|terrassenfuß|krume|mineralkruste|schwemm|aue\b|auen|myzel|kruste|trittstelle|feste[rn]? platten|böschung/],
];

// Nischen ohne eindeutiges Stichwort, von Hand gelesen
const EINZELN = {
    "GOR-FA02": "Gebirge", "ISK-FA23": "Gebirge,Boden", "MYP-FA05": "Boden", "NAM-FA16": "Süßwasser", "NRT-FL05": "Süßwasser", "NRT-FL20": "Süßwasser,Kulturland",
    "NRT-FA13": "Süßwasser", "NER-FL07": "Boden", "NER-FA07": "Boden", "NHL-FL13": "Süßwasser", "NHL-FA05": "Wald", "NHL-FA12": "Süßwasser", "NHL-FA26": "Süßwasser",
    "NHE-FL02": "Gebirge", "NHE-FA01": "Gebirge", "NIV-FL01": "Polargebiet", "NIV-FL02": "Gebirge", "NIV-FL06": "Polargebiet", "NIV-FA01": "Polargebiet", "NIV-FA05": "Gebirge",
    "NIV-FA25": "Süßwasser,Polargebiet", "ORI-FL14": "Boden", "ORI-FL17": "Boden", "RHA-FL22": "Gebirge,Kulturland", "SAE-FA06": "Luft", "SYV-FL09": "Süßwasser", "SYV-FA17": "Boden",
    "TAL-FL03": "Höhle", "TAL-FL05": "Höhle,Süßwasser", "TAL-FA04": "Höhle,Süßwasser", "TAL-FA09": "Höhle", "TAL-FA14": "Höhle,Süßwasser", "TAV-FL09": "Süßwasser", "T1D-FA13": "Boden",
    "VSH-FA04": "Wald,Boden", "VEY-FL13": "Gebirge", "YSM-FL01": "Meer", "YSM-FL03": "Meer", "YSM-FL08": "Meer", "YSM-FA01": "Meer", "YSM-FA13": "Meer", "YSM-FA19": "Meer",
};

/** „Gebirge, Boden“ oder eine freie Beschreibung → Liste aus LEBENSRAEUME */
export function raeumeAus(text) {
    const t = String(text ?? "").toLowerCase();
    return RAUM_WORTE.filter(([, re]) => re.test(t)).map(([r]) => r);
}

/**
 * Lebensräume einer Art. Steht die Zeile „Lebensraum“ im Dossier, zählt nur sie.
 * Sonst werden sie aus der Nische gelesen (höchstens drei), notfalls aus Umweltangaben der Welt.
 */
export function lebensraeume({ id, lebensraum, nische, rolle, welt }) {
    if (lebensraum) {
        const genannt = lebensraum.split(/[,;/·()]| und /).map((s) => s.trim().toLowerCase());
        const direkt = LEBENSRAEUME.filter((r) => genannt.includes(r.toLowerCase()));
        if (direkt.length) return { raeume: direkt, abgeleitet: false };
        const frei = raeumeAus(lebensraum);
        if (frei.length) return { raeume: frei.slice(0, 3), abgeleitet: false };
    }
    if (EINZELN[id]) return { raeume: EINZELN[id].split(","), abgeleitet: true };
    for (const quelle of [nische, rolle]) {
        const raeume = raeumeAus(quelle);
        if (raeume.length) return { raeume: raeume.slice(0, 3), abgeleitet: true };
    }
    // Welten ohne erreichbaren Boden: alles Leben schwebt
    if (/ohne (?:erreichbaren|festen) boden/i.test(welt ?? "")) return { raeume: ["Luft"], abgeleitet: true };
    return { raeume: [], abgeleitet: true };
}

// ---------- Gruppen ----------
// Bezeichnungen wie bei den Erdarten; die Arten der Welten sind ihnen im Körperbau ähnlich, nicht mit ihnen verwandt.
const PFLANZEN = [
    ["Pilze & Zersetzer", /pilz|zersetzer|porling|myzel|morchel|bovist/],
    ["Flechten", /flecht/],
    ["Algen", /alge|algal|\btang\b/],
    ["Moose", /moos/],
    ["Farne", /farn/],
    ["Sporenpflanzen", /sporen|bärlapp|schachtelhalm/],
    ["Wasserpflanzen", /wasserpfl|wasserflor|aquat|marin|untergetaucht|makroflora|wasserwuchs|submers|schwimmpfl/],
    ["Schwebeflora", /schweb|luftflor|luftpfl|aerosol|drift/],
    ["Kakteen", /kakt/],
    ["Sukkulenten", /sukkulent/],
    ["Nacktsamer", /nacktsam|nadelbaum|nadelgeh|zapfen|konifer/],
    ["Gehölze", /gehölz|baum|bäum|strauch|sträuch|holzig|verholz|palme/],
    ["Gräser", /gras|gräser|schilf|halmpfl/],
    ["Blütenpflanzen", /blüten|blütig|blume|staude|samenpfl|fruchttrag|fruchtgew|fruchtstrauch|frucht/],
    ["Mineralisch & chemotroph", /chemo|minerali|thermoion|thermochem|mineralb|kristallin|hydrotherm|thermobio/],
];
const TIERE = [
    ["Säugetiere", /säug|säuger|felltrag|fellträg|pelz|nager|nagetier|fellt|primat|huftier/],
    ["Vögel", /vogel|vögel|gefieder/],
    ["Reptilien", /reptil|echse|schlangen(?:art|ähn|ana)|schildkröt|krokodil/],
    ["Amphibien", /amphib(?!isch)|lurch|frosch|molch|salamander/],
    ["Fische", /fisch(?!fress|jäg)|hai(?:art|ähn)|rochen/],
    ["Insekten", /insekt(?!enjäg|enfress)|käfer|schmetterling|libell/],
    ["Krebstiere", /krebs|krabb|assel|garnel/],
    ["Gliederfüßer", /gliederf|gliedert|spinnen|tausendf|arthropod/],
    ["Weichtiere", /weichtier|schnecke|muschel|kopffüß|tintenfisch|molluske|weichkörper/],
    ["Nesseltiere", /nessel|qualle|korall|polyp|gallert|medus/],
    ["Ringelwürmer", /wurm|würm/],
    ["Mineralisch & chemotroph", /chemo|minerali|mineralb|thermoion|thermobio|thermochem|kristallin/],
];
// Lebensweise zusätzlich zur Gruppe
const DAZU = {
    Pflanzen: [["Nutzpflanzen", /nutz(?:pfl|flor|org|stoff|geh)|kultur(?:pfl|vorschl|form|kand)|anbau|nahrungspfl/], ["Krusten & Kolonien", /krust|kolon|matte|polster|membran|faser/], ["Fleischfressende Pflanzen", /fleischfress|insektenfang|tierfang/]],
    Tiere: [["Raubtiere", /raub|räuber|jäger|predator/], ["Weidetiere", /weid|pflanzenfress|abgraser/], ["Filtrierer", /filtrier|schwebefress/], ["Flugtiere", /flug|flieg|gleit|schlagfl/]],
};

/** Gruppenzeile des Dossiers → Filtergruppen. Ohne Gruppenzeile bleibt die Liste leer: Der Körperbau allein reicht für eine sichere Zuordnung nicht. */
export function gruppen(gruppe, kategorie) {
    const t = String(gruppe ?? "").toLowerCase();
    if (!t) return [];
    const haupt = (kategorie === "Pflanzen" ? PFLANZEN : TIERE).find(([, re]) => re.test(t))?.[0];
    const dazu = DAZU[kategorie].filter(([, re]) => re.test(t)).map(([g]) => g);
    return haupt || dazu.length ? [...(haupt ? [haupt] : []), ...dazu] : ["Sonstige"];
}

// ---------- Gefährdung ----------
const STUFEN = ["Nicht gefährdet", "Potenziell gefährdet", "Gefährdet", "Stark gefährdet", "Vom Aussterben bedroht", "Unzureichende Datenlage"];
export const gefaehrdung = (text) => STUFEN.find((s) => s.toLowerCase() === String(text ?? "").trim().replace(/\.$/, "").toLowerCase()) ?? null;
