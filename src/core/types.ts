/** Contratto condiviso fra motore, server e interfaccia. Nessuna dipendenza da React o dal server. */

export type Act = { k: string; v?: string };

/** `pic` è un disegno, mostrato sopra l'etichetta. */
export type Opt = { id: string; label: string; sub?: string; pic?: string };

/** I giochi descrivono cosa mostrare con questi blocchi: l'interfaccia non conosce le regole. */
export type Block =
  | { t: "text"; text: string; size?: "xl" | "lg" | "sm"; tone?: "ok" | "bad" | "warn" }
  | { t: "card"; title: string; body?: string; list?: string[]; label?: string }
  | { t: "grid"; words: string[]; mark?: number; k?: string }
  | { t: "choose"; k: string; /** Una scelta per riga, per confrontare risposte. */ wide?: boolean; prompt?: string; options: Opt[]; confirm: string; pass?: string; decoy?: boolean }
  /** Con `auto` il testo parte da solo quando scade il tempo; con `long` il campo ha più righe. */
  | { t: "input"; k: string; label: string; confirm: string; max: number; help?: string; auto?: boolean; long?: boolean; /** Tastiera numerica. */ num?: boolean }
  /** Foglio da disegno. Con `blind` chi disegna non vede i propri tratti. */
  | { t: "draw"; k: string; confirm: string; blind?: boolean; /** Un solo tratto di questo colore sopra il disegno `base`. */ ink?: number; base?: string }
  | { t: "pic"; d: string; caption?: string; legend?: { name: string; ink: number; now?: boolean }[] }
  /** Quadrante da 0 a 100 fra due estremi. Con `k` si può muovere la lancetta; `target` mostra il bersaglio. */
  | { t: "dial"; k?: string; left: string; right: string; value?: number; target?: number }
  | { t: "dice"; rows: { name?: string; note?: string; dice: number[] }[]; hit?: number[] }
  /** Dichiarazione ai dadi: per ogni faccia la quantità minima ammessa, oppure 0. La risposta è "quantità,faccia". */
  | { t: "bid"; k: string; min: number[]; max: number; face: number; confirm: string }
  /** Frase composta toccando le parole. La risposta è l'elenco degli indici, separati da virgole. */
  | { t: "compose"; k: string; words: string[]; max: number; confirm: string }
  /** Scelta di esattamente `n` voci. La risposta è l'elenco degli id, separati da virgole. */
  | { t: "many"; k: string; prompt?: string; options: Opt[]; n: number; confirm: string }
  /** Tabellone di parole. Con `k` si tocca una casella coperta e si conferma. `c` è il colore, se chi guarda può saperlo. */
  | { t: "board"; k?: string; cells: { w: string; c?: "red" | "blue" | "none" | "dead"; open?: boolean }[] }
  | { t: "buttons"; items: { label: string; act: Act; main?: boolean; ask?: string }[] }
  | { t: "list"; two?: boolean; title?: string; items: { name: string; sub?: string; note?: string; tone?: "ok" | "bad" | "warn" }[] }
  /** Carte scoperte davanti a ognuno. */
  | { t: "hands"; rows: { name: string; note?: string; now?: boolean; off?: boolean; cards: { label: string; tone: "num" | "mod" | "save" | "bad" }[] }[] }
  /** Pista con pedine. Le mosse in `steps` si vedono una dopo l'altra; `at` è la posizione di partenza. */
  | { t: "track"; wild?: boolean; spaces: { n: number; mark?: string; tone?: "ok" | "bad" }[]; pawns: { id: string; symbol: string; name: string; at: number; color: number; mine?: boolean; out?: boolean }[]; steps: { text: string; jump?: boolean; id?: string; to?: number; die?: number; out?: boolean }[] }
  | { t: "clues"; rows: { name: string; lap: number; text: string | null }[]; laps: number };

export type Cue = { id: string; kind: "NIGHT" | "TURN" | "DAWN"; expiresAt: number };

export type View = {
  game: string;
  matchId: string;
  phaseId: string;
  title: string;
  opensAt: number;
  deadline: number | null;
  tone: "day" | "night";
  blocks: Block[];
  /** Contenuto riservato: resta coperto finché il giocatore non lo apre. */
  cover?: { label: string; blocks: Block[]; hold: boolean; /** Va mostrato prima dei comandi. */ first?: boolean };
  cue?: Cue;
  /** Un solo telefono: posto a cui passare il dispositivo. */
  pass?: string;
  /** Un solo telefono: effetto sonoro della bomba. */
  sound?: "tick" | "boom";
  ended?: boolean;
  /** Partita lunga con il telefono in tasca: lo schermo può spegnersi. */
  rest?: boolean;
  /** Frase che il telefono di chi conduce legge ad alta voce. Solo cose che tutti possono sentire. */
  voice?: string;
};

export type Result = {
  title: string;
  reason: string;
  winners: string[];
  points?: Record<string, number>;
  reveal?: { name: string; note?: string; tone?: "ok" | "bad" | "warn" }[];
  log?: string[];
  /** Contenuti da mostrare subito sotto il risultato. */
  extra?: Block[];
  void?: boolean;
};

export type Ctx = {
  now: number;
  rnd: (maxExclusive: number) => number;
  online: (id: string) => boolean;
  /** Estrae carte non ancora viste nella serata. */
  draw: (game: string, ok?: (card: any) => boolean) => any;
};

export type OptionDef = {
  id: string;
  label: string;
  help?: string;
  choices: { v: string; label: string }[];
  def: string;
  /** Limita l'opzione a certe numerosità o a una modalità. */
  when?: (n: number, one: boolean) => boolean;
};

export type Vote = {
  electors: string[];
  cands: string[];
  votes: Record<string, string>;
  round: 1 | 2;
  prompt: string;
};

export type G = {
  id: string;
  mid: string;
  one: boolean;
  phase: string;
  pn: number;
  opensAt: number;
  deadline: number | null;
  players: string[];
  names: Record<string, string>;
  opts: Record<string, string>;
  acks: string[];
  vote?: Vote;
  result?: Result;
  d: any;
};

/** `who` è un posto, "table" sul telefono condiviso, oppure un osservatore fuori da players. */
export type Who = { id: string; ref: boolean };

export interface Game {
  id: string;
  modes: { one: boolean; many: boolean };
  min: number;
  max: number;
  options: OptionDef[];
  start(g: G, ctx: Ctx): void;
  act(g: G, who: Who, a: Act, ctx: Ctx): void;
  expire(g: G, ctx: Ctx): void;
  view(g: G, who: Who, ctx: Pick<Ctx, "now">): Partial<View> & { blocks: Block[]; title: string };
  voice?(g: G): string | undefined;
  voted?(g: G, winner: string | null, ctx: Ctx): void;
  /** Se manca, l'uscita definitiva di un giocatore annulla la partita. */
  leave?(g: G, id: string, ctx: Ctx): void;
  /** Se presente, chi arriva a partita iniziata può entrare subito. */
  join?(g: G, id: string, ctx: Ctx): void;
}

export class Err extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}
