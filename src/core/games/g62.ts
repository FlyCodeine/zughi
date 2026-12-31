import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { cap, line, waiting } from "../testi";

const HAND = 7, CAP = 40;
type D = { hand: Record<string, string[]>; joker: Record<string, boolean>; own: Record<string, boolean>; black: string; picks: Record<string, string>; ids: string[]; order: string[]; judge: string; pts: Record<string, number>; round: number; won: string | null; news: string; best: string[] };
const d = (g: G) => g.d as D;
export function fill(black: string, white: string): string {
  const w = white.replace(/[.]+$/, ""), at = black.indexOf("____");
  if (at < 0) return `${black} ${cap(w)}.`;
  const start = at === 0 || /[.?!:] $/.test(black.slice(0, at)) && !/: $/.test(black.slice(0, at));
  return black.replace("____", () => (start ? cap(w) : w));
}
function refill(g: G, p: string, ctx: Ctx) {
  const D = d(g), h = D.hand[p], held = new Set(Object.values(D.hand).flat());
  while (h.length < HAND) { const c = ctx.draw("G62-B", (x) => !held.has(x.text)).text; held.add(c); h.push(c); }
}
const players = (g: G) => g.players.filter((p) => p !== d(g).judge);

function deal(g: G, ctx: Ctx) {
  const D = d(g), top = Math.max(...g.players.map((p) => D.pts[p]));
  if (top >= Number(g.opts.goal) || D.round >= CAP) return finish(g, ctx);
  D.round++;
  g.players.forEach((p) => refill(g, p, ctx));
  // Il giudice è chi viene dopo nell'ordine del tavolo.
  D.order.push(D.order.shift()!);
  D.judge = D.order[0];
  Object.assign(D, { black: ctx.draw("G62-N").text, picks: {}, own: {}, ids: [], won: null, news: "" });
  go(g, "PICK", 75, ctx);
}
function reveal(g: G, ctx: Ctx) {
  const D = d(g);
  D.ids = shuffle(Object.keys(D.picks), ctx);
  if (!D.ids.length) return close(g, null, "Nessuno ha giocato una carta.", ctx);
  go(g, "JUDGE", 90, ctx);
}
function close(g: G, won: string | null, news: string, ctx: Ctx) {
  const D = d(g);
  D.won = won; D.news = news;
  if (won) { if (won in D.pts) D.pts[won]++; D.best.push(fill(D.black, D.picks[won])); }
  go(g, "SHOW", 25, ctx);
}
function finish(g: G, ctx: Ctx) {
  const D = d(g), top = Math.max(...g.players.map((p) => D.pts[p])), win = top ? g.players.filter((p) => D.pts[p] === top) : [];
  end(g, {
    title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Nessun vincitore", reason: win.length ? `Con ${top} ${top === 1 ? "carta" : "carte"}. ${win.length > 1 ? "Persone pessime." : "Una persona pessima."}` : "Nessuna carta assegnata.", winners: win, points: Object.fromEntries(win.map((p) => [p, 1])),
    reveal: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })), log: D.best,
  }, ctx);
}

export const g62: Game = {
  id: "G62", modes: { one: false, many: true }, min: 3, max: 10,
  how: [
    "Avete sette carte a testa, tutte di cattivo gusto. A ogni turno esce una frase da completare.",
    "Ognuno gioca in segreto la carta peggiore che ha. Il giudice non gioca.",
    "Il giudice legge le frasi ad alta voce e sceglie quella che lo fa più ridere, senza sapere di chi è.",
    "Chi la vince prende un punto, e il giudice cambia. Una volta a partita puoi scrivere tu la carta.",
  ],
  options: [{ id: "goal", label: "Si vince a", choices: [{ v: "3", label: "3 punti" }, { v: "5", label: "5 punti" }, { v: "7", label: "7 punti" }], def: "5" }],
  start(g, ctx) {
    const all = <T>(v: () => T) => Object.fromEntries(g.players.map((p) => [p, v()]));
    g.d = { hand: all(() => []), joker: all(() => true), own: {}, black: "", picks: {}, ids: [], order: shuffle(g.players, ctx), judge: "", pts: all(() => 0), round: 0, won: null, news: "", best: [] } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "SHOW") { if (a.k !== "next") no(); needRef(w); return deal(g, ctx); }
    if (!g.players.includes(w.id)) no();
    if (g.phase === "JUDGE") {
      const p = D.ids[Number(a.v)];
      if (w.id !== D.judge) no("Decide il giudice");
      if (a.k !== "best" || !p) no();
      return close(g, p, "", ctx);
    }
    if (w.id === D.judge) no("In questo turno giudichi");
    if (D.picks[w.id]) no("Hai già giocato", "ALREADY");
    if (a.k === "back") { D.own[w.id] = false; return; }
    if (a.k === "own") {
      if (!D.joker[w.id]) no("Hai già scritto la tua carta");
      D.picks[w.id] = line(a.v, 80); D.joker[w.id] = false;
    } else if (a.k === "card" && a.v === "+") { if (!D.joker[w.id]) no("Hai già scritto la tua carta"); D.own[w.id] = true; return; }
    else {
      const i = Number(a.v);
      if (a.k !== "card" || !D.hand[w.id][i]) no();
      D.picks[w.id] = D.hand[w.id].splice(i, 1)[0];
    }
    if (players(g).every((p) => D.picks[p])) reveal(g, ctx);
  },
  expire(g, ctx) {
    if (g.phase === "PICK") return reveal(g, ctx);
    if (g.phase === "JUDGE") return close(g, null, `${nm(g, d(g).judge)} non ha deciso. Nessun punto.`, ctx);
    if (g.phase === "SHOW") return deal(g, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g), was = D.judge === id;
    g.players = g.players.filter((p) => p !== id);
    D.order = D.order.filter((p) => p !== id);
    for (const m of [D.hand, D.joker, D.own, D.pts] as Record<string, unknown>[]) delete m[id];
    if (was && g.phase !== "SHOW") return close(g, null, "Il giudice è uscito. Nessun punto.", ctx);
    if (g.phase === "PICK" && players(g).every((p) => D.picks[p])) reveal(g, ctx);
  },
  view(g, w) {
    const D = d(g), judge = w.id === D.judge, seat = g.players.includes(w.id), title = `Turno ${D.round}`, black = say(D.black, "xl");
    if (g.phase === "PICK") {
      const miss = waiting(g, players(g).filter((p) => !D.picks[p]));
      if (judge) return { title, blocks: [black, say("Sei il giudice. Leggi la frase ad alta voce e aspetta le carte.", "lg"), ...miss] };
      if (!seat || D.picks[w.id]) return { title, blocks: [black, ...(seat ? [say(`Hai giocato «${D.picks[w.id]}».`, undefined, "ok")] : []), ...miss] };
      const who = say(`Giudica ${nm(g, D.judge)}.`, "sm");
      if (D.own[w.id]) return { title, blocks: [black, who, { t: "input", k: "own", label: "Scrivi la tua carta", confirm: "Gioca", max: 80, help: "Si può una volta sola in tutta la partita.", auto: true }, { t: "buttons", items: [{ label: "Torna alle carte", act: { k: "back" } }] }] };
      return { title, blocks: [black, who, { t: "choose", k: "card", prompt: "Le tue carte", options: [...D.hand[w.id].map((c, i) => ({ id: String(i), label: cap(c) })), ...(D.joker[w.id] ? [{ id: "+", label: "La scrivo io (una volta sola)" }] : [])], confirm: "Gioca questa" }] };
    }
    if (g.phase === "JUDGE") {
      const list = D.ids.map((p, i) => ({ id: String(i), label: fill(D.black, D.picks[p]) }));
      return { title, blocks: judge ? [say("Leggile tutte ad alta voce, poi scegli."), { t: "choose", k: "best", wide: true, options: list, confirm: "Vince questa" }] : [say(`${nm(g, D.judge)} sta giudicando`, "xl"), { t: "list", items: list.map((x) => ({ name: x.label })) }] };
    }
    const rest = D.ids.filter((p) => p !== D.won);
    return { title, blocks: [
      ...(D.won ? [{ t: "card", label: `Punto a ${nm(g, D.won)}`, title: fill(D.black, D.picks[D.won]) } as Block] : [say(D.news, "lg", "warn")]), ...ref(w, "Avanti"),
      ...(rest.length ? [{ t: "list", title: D.won ? "Le altre" : "Le carte giocate", items: rest.map((p) => ({ name: cap(D.picks[p]), note: nm(g, p) })) } as Block] : []),
      { t: "list", title: "Punti", items: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })) }] };
  },
};
