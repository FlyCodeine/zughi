/** Personaggi e piste. Gli id interni sono quelli del motore di partenza (vedi LICENSE): in partita si vedono solo nomi e testi nostri. */
export const RULES_VERSION = "palio-1";

export interface RacerDef { id: string; name: string; description: string; symbol: string }
export interface TrackDef {
  id: "mild" | "wild"; name: string;
  /** 0 è la partenza; le caselle vanno da 1 a length; length + 1 è il traguardo. */
  length: number; secondCorner: number;
  spaces: Record<number, { kind: "move" | "trip" | "star"; amount?: number }>;
}

const entries: [string, string, string, string][] = [
  ["alchemist", "Barista", "Se il dado fa 1 o 2, può correggerlo: si muove di 4.", "☕"],
  ["baba_yaga", "Cane al guinzaglio", "Chi si ferma sulla sua casella inciampa. Inciampa anche chi era già dove si ferma lui.", "🐕"],
  ["banana", "Saponetta", "Chi la sorpassa, in avanti o all'indietro, inciampa.", "🧼"],
  ["blimp", "Vespa in riserva", "Se parte da prima della casella 15 fa 3 caselle in più. Dalla 15 in poi ne fa 1 in meno.", "🛵"],
  ["centaur", "Nonna col carrello", "Quando sorpassa qualcuno, lo manda indietro di 2.", "🛒"],
  ["cheerleader", "Capo animazione", "A inizio turno può far avanzare di 2 chi è in ultima posizione. Se lo fa, avanza di 1.", "🎈"],
  ["coach", "Mister della domenica", "Chi parte dalla sua casella fa 1 casella in più. Vale anche per lui.", "📣"],
  ["copycat", "Pappagallo", "Ha sempre il potere di chi è in testa. In parità sceglie chi copiare.", "🦜"],
  ["dicemonger", "Giostraio", "Una volta per turno chiunque può ritirare il dado. Se lo fa un altro, lui avanza di 1.", "🎪"],
  ["duelist", "Briscolaro", "Quando è in casella con qualcuno può sfidarlo: un dado a testa, chi fa di più avanza di 2. In parità vince lui. Al massimo 3 sfide per turno.", "🃏"],
  ["egg", "Pacco sorpresa", "Prima della gara pesca tre personaggi rimasti fuori e prende il potere di uno.", "🎁"],
  ["flip_flop", "Valigia scambiata", "Invece di tirare può scambiarsi di posto con chi vuole.", "🧳"],
  ["genius", "Indovina", "Prima di tirare può dire un numero. Se esce, fa un altro turno.", "🔮"],
  ["gunk", "Gomma da masticare", "Tutti gli altri fanno 1 casella in meno quando tirano.", "🍬"],
  ["hare", "Sbruffone", "Fa sempre 2 caselle in più. Ma se a inizio turno è in testa senza nessuno accanto, si ferma a farsi ammirare.", "😎"],
  ["heckler", "Umarell", "Se qualcuno finisce il turno a una casella o meno da dove era partito, lui commenta e avanza di 2.", "👷"],
  ["huge_baby", "Frigorifero", "Occupa tutta la casella: chi ci si ferma viene messo in quella prima. In partenza non vale.", "🧊"],
  ["hypnotist", "Calamita", "A inizio turno può portare una persona sulla propria casella.", "🧲"],
  ["inchworm", "Formica", "Se un altro fa 1, quello resta fermo e la Formica avanza di 1.", "🐜"],
  ["lackey", "Scroccone", "Se un altro fa 6, lui avanza subito di 2.", "🍟"],
  ["leaptoad", "Cavalletta", "Salta le caselle occupate senza contarle.", "🦗"],
  ["legs", "Trampoliere", "Invece di tirare può muoversi di 5.", "🦩"],
  ["lovable_loser", "Lumaca", "Se a inizio turno è ultima da sola, prende 1 punto.", "🐌"],
  ["magician", "Ripetente", "Può ritirare il dado fino a due volte. Vale l'ultimo tiro.", "🎒"],
  ["mastermind", "Allibratore", "Al primo turno scommette su chi vince. Se ci prende, arriva secondo all'istante.", "🎩"],
  ["mouth", "Coccodrillo", "Se si ferma dove c'è una sola persona, la mangia: è fuori dalla gara.", "🐊"],
  ["party_animal", "Re della griglia", "A inizio turno tutti gli altri si avvicinano di 1. Fa 1 casella in più per ognuno che ha accanto.", "🍖"],
  ["rocket_scientist", "Petardo", "Può raddoppiare il dado, ma poi inciampa.", "🧨"],
  ["romantic", "Cupido", "Quando due si ritrovano soli sulla stessa casella, avanza di 2.", "💘"],
  ["scoocher", "Voce di paese", "Ogni volta che scatta il potere di un altro, avanza di 1. Al massimo 6 volte per turno.", "👂"],
  ["sisyphus", "Ereditiera", "Parte con 4 punti in più. Ogni volta che fa 6 torna alla partenza e perde 1 punto.", "💎"],
  ["skipper", "Furbetto della fila", "Quando qualcuno fa 1, il turno dopo è suo.", "🦊"],
  ["stickler", "Ragioniere", "Gli altri devono arrivare al traguardo con il numero esatto, altrimenti restano fermi.", "🧾"],
  ["suckerfish", "Cozza", "Quando si muove chi è sulla sua casella, può andargli dietro.", "🦪"],
  ["third_wheel", "Terzo incomodo", "A inizio turno può spostarsi dove ci sono esattamente due persone.", "🕯️"],
  ["twin", "Nostalgico", "Prima della gara può prendere il potere di chi ha vinto una gara precedente.", "📼"],
];

export const RACERS: Record<string, RacerDef> = Object.fromEntries(entries.map(([id, name, description, symbol]) => [id, { id, name, description, symbol }]));

export const TRACKS: { mild: TrackDef; wild: TrackDef } = {
  mild: { id: "mild", name: "Giro del paese", length: 29, secondCorner: 15, spaces: {} },
  wild: {
    id: "wild", name: "Strada dissestata", length: 29, secondCorner: 15,
    spaces: {
      1: { kind: "star", amount: 1 }, 5: { kind: "trip" }, 7: { kind: "move", amount: 3 }, 11: { kind: "move", amount: 1 }, 13: { kind: "star", amount: 1 },
      16: { kind: "move", amount: -4 }, 17: { kind: "trip" }, 23: { kind: "move", amount: 2 }, 24: { kind: "move", amount: -2 }, 26: { kind: "trip" },
    },
  },
};

/** Punti di primo e secondo posto, gara per gara. */
const FULL = [[3, 1], [4, 2], [4, 2], [5, 3]];
export const awards = (race: number, races: number) => (races === 4 ? FULL[race] : races === 2 ? [FULL[0], FULL[3]][race] : FULL[0]);
