import type { Block, Ctx, G, Game } from "../types";
import { end, go, nm, no, say, shuffle } from "../kit";
import { line, waiting } from "../testi";

type D = { text: Record<string, string[]>; queue: string[]; who: string; done: number; total: number; mix: number[]; votes: Record<string, string>; pts: Record<string, number>; gain: Record<string, number>; log: string[] };
const d = (g: G) => g.d as D;
const ASK = ["Una cosa vera su di te", "Un'altra cosa vera", "E adesso una bugia"];
const HELP = ["Meglio se sembra falsa: un lavoro strano, un incontro, una figuraccia.", "Una che nessuno al tavolo conosce.", "Falsa ma credibile. Niente di verificabile guardandoti."];
const LIE = 2;
const ready = (g: G) => g.players.filter((p) => (d(g).text[p]?.length ?? 0) === 3);
const voters = (g: G) => g.players.filter((p) => p !== d(g).who);

function begin(g: G, ctx: Ctx) { const D = d(g); D.queue = shuffle(ready(g), ctx); D.total = D.queue.length; next(g, ctx); }
function next(g: G, ctx: Ctx) {
  const D = d(g), who = D.queue.shift();
  if (!who) return finish(g, ctx);
  Object.assign(D, { who, done: D.done + 1, mix: shuffle([0, 1, 2], ctx), votes: {}, gain: {} });
  go(g, "ASK", 90, ctx);
}
function reveal(g: G, ctx: Ctx) {
  const D = d(g), add = (p: string) => { D.pts[p]++; D.gain[p] = (D.gain[p] ?? 0) + 1; };
  for (const p of voters(g)) if (D.votes[p]) add(D.votes[p] === String(LIE) ? p : D.who);
  D.log.push(`${nm(g, D.who)} mentiva su: ${D.text[D.who][LIE]}`);
  go(g, "SHOW", null, ctx);
}
function finish(g: G, ctx: Ctx) {
  const D = d(g), max = Math.max(...g.players.map((p) => D.pts[p])), win = max ? g.players.filter((p) => D.pts[p] === max) : [];
  if (!D.total) return end(g, { title: "Partita annullata", reason: "Nessuno ha scritto le tre frasi in tempo.", winners: [], void: true }, ctx);
  end(g, { title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Nessun punto", reason: max ? `Con ${max} ${max === 1 ? "punto" : "punti"}, fra bugie scoperte e bugie bevute dagli altri.` : "Nessuno ha votato.", winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })), log: D.log }, ctx);
}

export const g26: Game = {
  id: "G26", modes: { one: false, many: true }, min: 3, max: 10, options: [],
  start(g, ctx) {
    g.d = { text: {}, queue: [], who: "", done: 0, total: 0, mix: [0, 1, 2], votes: {}, pts: Object.fromEntries(g.players.map((p) => [p, 0])), gain: {}, log: [] } satisfies D;
    go(g, "WRITE", 300, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (!g.players.includes(w.id) && !(a.k === "next" && w.ref)) no();
    if (g.phase === "WRITE") {
      const mine = (D.text[w.id] ??= []);
      if (a.k !== "ph" || mine.length >= 3) no("Hai già scritto tutto", "ALREADY");
      mine.push(line(a.v, 120));
      if (ready(g).length === g.players.length) begin(g, ctx);
      return;
    }
    if (g.phase === "VOTE") {
      if (a.k !== "lie" || w.id === D.who || !["0", "1", "2"].includes(a.v!)) no();
      if (D.votes[w.id]) no("Hai già votato", "ALREADY");
      D.votes[w.id] = a.v!;
      if (voters(g).every((p) => D.votes[p])) reveal(g, ctx);
      return;
    }
    if (a.k !== "next" || (!w.ref && w.id !== D.who)) no();
    if (g.phase === "ASK") return go(g, "VOTE", 40, ctx);
    next(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "WRITE") return begin(g, ctx); if (g.phase === "ASK") return go(g, "VOTE", 40, ctx); if (g.phase === "VOTE") reveal(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    D.queue = D.queue.filter((p) => p !== id);
    delete D.votes[id];
    if (g.phase === "WRITE") { if (ready(g).length === g.players.length) begin(g, ctx); return; }
    if (D.who === id) return next(g, ctx);
    if (g.phase === "VOTE" && voters(g).every((p) => D.votes[p])) reveal(g, ctx);
  },
  view(g, w) {
    const D = d(g), me = w.id;
    if (g.phase === "WRITE") {
      const n = D.text[me]?.length ?? 0, title = "Due verità e una bugia";
      if (!g.players.includes(me) || n >= 3) return { title, blocks: [say("Fatto. Ripassa la faccia da innocente.", "lg", "ok"), ...waiting(g, g.players.filter((p) => !ready(g).includes(p)))] };
      return { title, blocks: [say(ASK[n], "xl"), { t: "input", k: "ph", label: `Frase ${n + 1} di 3`, confirm: "Avanti", max: 120, help: HELP[n], long: true, auto: true }] };
    }
    const title = `Persona ${D.done} di ${D.total}`, name = nm(g, D.who), author = me === D.who, said = D.mix.map((i) => ({ id: String(i), label: D.text[D.who][i] })), can = w.ref || author, nextBtn = (label: string): Block[] => (can ? [{ t: "buttons", items: [{ label, act: { k: "next" }, main: true }] }] : []);
    if (g.phase === "ASK") return { title, blocks: [say(author ? "Tocca a te" : `Tocca a ${name}`, "xl"), say(author ? "Leggi le tre frasi ad alta voce. Gli altri ti fanno tre domande: rispondi, anche mentendo." : "Fate tre domande in tutto. Poi si vota."), { t: "list", items: said.map((x, i) => ({ name: `${i + 1}. ${x.label}` })) }, ...nextBtn("Si vota")] };
    if (g.phase === "VOTE") return { title, blocks: author || !g.players.includes(me) || D.votes[me] ? [say(author ? "Stanno votando. Resta impassibile." : "Voto registrato.", "lg"), ...waiting(g, voters(g).filter((p) => !D.votes[p]))] : [{ t: "choose", k: "lie", prompt: `Quale bugia ha detto ${name}?`, options: said, wide: true, confirm: "È questa" }] };
    const right = voters(g).filter((p) => D.votes[p] === String(LIE));
    return { title, blocks: [say(`La bugia: «${D.text[D.who][LIE]}»`, "xl"), say(right.length ? `Scoperta da ${right.map((p) => nm(g, p)).join(", ")}.` : "Non se n'è accorto nessuno!", "lg", right.length ? undefined : "ok"), ...nextBtn(D.queue.length ? "La prossima persona" : "Chi ha vinto?"), { t: "list", title: "Punti", items: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: `${D.pts[p]}${D.gain[p] ? ` (+${D.gain[p]})` : ""}` })) }] };
  },
};
