import type { Ctx, G } from "../types";
import { go, no, norm, say, shuffle } from "../kit";
import { cap, line, waiting } from "../testi";
import { begin, duelGame, type DD, type Kind } from "./duello";

type X = { qs: string[]; ice: Record<string, string[]>; pool: Record<string, string[]> };
const x = (g: G) => (g.d as DD).x as X;
const GLUE = ["il", "la", "un", "una", "di", "a", "in", "con", "per", "e", "ma", "non", "che", "è", "ho", "sono", "mi", "mio", "mia", "più", "mai", "sempre"];
const ASK = 2, MIN = 5, MAX = 14, POOL = 34;
export const words = (s: string) => s.toLocaleLowerCase("it-IT").match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*['’]?/gu) ?? [];

/** Parole rubate alle risposte degli altri, più qualche parola di servizio. */
function build(g: G, ctx: Ctx) {
  const X = x(g);
  X.pool = {};
  for (const p of g.players) {
    const seen = new Set(GLUE.map(norm)), got: string[] = [];
    // Le parole rubate vengono da più persone: una a testa finché ce n'è.
    const piles = shuffle(Object.keys(X.ice).filter((q) => q !== p), ctx).map((q) => shuffle(X.ice[q].flatMap(words), ctx));
    while (got.length < POOL && piles.some((l) => l.length)) for (const l of piles) { const w = l.pop(); if (w && got.length < POOL && !seen.has(norm(w) || w)) { seen.add(norm(w) || w); got.push(w); } }
    X.pool[p] = [...shuffle(got, ctx), ...GLUE];
  }
  begin(g, kind, ctx);
}
const left = (g: G) => g.players.filter((p) => (x(g).ice[p]?.length ?? 0) < ASK);

const kind: Kind = {
  id: "G64", max: 10, seconds: 210,
  how: [
    "Prima rispondete a due domande qualsiasi, con frasi normali.",
    "Poi comincia il colloquio di lavoro: dovete rispondere al selezionatore usando solo parole rubate alle risposte degli altri.",
    "Componete la risposta toccando le parole, in ordine.",
    "Le risposte si sfidano a due a due e gli altri votano. Un punto a voto, due in più a chi li prende tutti.",
  ],
  options: [{ id: "manche", label: "Durata", choices: [{ v: "1", label: "Un colloquio" }, { v: "2", label: "Due colloqui" }], def: "1", help: "Nel secondo le parole cambiano e i punti valgono doppio." }],
  rounds: (g) => Number(g.opts.manche),
  question: (_g, ctx) => ctx.draw("G64-2").text,
  before: {
    start(g, ctx) { (g.d as DD).x = { qs: Array.from({ length: ASK }, () => ctx.draw("G64-1").text), ice: {}, pool: {} } satisfies X; go(g, "PREP", 150, ctx); },
    act(g, w, a, ctx) {
      const mine = (x(g).ice[w.id] ??= []);
      if (!g.players.includes(w.id) || a.k !== "ice") no();
      if (mine.length >= ASK) no("Hai già risposto", "ALREADY");
      const s = line(a.v, 160);
      if (words(s).length < MIN) no(`Scrivi almeno ${MIN} parole: serviranno agli altri`, "SHORT");
      mine.push(s);
      if (!left(g).length) build(g, ctx);
    },
    expire: (g, ctx) => build(g, ctx),
    leave(g, ctx) { if (!left(g).length) build(g, ctx); },
    view(g, w) {
      const X = x(g), n = X.ice[w.id]?.length ?? 0, title = "Sala d'attesa";
      if (!g.players.includes(w.id) || n >= ASK) return { title, blocks: [say("Fatto. Le tue parole stanno per essere usate contro di te.", "lg", "ok"), ...waiting(g, left(g))] };
      return { title, blocks: [say(X.qs[n], "xl"), { t: "input", k: "ice", label: `Risposta ${n + 1} di ${ASK}`, confirm: "Consegna", max: 160, help: `Almeno ${MIN} parole. Più sono strane, meglio è.`, auto: true, long: true }] };
    },
  },
  field: (g, p) => ({ t: "compose", k: "ans", words: x(g).pool[p] ?? GLUE, max: MAX, confirm: "Rispondi" }),
  read(g, p, _i, v) {
    const pool = x(g).pool[p] ?? GLUE, ids = String(v ?? "").split(",").map((s) => (/^\d{1,3}$/.test(s) ? Number(s) : -1));
    if (!ids.length || ids.length > MAX || new Set(ids).size !== ids.length || ids.some((i) => !pool[i])) no("Usa solo le parole che vedi", "BAD_WORDS");
    return `${cap(ids.map((i) => pool[i]).join(" ").replace(/(['’]) /g, "$1"))}.`;
  },
};
export const g64 = duelGame(kind);
