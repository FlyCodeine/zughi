import type { Block, Ctx, G, Game } from "../types";
import { end, go, leaders, needRef, nm, no, pick, ref, say, shuffle } from "../kit";

type Q = { id: string; a: string; b: string };
type D = { alive: string[]; q: Q; ch: Record<string, string>; stall: number; next: Q[]; news: string; tone: "ok" | "warn" | "bad"; pairs: [string, string][]; again: boolean; adv: string[]; round: number };
const RPS = ["Sasso", "Carta", "Forbice"];

function finish(g: G, ctx: Ctx) {
  const w = (g.d as D).alive;
  end(g, {
    title: w.length > 1 ? `Vincono ${w.map((p) => nm(g, p)).join(" e ")}` : `Vince ${nm(g, w[0])}`,
    reason: w.length > 1 ? "In due non esiste più una minoranza." : "Resta da solo contro la maggioranza.",
    winners: w, points: Object.fromEntries(w.map((p) => [p, 1])),
  }, ctx);
}

function show(g: G, news: string, tone: D["tone"], ctx: Ctx) {
  const D = g.d as D;
  Object.assign(D, { news, tone });
  if (D.alive.length <= 2) return finish(g, ctx);
  go(g, "SHOW", 6, ctx);
}

function duel(g: G, ctx: Ctx) {
  const D = g.d as D;
  const p = shuffle(D.alive, ctx);
  D.adv = p.length % 2 ? [p.pop()!] : [];
  D.pairs = [];
  for (let i = 0; i < p.length; i += 2) D.pairs.push([p[i], p[i + 1]]);
  D.again = false;
  D.ch = {};
  go(g, "DUEL", 10, ctx);
}

function duelClose(g: G, ctx: Ctx) {
  const D = g.d as D, tie: [string, string][] = [];
  for (const [a, b] of D.pairs) {
    const x = D.ch[a], y = D.ch[b];
    if (x === y) { if (D.again) D.adv.push(pick([a, b], ctx)); else tie.push([a, b]); }
    else if (!x) D.adv.push(b);
    else if (!y) D.adv.push(a);
    else D.adv.push((Number(x) - Number(y) + 3) % 3 === 1 ? a : b);
  }
  D.ch = {};
  if (tie.length) { D.pairs = tie; D.again = true; return go(g, "DUEL", 10, ctx); }
  D.alive = g.players.filter((p) => D.adv.includes(p));
  D.stall = 0;
  show(g, `Duelli finiti: restano in ${D.alive.length}.`, "ok", ctx);
}

export const g33: Game = {
  id: "G33", modes: { one: false, many: true }, min: 5, max: 99, options: [],
  how: [
    "Due opzioni, si vota in segreto. Resta in gioco solo chi ha scelto la meno votata.",
    "Prima di ogni voto avete quarantacinque secondi per promettere, convincere e mentire.",
    "Chi non vota è fuori. In parità restano tutti e si cambia domanda.",
    "Chi è fuori sceglie il dilemma successivo. Si vince in uno o in due.",
  ],
  start(g, ctx) {
    g.d = { alive: [...g.players], q: ctx.draw("G33"), ch: {}, stall: 0, next: [], news: "", tone: "ok", pairs: [], again: false, adv: [], round: 1 } satisfies D;
    go(g, "TALK", 45, ctx);
  },
  act(g, w, a, ctx) {
    const D = g.d as D;
    if (g.phase === "TALK") {
      if (a.k !== "next") no();
      needRef(w);
      return this.expire(g, ctx);
    }
    if (a.k !== "ch") no();
    if (D.ch[w.id]) no("Hai già scelto", "ALREADY");
    if (g.phase === "VOTE") {
      if (!D.alive.includes(w.id) || !["a", "b"].includes(a.v!)) no("Votano solo i superstiti");
      D.ch[w.id] = a.v!;
      if (D.alive.every((p) => D.ch[p])) this.expire(g, ctx);
    } else if (g.phase === "PICKQ") {
      if (D.alive.includes(w.id) || !g.players.includes(w.id) || !D.next.some((q) => q.id === a.v)) no("Scelgono gli esclusi");
      D.ch[w.id] = a.v!;
      if (g.players.every((p) => D.alive.includes(p) || D.ch[p])) this.expire(g, ctx);
    } else if (g.phase === "DUEL") {
      if (!D.pairs.some((p) => p.includes(w.id)) || !["0", "1", "2"].includes(a.v!)) no();
      D.ch[w.id] = a.v!;
      if (D.pairs.flat().every((p) => D.ch[p])) duelClose(g, ctx);
    } else no();
  },
  expire(g, ctx) {
    const D = g.d as D;
    switch (g.phase) {
      case "TALK": D.ch = {}; return go(g, "VOTE", 10, ctx);
      case "VOTE": {
        const voters = D.alive.filter((p) => D.ch[p]);
        const A = voters.filter((p) => D.ch[p] === "a"), B = voters.filter((p) => D.ch[p] === "b");
        D.ch = {};
        if (!voters.length) { D.stall++; return show(g, "Nessuno ha votato: si rifà.", "warn", ctx); }
        D.alive = voters;
        if (voters.length <= 2) return finish(g, ctx);
        if (A.length === B.length || !A.length || !B.length) {
          D.stall++;
          return show(g, A.length === B.length ? `Parità, ${A.length} a ${B.length}. Nessuna minoranza.` : "Tutti dalla stessa parte. Nessuna minoranza.", "warn", ctx);
        }
        D.stall = 0;
        const min = A.length < B.length ? A : B;
        D.alive = min;
        return show(g, `«${min === A ? D.q.a : D.q.b}» era la minoranza: ${min.length} contro ${voters.length - min.length}.`, "ok", ctx);
      }
      case "SHOW":
        if (D.stall >= 3) return duel(g, ctx);
        D.next = [ctx.draw("G33"), ctx.draw("G33"), ctx.draw("G33")];
        D.ch = {};
        if (D.alive.length === g.players.length) { D.q = pick(D.next, ctx); D.round++; return go(g, "TALK", 45, ctx); }
        return go(g, "PICKQ", 10, ctx);
      case "PICKQ": {
        const top = leaders(Object.values(D.ch));
        const won = top.length ? pick(top, ctx) : pick(D.next, ctx).id;
        D.q = D.next.find((q) => q.id === won)!;
        D.ch = {};
        D.round++;
        return go(g, "TALK", 45, ctx);
      }
      case "DUEL": return duelClose(g, ctx);
    }
  },
  leave(g, id, ctx) {
    const D = g.d as D;
    g.players = g.players.filter((p) => p !== id);
    D.alive = D.alive.filter((p) => p !== id);
    D.adv = D.adv.filter((p) => p !== id);
    delete D.ch[id];
    const pair = D.pairs.find((p) => p.includes(id));
    if (g.phase === "DUEL" && pair) {
      D.adv.push(pair.find((p) => p !== id)!);
      D.pairs = D.pairs.filter((p) => p !== pair);
      if (!D.pairs.length) return duelClose(g, ctx);
    }
    if (D.alive.length <= 2 && D.alive.length > 0) finish(g, ctx);
  },
  view(g, w) {
    const D = g.d as D, inGame = D.alive.includes(w.id);
    const title = `In gioco: ${D.alive.length}`;
    const side = say(`${D.q.a} o ${D.q.b}?`, "xl");
    const pickBtns = (o: [string, string][]): Block => ({ t: "buttons", items: o.map(([v, label]) => ({ label, act: { k: "ch", v }, main: true })) });
    const done = say("Scelta registrata.", undefined, "ok");
    const out = say("Sei fuori, ma puoi ancora confondere gli altri.");
    if (g.phase === "TALK") return { title, blocks: [side, say("Promettete, convincete, mentite. Poi si vota: resta la minoranza."), ...(inGame ? [] : [out]), ...ref(w, "Votate subito")] };
    if (g.phase === "VOTE") return { title, blocks: [side, inGame ? (D.ch[w.id] ? done : pickBtns([["a", D.q.a], ["b", D.q.b]])) : say("Votano i superstiti.")] };
    if (g.phase === "SHOW") return { title, blocks: [say(D.news, "xl", D.tone), ...(g.players.includes(w.id) ? [say(inGame ? "Sei ancora in gioco." : "Sei fuori.", "lg", inGame ? "ok" : "bad")] : [])] };
    if (g.phase === "PICKQ") return { title: "Il prossimo dilemma", blocks: [inGame ? say("Gli esclusi stanno scegliendo il prossimo dilemma.", "lg") : D.ch[w.id] ? done : pickBtns(D.next.map((q) => [q.id, `${q.a} o ${q.b}`]))] };
    const pair = D.pairs.find((p) => p.includes(w.id));
    return { title: "Spareggio", blocks: pair ? [say(`Contro ${nm(g, pair.find((p) => p !== w.id)!)}`, "xl"), D.ch[w.id] ? done : pickBtns(RPS.map((r, i) => [String(i), r]))] : [say("Duelli in corso.", "lg"), ...(D.adv.includes(w.id) ? [say("Sei già passato.", undefined, "ok")] : [])] };
  },
};
