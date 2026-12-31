import type { Act, Block, Ctx, G, Game, OptionDef, Who } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { allDone, waiting } from "../testi";

/** Sfida a due sulla stessa domanda: gli altri votano senza sapere chi ha scritto cosa. */
export type Duel = { q: string; who: [string, string]; ans: Record<string, string>; votes: Record<string, string> };
export type DD = { round: number; rounds: number; duels: Duel[]; i: number; pts: Record<string, number>; gain: Record<string, number>; best: { text: string; q: string; by: string; votes: number } | null; big: { q: string; ans: Record<string, string>; votes: Record<string, string>; ids: string[] } | null; x: any };
const d = (g: G) => g.d as DD;

export type Kind = {
  id: string; max: number; how: string[]; options: OptionDef[];
  rounds: (g: G) => number;
  question: (g: G, ctx: Ctx) => string;
  /** Fase preparatoria prima di ogni manche. Quando ha finito chiama `begin`. */
  before?: { start(g: G, ctx: Ctx): void; act(g: G, w: Who, a: Act, ctx: Ctx): void; expire(g: G, ctx: Ctx): void; leave(g: G, ctx: Ctx): void; view(g: G, w: Who): { title: string; blocks: Block[] } };
  seconds: number;
  /** `n` è 1 o 2 nelle manche, 0 nella domanda finale. */
  field: (g: G, p: string, n: number) => Block;
  read: (g: G, p: string, i: number, v: unknown) => string;
  /** Domanda finale uguale per tutti. */
  final?: boolean;
};

const mine = (D: DD, p: string) => D.duels.map((x, i) => ({ x, i })).filter(({ x }) => x.who.includes(p) && !x.ans[p]);
const voters = (g: G) => { const x = d(g).duels[d(g).i]; return g.players.filter((p) => !x.who.includes(p)); };
const add = (D: DD, p: string, n: number) => { if (p in D.pts) { D.pts[p] += n; D.gain[p] = (D.gain[p] ?? 0) + n; } };
const count = (votes: Record<string, string>, v: string) => Object.values(votes).filter((x) => x === v).length;
/** Un punto a voto. Chi li prende tutti, se sono almeno due, ne ha altri due. */
export function gains(a: number, b: number): [number, number] { return [a + (a > 1 && !b ? 2 : 0), b + (b > 1 && !a ? 2 : 0)]; }

export function begin(g: G, k: Kind, ctx: Ctx) {
  const D = d(g), order = shuffle(g.players, ctx);
  D.duels = order.map((p, i) => ({ q: k.question(g, ctx), who: [p, order[(i + 1) % order.length]], ans: {}, votes: {} }));
  D.i = -1;
  go(g, "WRITE", k.seconds, ctx);
}

export function duelGame(k: Kind): Game {
  const round = (g: G, ctx: Ctx) => { d(g).round++; if (k.before) k.before.start(g, ctx); else begin(g, k, ctx); };
  const next = (g: G, ctx: Ctx): void => {
    const D = d(g);
    D.gain = {};
    while (++D.i < D.duels.length) {
      const x = D.duels[D.i], n = Object.keys(x.ans).length;
      if (n === 2) return go(g, "VOTE", 40, ctx);
      // Chi ha risposto da solo prende un punto senza sfida.
      if (n === 1) add(D, Object.keys(x.ans)[0], D.round);
    }
    if (D.round < D.rounds) return round(g, ctx);
    if (k.final) { D.big = { q: k.question(g, ctx), ans: {}, votes: {}, ids: [] }; return go(g, "FINAL", 60, ctx); }
    finish(g, ctx);
  };
  const close = (g: G, ctx: Ctx) => {
    const D = d(g), x = D.duels[D.i], v = [count(x.votes, "0"), count(x.votes, "1")] as const, win = gains(v[0], v[1]);
    D.gain = {};
    x.who.forEach((p, i) => { add(D, p, win[i] * D.round); if (v[i] > (D.best?.votes ?? 0)) D.best = { text: x.ans[p], q: x.q, by: p, votes: v[i] }; });
    go(g, "SHOW", 25, ctx);
  };
  const poll = (g: G, ctx: Ctx) => {
    const D = d(g), b = D.big!;
    b.ids = shuffle(Object.keys(b.ans), ctx);
    D.gain = {};
    if (b.ids.length < 3) return finish(g, ctx);
    go(g, "FVOTE", 50, ctx);
  };
  const tallyBig = (g: G, ctx: Ctx) => {
    const D = d(g), b = D.big!;
    b.ids.forEach((p) => { const n = count(b.votes, p); add(D, p, n * 3); if (n > (D.best?.votes ?? 0)) D.best = { text: b.ans[p], q: b.q, by: p, votes: n }; });
    go(g, "FSHOW", 30, ctx);
  };
  const finish = (g: G, ctx: Ctx) => {
    const D = d(g), top = Math.max(...g.players.map((p) => D.pts[p])), win = top > 0 ? g.players.filter((p) => D.pts[p] === top) : [];
    end(g, {
      title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Nessuno ha fatto ridere nessuno", reason: win.length ? `Con ${top} punti.` : "Zero punti per tutti.", winners: win, points: Object.fromEntries(win.map((p) => [p, 1])),
      extra: D.best ? [{ t: "card", label: `La più votata, di ${nm(g, D.best.by)}`, title: D.best.text, body: D.best.q }] : [],
      reveal: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })),
    }, ctx);
  };
  const check = (g: G, ctx: Ctx) => {
    const D = d(g);
    if (g.phase === "WRITE" && allDone(g, (p) => !mine(D, p).length)) next(g, ctx);
    else if (g.phase === "VOTE" && voters(g).every((p) => D.duels[D.i].votes[p])) close(g, ctx);
    else if (g.phase === "FINAL" && allDone(g, (p) => !!D.big!.ans[p])) poll(g, ctx);
    else if (g.phase === "FVOTE" && allDone(g, (p) => !!D.big!.votes[p])) tallyBig(g, ctx);
  };
  const table = (g: G): Block => { const D = d(g); return { t: "list", title: "Punti", items: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: `${D.pts[p]}${D.gain[p] ? ` (+${D.gain[p]})` : ""}` })) }; };
  const votesOf = (n: number) => (n === 1 ? "1 voto" : `${n} voti`);

  return {
    id: k.id, modes: { one: false, many: true }, min: 3, max: k.max, how: k.how, options: k.options,
    start(g, ctx) {
      g.d = { round: 0, rounds: k.rounds(g), duels: [], i: -1, pts: Object.fromEntries(g.players.map((p) => [p, 0])), gain: {}, best: null, big: null, x: {} } satisfies DD;
      round(g, ctx);
    },
    act(g, w, a, ctx) {
      const D = d(g), seat = g.players.includes(w.id);
      if (g.phase === "PREP") return k.before!.act(g, w, a, ctx);
      if (g.phase === "SHOW" || g.phase === "FSHOW") { if (a.k !== "next") no(); needRef(w); return g.phase === "SHOW" ? next(g, ctx) : finish(g, ctx); }
      if (!seat) no();
      if (g.phase === "WRITE") {
        const x = mine(D, w.id)[0];
        if (!x) no("Hai già risposto", "ALREADY");
        if (a.k !== "ans") no();
        x.x.ans[w.id] = k.read(g, w.id, x.i, a.v);
      } else if (g.phase === "VOTE") {
        const x = D.duels[D.i];
        if (x.who.includes(w.id)) no("Una delle due è tua: non puoi votare");
        if (x.votes[w.id]) no("Hai già votato", "ALREADY");
        if (a.k !== "vote" || !["0", "1"].includes(a.v!)) no();
        x.votes[w.id] = a.v!;
      } else if (g.phase === "FINAL") {
        if (D.big!.ans[w.id]) no("Hai già risposto", "ALREADY");
        if (a.k !== "ans") no();
        D.big!.ans[w.id] = k.read(g, w.id, -1, a.v);
      } else {
        const b = D.big!, p = b.ids[Number(a.v)];
        if (b.votes[w.id]) no("Hai già votato", "ALREADY");
        if (a.k !== "vote" || !p) no();
        if (p === w.id) no("Questa è la tua: vota un'altra", "SELF");
        b.votes[w.id] = p;
      }
      check(g, ctx);
    },
    expire(g, ctx) {
      switch (g.phase) {
        case "PREP": return k.before!.expire(g, ctx);
        case "WRITE": case "SHOW": return next(g, ctx);
        case "VOTE": return close(g, ctx);
        case "FINAL": return poll(g, ctx);
        case "FVOTE": return tallyBig(g, ctx);
        case "FSHOW": return finish(g, ctx);
      }
    },
    leave(g, id, ctx) {
      g.players = g.players.filter((p) => p !== id);
      delete d(g).pts[id];
      if (g.phase === "PREP") return k.before!.leave(g, ctx);
      check(g, ctx);
    },
    view(g, w) {
      const D = d(g), seat = g.players.includes(w.id), manche = D.rounds > 1 ? `Manche ${D.round}` : "Le risposte";
      if (g.phase === "PREP") return k.before!.view(g, w);
      if (g.phase === "WRITE") {
        const left = seat ? mine(D, w.id) : [];
        if (!left.length) return { title: manche, blocks: [say(seat ? "Fatto. Aspettiamo gli altri." : "Stanno scrivendo.", "lg", seat ? "ok" : undefined), ...waiting(g, g.players.filter((p) => mine(D, p).length))] };
        return { title: manche, blocks: [say(left.length === 2 ? "Prima di due." : "L'ultima.", "sm"), say(left[0].x.q, "xl"), k.field(g, w.id, 3 - left.length)] };
      }
      if (g.phase === "FINAL") {
        if (!seat || D.big!.ans[w.id]) return { title: "Gran finale", blocks: [say(D.big!.q, "xl"), ...waiting(g, g.players.filter((p) => !D.big!.ans[p]))] };
        return { title: "Gran finale", blocks: [say("Stessa domanda per tutti. Ogni voto vale tre punti.", "sm"), say(D.big!.q, "xl"), k.field(g, w.id, 0)] };
      }
      if (g.phase === "FVOTE") {
        const b = D.big!;
        if (!seat || b.votes[w.id]) return { title: "Gran finale", blocks: [say(b.q, "xl"), ...waiting(g, g.players.filter((p) => !b.votes[p]))] };
        return { title: "Gran finale", blocks: [say(b.q, "xl"), { t: "choose", k: "vote", wide: true, prompt: "Qual è la migliore? Non puoi votare la tua.", options: b.ids.map((p, i) => ({ id: String(i), label: b.ans[p] })).filter((_, i) => b.ids[i] !== w.id), confirm: "Voto questa" }] };
      }
      if (g.phase === "FSHOW") {
        const b = D.big!, n = (p: string) => count(b.votes, p);
        return { title: "Gran finale", blocks: [say(b.q, "lg"), ...ref(w, "Chi ha vinto?"), { t: "list", title: "I voti", items: [...b.ids].sort((x, y) => n(y) - n(x)).map((p) => ({ name: b.ans[p], sub: nm(g, p), note: votesOf(n(p)) })) }, table(g)] };
      }
      const x = D.duels[D.i], title = `${manche}, sfida ${D.i + 1} di ${D.duels.length}`;
      if (g.phase === "SHOW") {
        const v = ["0", "1"].map((s) => count(x.votes, s)), left = D.i < D.duels.length - 1 || D.round < D.rounds || k.final;
        return { title, blocks: [say(x.q, "lg"),
          ...x.who.map((p, i) => ({ t: "card", label: `${nm(g, p)}, ${votesOf(v[i])}`, title: x.ans[p], body: v[i] > 1 && !v[1 - i] ? "Cappotto: punti in più." : undefined }) as Block),
          ...ref(w, left ? "Avanti" : "Chi ha vinto?"), table(g)] };
      }
      const two = x.who.map((p, i) => ({ id: String(i), label: x.ans[p] }));
      if (seat && !x.who.includes(w.id) && !x.votes[w.id]) return { title, blocks: [say(x.q, "xl"), { t: "choose", k: "vote", wide: true, prompt: "Quale fa più ridere?", options: two, confirm: "Voto questa" }] };
      return { title, blocks: [say(x.q, "xl"), ...two.map((o) => ({ t: "card", title: o.label }) as Block), say(x.who.includes(w.id) ? "Una di queste è tua. Fai finta di niente." : seat ? "Voto registrato." : "Stanno votando."), ...waiting(g, voters(g).filter((p) => !x.votes[p]))] };
    },
  };
}
