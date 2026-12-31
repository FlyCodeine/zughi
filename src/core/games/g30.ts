import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";

export type Bid = { q: number; f: number };
type Rule = { full: boolean; pal: boolean; one: boolean; total: number };
/** Quantità minima ammessa per ogni faccia, 0 se la faccia non si può dichiarare. */
export function lowest(prev: Bid | null, r: Rule): number[] {
  return [0, 1, 2, 3, 4, 5, 6].map((f) => {
    if (!f || (f === 1 && !r.full)) return 0;
    let q: number;
    if (!prev) q = f === 1 && !r.pal && !r.one ? 0 : 1;
    // Nella mano speciale la faccia resta quella, salvo per chi ha un dado solo.
    else if (r.pal) q = f === prev.f || r.one ? prev.q + (f > prev.f ? 0 : 1) : 0;
    else if (f === 1) q = prev.f === 1 ? prev.q + 1 : Math.ceil(prev.q / 2);
    else if (prev.f === 1) q = prev.q * 2 + 1;
    else q = prev.q + (f > prev.f ? 0 : 1);
    return q <= r.total ? q : 0;
  });
}
export const count = (dice: Record<string, number[]>, f: number, wild: boolean) => Object.values(dice).flat().filter((x) => x === f || (wild && x === 1)).length;

type D = { n: Record<string, number>; dice: Record<string, number[]>; turn: string; bid: (Bid & { by: string }) | null; log: string[]; pal: boolean; first: Record<string, boolean>; start: number; all: number; hand: number; news: string; found: number; show: number; out: string[]; next: string };
const d = (g: G) => g.d as D;
const full = (g: G) => g.opts.rules === "perudo";
const alive = (g: G) => g.players.filter((p) => d(g).n[p] > 0);
const after = (g: G, p: string) => { const l = g.players, i = l.indexOf(p); for (let k = 1; k <= l.length; k++) { const q = l[(i + k) % l.length]; if (d(g).n[q] > 0) return q; } return p; };
const total = (D: D) => Object.values(D.n).reduce((a, b) => a + b, 0);
const FACE = ["", "assi", "due", "tre", "quattro", "cinque", "sei"], ONE = ["", "asso", "due", "tre", "quattro", "cinque", "sei"];
export const words = (b: Bid) => (b.q === 1 ? `un ${ONE[b.f]}` : `${b.q} ${b.f === 1 ? "assi" : `dadi da ${FACE[b.f]}`}`);
const rule = (g: G, p: string): Rule => ({ full: full(g), pal: d(g).pal, one: d(g).n[p] === 1, total: total(d(g)) });

function roll(g: G, from: string, pal: boolean, ctx: Ctx) {
  const D = d(g), live = alive(g);
  if (live.length <= 1) return finish(g, ctx);
  D.hand++;
  Object.assign(D, { dice: Object.fromEntries(live.map((p) => [p, Array.from({ length: D.n[p] }, () => 1 + ctx.rnd(6)).sort()])), turn: D.n[from] > 0 ? from : after(g, from), bid: null, log: [], pal: pal && live.length > 2 });
  go(g, "BID", 75, ctx);
}
function reveal(g: G, by: string, exact: boolean, ctx: Ctx) {
  const D = d(g), b = D.bid!, n = count(D.dice, b.f, !D.pal);
  Object.assign(D, { found: n, show: b.f, next: by });
  let pal = false;
  if (exact && n === b.q) { const more = D.n[by] < D.start; if (more) D.n[by]++; D.news = `Esatto! ${nm(g, by)} ${more ? "riprende un dado" : "non perde niente"}.`; }
  else {
    const loser = exact || n >= b.q ? by : b.by;
    D.next = loser;
    if (--D.n[loser] === 0) { D.out.push(loser); D.news = `${nm(g, loser)} perde l'ultimo dado ed è fuori.`; }
    else { D.news = `${nm(g, loser)} perde un dado.`; if (full(g) && D.n[loser] === 1 && !D.first[loser]) { D.first[loser] = true; pal = true; } }
  }
  D.news = `${exact ? `${nm(g, by)} dice «esatto»` : `${nm(g, by)} dubita`}. ${n === 1 ? "C'era" : "C'erano"} ${words({ q: n, f: b.f }).replace(/^0 /, "zero ")}. ${D.news}`;
  D.pal = pal;
  go(g, "SHOW", 45, ctx);
}
function finish(g: G, ctx: Ctx) {
  const D = d(g), win = alive(g), rank = [...win, ...[...D.out].reverse().filter((p) => g.players.includes(p))];
  end(g, { title: `Vince ${win.map((p) => nm(g, p)).join(", ")}`, reason: `Nessun altro ha più dadi, dopo ${D.hand} mani.`, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: rank.map((p, i) => ({ name: nm(g, p), note: `${i + 1}°` })) }, ctx);
}

export const g30: Game = {
  id: "G30", modes: { one: false, many: true }, min: 3, max: 6,
  how: [
    "Ognuno tira i propri dadi in segreto. Quelli di tutti contano insieme.",
    "A turno dichiarate quanti dadi con una certa faccia ci sono sul tavolo, per esempio «cinque dadi da tre». Ogni dichiarazione deve superare la precedente.",
    "Gli assi sono jolly: valgono come qualunque faccia.",
    "Se non ci credi, dubiti e si scoprono i dadi. Chi ha torto ne perde uno. Vince chi resta per ultimo.",
  ],
  options: [
    { id: "rules", label: "Regole", choices: [{ v: "perudo", label: "Complete" }, { v: "base", label: "Semplici" }], def: "perudo", help: "Complete: si dichiarano anche gli assi, si può dire «esatto» e c'è una mano speciale quando qualcuno resta con un dado." },
    { id: "dice", label: "Dadi a testa", choices: [{ v: "3", label: "3, veloce" }, { v: "5", label: "5" }], def: "5" },
  ],
  start(g, ctx) {
    const k = Number(g.opts.dice), all = <T>(v: T) => Object.fromEntries(g.players.map((p) => [p, v]));
    g.d = { n: all(k), dice: {}, turn: "", bid: null, log: [], pal: false, first: all(false), start: k, all: k * g.players.length, hand: 0, news: "", found: 0, show: 0, out: [], next: "" } satisfies D;
    roll(g, shuffle(g.players, ctx)[0], false, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "SHOW") { if (a.k !== "next") no(); needRef(w); return roll(g, D.next, D.pal, ctx); }
    if (w.id !== D.turn) no("Non tocca a te");
    if (a.k === "doubt" || a.k === "exact") {
      if (!D.bid || (a.k === "exact" && !canExact(g))) no();
      return reveal(g, w.id, a.k === "exact", ctx);
    }
    const m = /^(\d{1,2}),([1-6])$/.exec(a.v ?? ""), q = Number(m?.[1]), f = Number(m?.[2]);
    if (a.k !== "bid" || !m) no();
    const low = lowest(D.bid, rule(g, w.id))[f];
    if (!low || q < low || q > total(D)) no("Devi superare la dichiarazione di prima", "LOW_BID");
    D.bid = { q, f, by: w.id };
    D.log.push(`${nm(g, w.id)}: ${words(D.bid)}`);
    D.turn = after(g, w.id);
    go(g, "BID", 75, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "SHOW") return roll(g, D.next, D.pal, ctx);
    if (D.bid) return reveal(g, D.turn, false, ctx);
    D.bid = { q: 1, f: 2, by: D.turn };
    D.log.push(`${nm(g, D.turn)}: ${words(D.bid)}`);
    D.turn = after(g, D.turn);
    go(g, "BID", 75, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g), had = D.n[id] > 0, nxt = after(g, id), from = g.phase === "SHOW" ? D.next : D.turn;
    g.players = g.players.filter((p) => p !== id);
    delete D.n[id]; delete D.dice[id];
    if (!had && g.phase === "BID") return;
    if (g.phase === "SHOW") { if (D.next === id) D.next = nxt; return; }
    // Mancano i suoi dadi: la mano ricomincia.
    roll(g, from === id ? nxt : from, false, ctx);
  },
  view(g, w) {
    const D = d(g), title = `Mano ${D.hand}`, own = D.dice[w.id];
    const count_: Block = { t: "list", title: `Dadi in gioco: ${total(D)}`, items: g.players.map((p) => ({ name: nm(g, p), note: D.n[p] ? String(D.n[p]) : "fuori" })) };
    if (g.phase === "SHOW") return { title, blocks: [say(D.news, "lg"), ...(D.bid ? [say(`${nm(g, D.bid.by)} aveva dichiarato ${words(D.bid)}.`)] : []), { t: "dice", hit: D.dice && wasWild(D) ? [D.show, 1] : [D.show], rows: Object.keys(D.dice).map((p) => ({ name: nm(g, p), dice: D.dice[p] })) }, ...ref(w, alive(g).length > 1 ? "Prossima mano" : "Chi ha vinto?"), ...(D.pal && alive(g).length > 2 ? [say("La prossima è una mano speciale: gli assi non sono jolly e la faccia non cambia.", undefined, "warn")] : []), count_] };
    const cover = own ? { label: "I tuoi dadi", blocks: [{ t: "dice", rows: [{ dice: own }] } as Block], hold: true } : undefined;
    const head = [...(D.bid ? [say(`${nm(g, D.bid.by)} dichiara ${words(D.bid)}`, "xl")] : []), ...(D.pal ? [say("Mano speciale: gli assi non sono jolly. Può cambiare faccia solo chi ha un dado.", undefined, "warn")] : [])];
    if (w.id === D.turn) {
      const min = lowest(D.bid, rule(g, w.id)), can = min.some(Boolean), items = D.bid ? [{ label: "Dubito", act: { k: "doubt" }, main: !can, ask: "Sicuro? Tocca ancora" }, ...(canExact(g) ? [{ label: "Esatto", act: { k: "exact" }, ask: "Proprio quel numero? Tocca ancora" }] : [])] : [];
      return { title, cover, blocks: [...head, say(D.bid ? "Tocca a te: rilancia o dubita." : "Cominci tu. Quanti ce ne sono sul tavolo?", D.bid ? "lg" : "xl"), ...(can ? [{ t: "bid", k: "bid", min, max: total(D), face: D.bid?.f ?? 2, confirm: "Dichiaro" } as Block] : []), ...(items.length ? [{ t: "buttons", items } as Block] : []), count_] };
    }
    return { title, cover, blocks: [...head, say(`${D.bid ? "Risponde" : "Comincia"} ${nm(g, D.turn)}.`, D.bid ? "lg" : "xl"), ...(D.n[w.id] ? [] : [say("Sei fuori. Goditi lo spettacolo.")]), ...(D.log.length > 1 ? [{ t: "list", title: "Dichiarazioni", items: D.log.slice(-5).map((x) => ({ name: x })) } as Block] : []), count_] };
  },
};
/** «Esatto» si può dire finché è in gioco più di metà dei dadi. */
function canExact(g: G) { const D = d(g); return full(g) && !!D.bid && total(D) * 2 > D.all; }
/** Dopo la rivelazione `pal` riguarda la mano dopo: se il conteggio non torna senza assi, erano jolly. */
const wasWild = (D: D) => D.found !== count(D.dice, D.show, false);
