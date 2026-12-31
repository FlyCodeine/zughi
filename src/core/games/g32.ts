import type { Block, Ctx, G, Game } from "../types";
import { end, go, nm, no, ref, needRef, say } from "../kit";
import { waiting } from "../testi";

type Band = { lo: number; hi: number };
type D = { round: number; q: string; unit: string; val: number; note: string; est: Record<string, number>; bands: Band[]; bets: Record<string, string>; best: number[]; gain: Record<string, number>; pts: Record<string, number> };
const d = (g: G) => g.d as D;
const CROWD = 30, WIDE = 6;

/** Legge un numero scritto all'italiana: 1.500 è millecinquecento, 1,5 è uno e mezzo. */
export function parseNum(raw: unknown): number | null {
  const s = String(raw ?? "").replace(/[\s'’]/g, "");
  const t = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", ".");
  return /^\d{1,12}(\.\d+)?$/.test(t) ? Number(t) : null;
}
/** Le stime più vicine alla risposta: possono essere due, una per lato. */
export function closest(vals: number[], v: number) { const m = Math.min(...vals.map((x) => Math.abs(x - v))); return [...new Set(vals.filter((x) => Math.abs(x - v) === m))]; }
/** Valori diversi, in ordine. Se sono troppi si raggruppano in cinque fasce. */
export function bands(vals: number[]): Band[] {
  const u = [...new Set(vals)].sort((a, b) => a - b);
  if (u.length <= WIDE) return u.map((x) => ({ lo: x, hi: x }));
  return Array.from({ length: 5 }, (_, i) => u.slice(Math.floor((i * u.length) / 5), Math.floor(((i + 1) * u.length) / 5))).map((l) => ({ lo: l[0], hi: l.at(-1)! }));
}
/** Gli anni si scrivono senza il punto delle migliaia. */
const fmt = (x: number, unit = "") => { const [a, b] = String(x).split("."); return (unit.startsWith("anno") ? a : a.replace(/\B(?=(\d{3})+(?!\d))/g, ".")) + (b ? `,${b}` : ""); };
const name = (b: Band, unit: string) => (b.lo === b.hi ? fmt(b.lo, unit) : `Da ${fmt(b.lo, unit)} a ${fmt(b.hi, unit)}`);

function ask(g: G, ctx: Ctx) { const c = ctx.draw("G32"); Object.assign(d(g), { round: d(g).round + 1, q: c.text, unit: c.unit, val: Number(c.val), note: c.note, est: {}, bands: [], bets: {}, best: [], gain: {} }); go(g, "WRITE", 45, ctx); }
function close(g: G, ctx: Ctx) {
  const D = d(g);
  D.bands = bands(Object.values(D.est));
  if (D.bands.length > 1 && g.players.length <= CROWD) return go(g, "BET", 30, ctx);
  score(g, ctx);
}
function score(g: G, ctx: Ctx) {
  const D = d(g), vals = Object.values(D.est);
  if (vals.length) {
    D.best = closest(vals, D.val);
    for (const p of g.players) {
      const b = D.bands[Number(D.bets[p] ?? -1)], n = (D.best.includes(D.est[p]) ? 2 : 0) + (b && D.best.some((x) => x >= b.lo && x <= b.hi) ? 1 : 0);
      if (n) { D.gain[p] = n; D.pts[p] += n; }
    }
  }
  go(g, "SHOW", null, ctx);
}

export const g32: Game = {
  id: "G32", modes: { one: false, many: true }, min: 3, max: 99,
  options: [{ id: "n", label: "Domande", choices: [{ v: "5", label: "5" }, { v: "8", label: "8" }, { v: "12", label: "12" }], def: "8" }],
  start(g, ctx) {
    g.d = { round: 0, q: "", unit: "", val: 0, note: "", est: {}, bands: [], bets: {}, best: [], gain: {}, pts: Object.fromEntries(g.players.map((p) => [p, 0])) } satisfies D;
    ask(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "SHOW") {
      if (a.k !== "next") no();
      needRef(w);
      if (D.round < Number(g.opts.n)) return ask(g, ctx);
      const max = Math.max(...g.players.map((p) => D.pts[p])), win = max ? g.players.filter((p) => D.pts[p] === max) : [];
      return end(g, { title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Nessun punto", reason: `Con ${max} punti dopo ${D.round} domande.`, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: [...g.players].sort((x, y) => D.pts[y] - D.pts[x]).slice(0, 20).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })) }, ctx);
    }
    if (!g.players.includes(w.id)) no();
    if (g.phase === "WRITE") {
      if (a.k !== "est" || D.est[w.id] !== undefined) no("Hai già risposto", "ALREADY");
      const n = parseNum(a.v);
      if (n === null) no("Scrivi solo un numero, per esempio 1500", "BAD_NUMBER");
      D.est[w.id] = n!;
      if (g.players.every((p) => D.est[p] !== undefined)) close(g, ctx);
      return;
    }
    if (a.k !== "bet" || !D.bands[Number(a.v)]) no();
    if (D.bets[w.id]) no("Hai già puntato", "ALREADY");
    D.bets[w.id] = String(Number(a.v));
    if (g.players.every((p) => D.bets[p])) score(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "WRITE") return close(g, ctx); if (g.phase === "BET") score(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    delete D.est[id]; delete D.bets[id]; delete D.pts[id];
    if (g.phase === "WRITE" && g.players.every((p) => D.est[p] !== undefined)) return close(g, ctx);
    if (g.phase === "BET" && g.players.every((p) => D.bets[p])) score(g, ctx);
  },
  view(g, w) {
    const D = d(g), me = w.id, seat = g.players.includes(me), title = `Domanda ${D.round} di ${g.opts.n}`, q = say(D.q, "xl"), big = g.players.length > 20;
    const late = (l: string[]): Block[] => (big ? [say(l.length > 1 ? `Mancano ${l.length} risposte.` : "Manca una risposta.")] : waiting(g, l));
    if (g.phase === "WRITE") return { title, blocks: [q, ...(!seat || D.est[me] !== undefined ? [...(seat ? [say(`Hai scritto ${fmt(D.est[me], D.unit)}.`, undefined, "ok")] : []), ...late(g.players.filter((p) => D.est[p] === undefined))] : [{ t: "input", k: "est", label: `La tua stima, in ${D.unit}`, confirm: "Invia", max: 16, num: true, auto: true, help: "A occhio. Vietato cercare." } as Block])] };
    if (g.phase === "BET") return { title, blocks: [say(D.q, "lg"), ...(!seat || D.bets[me] ? [say("Puntata fatta.", undefined, "ok"), ...late(g.players.filter((p) => !D.bets[p]))] : [{ t: "choose", k: "bet", prompt: "Quale stima è più vicina? Vale anche la tua.", options: D.bands.map((b, i) => ({ id: String(i), label: name(b, D.unit) })), confirm: "Punto qui" } as Block])] };
    const rank = g.players.filter((p) => D.est[p] !== undefined).sort((a, b) => Math.abs(D.est[a] - D.val) - Math.abs(D.est[b] - D.val));
    return { title, blocks: [say(D.q), say(`${fmt(D.val, D.unit)} ${D.unit.startsWith("anno") ? "" : D.unit}`.trim(), "xl"), ...(D.note ? [say(D.note)] : []), ...(seat ? [say(D.gain[me] ? `+${D.gain[me]} per te. Hai ${D.pts[me]} punti.` : `Niente punti stavolta. Ne hai ${D.pts[me]}.`, "lg", D.gain[me] ? "ok" : undefined)] : []), ...ref(w, D.round < Number(g.opts.n) ? "Prossima domanda" : "Chi ha vinto?"),
      { t: "list", title: "Le stime", items: rank.slice(0, big ? 10 : 20).map((p) => ({ name: nm(g, p), note: `${fmt(D.est[p], D.unit)}${D.gain[p] ? ` (+${D.gain[p]})` : ""}`, tone: D.best.includes(D.est[p]) ? "ok" : undefined })) }] };
  },
};
