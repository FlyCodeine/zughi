import type { Block, Ctx, G, Game } from "../types";
import { end, go, leaders, needRef, nm, no, opts, say, shuffle, tally } from "../kit";

const N = 15;
type D = { n: number; card: string; cands: string[]; votes: Record<string, string>; bag: string[]; won: Record<string, number>; total: Record<string, number>; seen: string[]; seer: Record<string, number>; out: string[]; podium: [string, number][] };

function next(g: G, ctx: Ctx) {
  const D = g.d as D;
  if (D.n >= N) return finish(g, ctx);
  D.n++;
  D.card = ctx.draw("G24").text;
  if (g.one) return go(g, "ASK", null, ctx);
  const free = g.players.filter((p) => !D.out.includes(p));
  if (free.length < 2) return finish(g, ctx);
  // Chi ha vinto tre volte di fila salta una frase, poi la serie riparte.
  let ok = free.filter((p) => (D.won[p] ?? 0) < 3);
  for (const p of free) if ((D.won[p] ?? 0) >= 3) D.won[p] = 0;
  if (ok.length < 2) ok = free;
  if (g.players.length > 30) {
    const picked: string[] = [];
    D.bag = D.bag.filter((p) => ok.includes(p));
    while (picked.length < Math.min(5, ok.length)) {
      if (!D.bag.length) D.bag = shuffle(ok.filter((p) => !picked.includes(p)), ctx);
      picked.push(D.bag.pop()!);
    }
    ok = picked;
  }
  D.cands = ok;
  D.seen = [...new Set([...D.seen, ...ok])];
  D.votes = {};
  go(g, "ASK", 30, ctx);
}

function finish(g: G, ctx: Ctx) {
  const D = g.d as D;
  if (g.one) return end(g, { title: "Fine delle frasi", reason: "Ora sapete chi siete davvero.", winners: [] }, ctx);
  const best = (m: Record<string, number>) => { const x = Math.max(0, ...Object.values(m)); return x ? Object.keys(m).filter((k) => m[k] === x) : []; };
  const names = (l: string[]) => l.map((p) => nm(g, p)).join(", ");
  const seer = best(D.seer).filter((p) => g.players.includes(p)), top = best(D.total), never = D.seen.filter((p) => !D.total[p]);
  end(g, {
    title: seer.length ? `Il veggente: ${names(seer)}` : "Fine delle frasi",
    reason: seer.length ? `Ha votato come la maggioranza ${D.seer[seer[0]]} volte.` : "Nessun voto registrato.",
    winners: seer, points: D.seer,
    reveal: [...(top.length ? [{ name: "Il più nominato", note: `${names(top)}, ${D.total[top[0]]} voti` }] : []), ...(never.length ? [{ name: "Mai nominato", note: names(never) }] : [])],
  }, ctx);
}

export const g24: Game = {
  id: "G24", modes: { one: true, many: true }, min: 4, max: 99, options: [],
  how: [
    "Esce una frase: chi della compagnia è più probabile che lo faccia?",
    "Con un solo telefono, al tre indicate tutti insieme. Con un telefono a testa si vota in segreto, anche per sé stessi.",
    "Il più votato ha quindici secondi per difendersi, se vuole.",
    "A fine partita: il più nominato, chi non è mai uscito e il veggente che indovina sempre la maggioranza.",
  ],
  start(g, ctx) {
    g.d = { n: 0, card: "", cands: [], votes: {}, bag: [], won: {}, total: {}, seen: [], seer: {}, out: [], podium: [] } satisfies D;
    next(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = g.d as D;
    if (a.k === "optout") {
      if (g.one || !g.players.includes(w.id)) no();
      D.out = D.out.includes(w.id) ? D.out.filter((p) => p !== w.id) : [...D.out, w.id];
      return;
    }
    if (g.phase === "ASK" && !g.one && a.k === "vote") {
      if (!g.players.includes(w.id)) no();
      if (D.votes[w.id]) no("Hai già votato", "ALREADY");
      if (a.v !== "none" && !D.cands.includes(a.v!)) no("Persona non votabile");
      D.votes[w.id] = a.v!;
      if (g.players.every((p) => D.votes[p])) this.expire(g, ctx);
      return;
    }
    needRef(w);
    if (a.k === "stop") return finish(g, ctx);
    if (a.k === "skip" && g.phase === "ASK") { D.n--; return next(g, ctx); }
    if (a.k !== "next" || (g.phase === "ASK" && !g.one)) no();
    next(g, ctx);
  },
  expire(g, ctx) {
    if (g.phase !== "ASK") return;
    const D = g.d as D;
    const votes = Object.entries(D.votes).filter(([, v]) => v !== "none");
    const c = tally(votes.map(([, v]) => v)), top = leaders(votes.map(([, v]) => v));
    for (const [p, v] of votes) if (top.includes(v)) D.seer[p] = (D.seer[p] ?? 0) + 1;
    for (const k in c) D.total[k] = (D.total[k] ?? 0) + c[k];
    for (const p of D.cands) D.won[p] = top.includes(p) ? (D.won[p] ?? 0) + 1 : 0;
    D.podium = Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 3);
    D.votes = {};
    go(g, "SHOW", null, ctx);
  },
  leave(g, id) {
    const D = g.d as D;
    g.players = g.players.filter((p) => p !== id);
    D.cands = D.cands.filter((p) => p !== id);
    D.bag = D.bag.filter((p) => p !== id);
    delete D.votes[id];
  },
  view(g, w) {
    const D = g.d as D, title = `Frase ${D.n} di ${N}`, end = D.n >= N;
    const nav: Block[] = w.ref ? [{ t: "buttons", items: [{ label: end ? "Fine" : "Prossima frase", act: { k: "next" }, main: true }, ...(end ? [] : [{ label: "Chiudi qui", act: { k: "stop" } }])] }] : [];
    const skip: Block[] = w.ref ? [{ t: "buttons", items: [{ label: "Salta questa frase", act: { k: "skip" } }] }] : [];
    if (g.one) return { title, blocks: [say(D.card, "xl"), say("Al tre indicate tutti insieme. Il più votato ha quindici secondi per difendersi."), ...nav] };
    if (g.phase === "ASK") {
      if (!g.players.includes(w.id)) return { title, blocks: [say(D.card, "xl")] };
      if (D.votes[w.id]) return { title, blocks: [say(D.card, "xl"), say("Voto registrato.", undefined, "ok")] };
      return { title, blocks: [say(D.card, "xl"), { t: "choose", k: "vote", options: opts(g, D.cands), confirm: "Vota", pass: "none" }, ...skip] };
    }
    const top = D.podium.filter(([, n]) => n === D.podium[0][1]).map(([p]) => nm(g, p));
    return {
      title,
      blocks: [say(D.card), say(top.length ? top.join(" e ") : "Nessun voto", "xl"),
        ...(D.podium.length ? [{ t: "list", title: "Podio", items: D.podium.map(([p, n]) => ({ name: nm(g, p), note: `${n} ${n === 1 ? "voto" : "voti"}` })) } as Block] : []),
        ...(top.length ? [say("Quindici secondi per difendersi, se vuole.")] : []), ...nav,
        ...(g.players.includes(w.id) ? [{ t: "buttons", items: [{ label: D.out.includes(w.id) ? "Rimettimi tra i votabili" : "Non voglio essere votabile", act: { k: "optout" } }] } as Block] : [])],
    };
  },
};
