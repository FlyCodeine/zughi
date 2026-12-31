import type { Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { allDone, cap, favourite, hops, line, waiting } from "../testi";

type Slot = { q: string; help: string; spare: string[] };
const SLOT: Record<string, Slot> = {
  chi: { q: "Chi?", help: "Una persona, vera o inventata. Vale anche uno di voi.", spare: ["il becchino del paese", "la nonna di tutti", "un vigile in borghese", "il cugino di Rovigo"] },
  con: { q: "Con chi?", help: "Comincia con «con». Per esempio: con il dentista.", spare: ["con un prete spretato", "con tre piccioni", "con il suo avvocato", "con la suocera"] },
  cosa: { q: "Che cosa fa?", help: "Come se parlassi di una persona sola. Per esempio: balla sul tavolo.", spare: ["seppellisce qualcosa in giardino", "piange davanti al frigo", "canta l'inno al contrario", "ruba una statua"] },
  come: { q: "Come?", help: "Per esempio: di nascosto, come un'anguilla, senza mutande.", spare: ["senza alcuna vergogna", "come un cavallo stanco", "con la bocca piena", "in silenzio assoluto"] },
  quando: { q: "Quando?", help: "Per esempio: la notte di Natale, durante l'autopsia.", spare: ["durante un funerale", "alle tre di notte", "il giorno del giudizio", "appena uscito di galera"] },
  dove: { q: "Dove?", help: "Con la preposizione. Per esempio: in ascensore, sotto il letto.", spare: ["in obitorio", "sul tetto dell'ospizio", "dietro un cassonetto", "nel confessionale"] },
  perche: { q: "Perché?", help: "Comincia con «perché» oppure «per».", spare: ["perché gliel'ha detto il cane", "perché era in offerta", "per vendetta", "perché nessuno guardava"] },
  gente: { q: "E la gente che cosa disse?", help: "Una frase detta da chi ha visto tutto.", spare: ["Ai miei tempi si faceva peggio", "Chiamate un prete", "Ancora?", "Però ha un bel portamento"] },
};
const PLAN: Record<string, string[]> = { corta: ["chi", "cosa", "come", "quando", "dove"], lunga: ["chi", "con", "cosa", "come", "quando", "dove", "perche", "gente"] };
type Bit = { v: string; by: string | null };
type D = { slots: string[]; step: number; seats: string[]; hop: number[]; sheets: Bit[][]; now: Record<string, string>; at: number; votes: Record<string, string> };
const d = (g: G) => g.d as D;

const SMALL = /^(?:(?:l|un|dell|nell|all|dall|sull|quell)['’]|(?:a|ad|al|allo|alla|ai|agli|alle|in|nel|nello|nella|nei|negli|nelle|di|del|dello|della|da|dal|dalla|dai|con|il|lo|la|i|gli|le|un|uno|una|due|tre|perch[eéè]|quando|sotto|sopra|su|sul|sulla|dietro|davanti|dentro|fuori|vicino|dopo|prima|durante|ogni|per|tra|fra|mio|mia|tuo|tua|suo|sua|quel|quella|siccome)(?!\p{L}))/iu;
const FEAST = /^(Natale|Pasqua|Capodanno|Ferragosto|Halloween)(?!\p{L})/u;
/** Le parole dei telefoni arrivano con la maiuscola e il punto finale: dentro la frase non servono. */
export function tidy(k: string, raw: string): string {
  let s = raw.replace(/^[«"“]+|[»"”]+$/g, "").trim();
  if (k !== "gente") s = s.replace(/[.,;:]+$/, "").trim();
  if (k !== "gente" && (SMALL.test(s) || (["cosa", "come", "quando"].includes(k) && !FEAST.test(s)))) s = s[0].toLocaleLowerCase("it-IT") + s.slice(1);
  if (k === "con" && !/^(con|assieme|insieme|da sol|contro)/i.test(s)) s = `con ${s}`;
  if (k === "perche") s = /^(perch[eéè]|per|siccome|a causa)(?!\p{L})/iu.test(s) ? s.replace(/^perch[eè](?!\p{L})/iu, "perché") : `perché ${s}`;
  return s;
}
export function phrase(slots: string[], bits: string[]): string {
  const b = Object.fromEntries(slots.map((k, i) => [k, tidy(k, bits[i])]));
  const main = `${[`${b.chi}${b.con ? ` ${b.con}` : ""}`, b.quando, b.dove, `${b.cosa} ${b.come}`].filter(Boolean).join(", ")}${b.perche ? `, ${b.perche}` : ""}.`;
  return cap(main) + (b.gente ? ` E la gente disse: «${cap(b.gente)}»` : "");
}
const full = (g: G, i: number) => phrase(d(g).slots, d(g).sheets[i].map((x) => x.v));

const sheetOf = (D: D, p: string) => { const n = D.seats.length; return (D.seats.indexOf(p) - D.hop[D.step] + n) % n; };
function ask(g: G, ctx: Ctx) { d(g).now = {}; go(g, "WRITE", 60, ctx); }
function turn(g: G, ctx: Ctx) {
  const D = d(g), k = D.slots[D.step], spare = shuffle(SLOT[k].spare, ctx);
  D.sheets.forEach((s, i) => { const by = D.seats.find((p) => sheetOf(D, p) === i)!; s.push(D.now[by] ? { v: D.now[by], by } : { v: spare[i % spare.length], by: null }); });
  if (++D.step < D.slots.length) return ask(g, ctx);
  D.sheets = shuffle(D.sheets, ctx);
  D.at = 0;
  go(g, "READ", null, ctx);
}
function next(g: G, ctx: Ctx) {
  if (++d(g).at < d(g).sheets.length) return go(g, "READ", null, ctx);
  go(g, "PICK", 60, ctx);
}
function finish(g: G, ctx: Ctx) {
  const D = d(g), best = favourite(D.votes, ctx), n = Object.values(D.votes).filter((x) => x === String(best)).length;
  end(g, {
    title: best >= 0 ? "La frase della serata" : "Fine delle frasi", reason: best >= 0 ? full(g, best) : "Nessuno ha votato. Le avete rovinate tutte allo stesso modo.", winners: [],
    ...(best >= 0 ? { extra: [say(n === 1 ? "Un voto." : `${n} voti.`, "sm"), { t: "list", title: "Chi l'ha scritta", items: D.sheets[best].map((b, i) => ({ name: b.v, note: b.by ? nm(g, b.by) : "il sito" })) }] } : {}),
    log: D.sheets.map((_, i) => full(g, i)),
  }, ctx);
}

export const g60: Game = {
  id: "G60", modes: { one: false, many: true }, min: 3, max: 16,
  how: [
    "Ognuno risponde a una domanda: chi, che cosa fa, come, quando, dove.",
    "A ogni domanda i fogli cambiano mano a caso. Non vedi mai cosa hanno scritto gli altri.",
    "Alla fine si aprono i fogli: ne escono frasi assurde, una a testa.",
    "Leggetele ad alta voce e votate la migliore.",
  ],
  options: [
    { id: "len", label: "Frase", choices: [{ v: "corta", label: "Corta" }, { v: "lunga", label: "Lunga" }], def: "lunga", help: "Corta: chi, che cosa, come, quando, dove. Lunga: anche con chi, perché e che cosa disse la gente." },
    { id: "voce", label: "Chi legge", choices: [{ v: "noi", label: "Leggiamo noi" }, { v: "tel", label: "Legge il telefono" }], def: "noi", help: "Il telefono di chi conduce legge le frasi con la sua voce impassibile." },
  ],
  start(g, ctx) {
    const slots = PLAN[g.opts.len], n = g.players.length;
    g.d = { slots, step: 0, seats: shuffle(g.players, ctx), hop: hops(n, slots.length, ctx), sheets: Array.from({ length: n }, () => []), now: {}, at: 0, votes: {} } satisfies D;
    ask(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), seat = g.players.includes(w.id);
    if (g.phase === "WRITE") {
      if (!seat || a.k !== "bit") no();
      if (D.now[w.id]) no("Hai già risposto", "ALREADY");
      D.now[w.id] = line(a.v, 70);
      if (allDone(g, (p) => !!D.now[p])) turn(g, ctx);
      return;
    }
    if (g.phase === "READ") { if (a.k !== "next") no(); needRef(w); return next(g, ctx); }
    if (g.phase !== "PICK" || a.k !== "fav" || !seat || !D.sheets[Number(a.v)]) no();
    if (D.votes[w.id]) no("Hai già votato", "ALREADY");
    D.votes[w.id] = String(Number(a.v));
    if (allDone(g, (p) => !!D.votes[p])) finish(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "WRITE") return turn(g, ctx); if (g.phase === "PICK") return finish(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    if (g.phase === "WRITE" && allDone(g, (p) => !!D.now[p])) turn(g, ctx);
    else if (g.phase === "PICK" && allDone(g, (p) => !!D.votes[p])) finish(g, ctx);
  },
  voice: (g) => (g.phase === "READ" && g.opts.voce === "tel" ? full(g, d(g).at) : undefined),
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id);
    if (g.phase === "WRITE") {
      const s = SLOT[D.slots[D.step]], title = `Domanda ${D.step + 1} di ${D.slots.length}`;
      if (!seat || D.now[w.id]) return { title, blocks: [say(s.q, "xl"), ...(seat ? [say(`Hai scritto «${D.now[w.id]}».`, undefined, "ok")] : []), ...waiting(g, g.players.filter((p) => !D.now[p]))] };
      return { title, blocks: [say(s.q, "xl"), { t: "input", k: "bit", label: "La tua risposta", confirm: "Piega e passa", max: 70, help: s.help, auto: true }] };
    }
    if (g.phase === "READ") {
      const on = g.players, who = on[D.at % on.length], last = D.at === D.sheets.length - 1;
      return { title: `Frase ${D.at + 1} di ${D.sheets.length}`, blocks: [...(g.opts.voce === "tel" ? [] : [say(who === w.id ? "Leggila tu, ad alta voce." : `Legge ${nm(g, who)}.`)]), say(full(g, D.at), "xl"), ...ref(w, last ? "Votiamo" : "La prossima")] };
    }
    if (!seat || D.votes[w.id]) return { title: "La migliore", blocks: [say(seat ? "Voto registrato." : "Stanno votando.", "lg", seat ? "ok" : undefined), ...waiting(g, g.players.filter((p) => !D.votes[p]))] };
    return { title: "La migliore", blocks: [{ t: "choose", k: "fav", wide: true, prompt: "Quale vi ha fatto più ridere?", options: D.sheets.map((_, i) => ({ id: String(i), label: full(g, i) })), confirm: "Voto questa" }] };
  },
};
