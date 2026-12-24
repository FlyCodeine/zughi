import type { Block, Ctx, G, Game } from "../types";
import { end, go, near, needRef, nm, no, norm, ref, say } from "../kit";

type Gr = { key: string; label: string; who: string[] };
type D = { q: string; round: number; ans: Record<string, string>; into: Record<string, string>; props: [string, string][]; pts: Record<string, number>; sheep: string | null; groups: Gr[]; news: string; void: boolean };
const d = (g: G) => g.d as D;
const wolf = (g: G) => g.opts.wolf === "si";
const ROUNDS = 15, GOAL = 8;

export function herd(ans: Record<string, string>, into: Record<string, string> = {}): Gr[] {
  const m = new Map<string, Gr>();
  for (const [p, text] of Object.entries(ans)) {
    let key = norm(text) || text.toLowerCase();
    while (into[key]) key = into[key];
    if (!m.has(key)) m.set(key, { key, label: text, who: [] });
    m.get(key)!.who.push(p);
  }
  return [...m.values()].sort((a, b) => b.who.length - a.who.length);
}

/** Punti e pecora di una manche. Funzione pura, usata anche dalle prove. */
export function shear(groups: Gr[], sheep: string | null, lone: boolean) {
  const single = groups.filter((x) => x.who.length === 1);
  if (lone) return { gain: single.map((x) => x.who[0]), sheep: null };
  const max = Math.max(0, ...groups.map((x) => x.who.length)), top = groups.filter((x) => x.who.length === max);
  return { gain: top.length === 1 ? top[0].who : [], sheep: single.length === 1 && max > 1 ? single[0].who[0] : sheep };
}

function ask(g: G, ctx: Ctx) {
  Object.assign(d(g), { q: ctx.draw("G28").text, round: d(g).round + 1, ans: {}, into: {}, props: [], groups: [], news: "", void: false });
  go(g, "WRITE", 30, ctx);
}

function score(g: G, ctx: Ctx) {
  const D = d(g);
  D.groups = herd(D.ans, D.into);
  D.void = Object.keys(D.ans).length < 3;
  if (D.void) D.news = "Troppe poche risposte: manche annullata.";
  else {
    const r = shear(D.groups, D.sheep, wolf(g));
    r.gain.forEach((p) => D.pts[p]++);
    const moved = r.sheep !== D.sheep;
    D.sheep = r.sheep;
    D.news = wolf(g) ? (r.gain.length ? "Un punto a chi ha risposto da solo." : "Nessuna risposta unica.")
      : `${r.gain.length ? `«${D.groups[0].label}» vince: un punto a testa.` : "Parità in testa: nessun punto."}${moved && r.sheep ? ` La pecora nera va a ${nm(g, r.sheep)}.` : ""}`;
  }
  go(g, "SCORE", 12, ctx);
}

function next(g: G, ctx: Ctx) {
  const D = d(g), free = g.players.filter((p) => p !== D.sheep), lead = (l: string[]) => { const m = Math.max(...l.map((p) => D.pts[p])); return l.filter((p) => D.pts[p] === m); };
  const fit = free.filter((p) => D.pts[p] >= GOAL), last = D.round >= ROUNDS;
  const top = fit.length ? lead(fit) : last ? lead(free) : [];
  if (top.length === 1 || (last && top.length)) {
    const rank = [...g.players].sort((a, b) => D.pts[b] - D.pts[a]);
    return end(g, {
      title: `${top.length > 1 ? "Vincono" : "Vince"} ${top.map((p) => nm(g, p)).join(", ")}`, reason: `Con ${D.pts[top[0]]} punti dopo ${D.round} domande.`, winners: top, points: Object.fromEntries(top.map((p) => [p, 1])),
      reveal: rank.slice(0, 20).map((p) => ({ name: nm(g, p), note: `${D.pts[p]}${p === D.sheep ? ", pecora nera" : ""}` })),
    }, ctx);
  }
  ask(g, ctx);
}

export const g28: Game = {
  id: "G28", modes: { one: false, many: true }, min: 4, max: 99,
  how: [
    "Una domanda per tutti. Non conta la risposta giusta: conta scrivere quella che scriveranno gli altri.",
    "Un punto a testa al gruppo più numeroso. In parità, nessun punto.",
    "Se sei l'unico ad aver risposto da solo prendi la pecora nera: con lei non puoi vincere.",
    "Vince chi è primo da solo con almeno otto punti e senza pecora. Al massimo quindici domande.",
  ],
  options: [{ id: "wolf", label: "Regola", help: "Lupo solitario: un punto solo a chi dà una risposta che nessun altro ha scritto.", choices: [{ v: "no", label: "Il gregge" }, { v: "si", label: "Lupo solitario" }], def: "no" }],
  start(g, ctx) {
    g.d = { q: "", round: 0, ans: {}, into: {}, props: [], pts: Object.fromEntries(g.players.map((p) => [p, 0])), sheep: null, groups: [], news: "", void: false } satisfies D;
    ask(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "WRITE") {
      if (a.k !== "ans" || !g.players.includes(w.id)) no();
      if (D.ans[w.id]) no("Hai già risposto", "ALREADY");
      const s = String(a.v ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
      if (!s) no("Scrivi una risposta");
      D.ans[w.id] = s;
      if (g.players.every((p) => D.ans[p])) this.expire(g, ctx);
      return;
    }
    needRef(w);
    if (g.phase === "SCORE" && a.k === "next") return next(g, ctx);
    if (g.phase !== "MERGE" || !["join", "split"].includes(a.k) || a.v !== String(D.props.length)) no();
    const [x, y] = D.props.shift()!;
    if (a.k === "join") {
      const root = (k: string) => { while (D.into[k]) k = D.into[k]; return k; };
      if (root(x) !== root(y)) D.into[root(y)] = root(x);
    }
    if (!D.props.length) score(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "WRITE") {
      const gr = herd(D.ans);
      // Il sito propone solo le coppie che si somigliano: decide chi conduce, senza vedere i nomi.
      for (let i = 0; i < gr.length; i++) for (let j = i + 1; j < gr.length && D.props.length < 8; j++) {
        const [a, b] = [gr[i].key, gr[j].key], [s, l] = a.length < b.length ? [a, b] : [b, a];
        if (near(a, b, 2) || (s.length >= 3 && ` ${l} `.includes(` ${s} `))) D.props.push([a, b]);
      }
      if (D.props.length && Object.keys(D.ans).length >= 3) return go(g, "MERGE", 25, ctx);
      return score(g, ctx);
    }
    if (g.phase === "MERGE") return score(g, ctx);
    if (g.phase === "SCORE") return next(g, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    delete D.ans[id];
    delete D.pts[id];
    D.groups.forEach((x) => (x.who = x.who.filter((p) => p !== id)));
    if (D.sheep === id) D.sheep = null;
    if (g.phase === "WRITE" && g.players.every((p) => D.ans[p])) this.expire(g, ctx);
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id), title = `Domanda ${D.round}`, q = say(D.q, "xl");
    if (g.phase === "WRITE") return { title, blocks: [q, ...(!seat ? [say("Stanno rispondendo.")] : D.ans[w.id] ? [say(`Hai scritto «${D.ans[w.id]}». Aspettiamo gli altri.`, undefined, "ok")]
      : [{ t: "input", k: "ans", label: wolf(g) ? "Una risposta che nessun altro darà" : "La risposta che daranno tutti", confirm: "Invia", max: 30 } as Block])] };
    if (g.phase === "MERGE") {
      const p = D.props[0], lab = (k: string) => Object.values(D.ans).find((t) => norm(t) === k || t.toLowerCase() === k) ?? k;
      return { title, blocks: w.ref && p ? [say(`«${lab(p[0])}» e «${lab(p[1])}» sono la stessa risposta?`, "xl"), { t: "buttons", items: [{ label: "Sì, unisci", act: { k: "join", v: String(D.props.length) }, main: true }, { label: "No", act: { k: "split", v: String(D.props.length) } }] }] : [q, say("Chi conduce sta unendo le risposte uguali.")] };
    }
    const big = g.players.length > 20, mineGr = D.groups.find((x) => x.who.includes(w.id));
    return { title, blocks: [
      say(D.news, "lg", D.void ? "warn" : undefined),
      ...(seat ? [say(`I tuoi punti: ${D.pts[w.id]}${D.sheep === w.id ? ". Hai la pecora nera." : ""}`, undefined, D.sheep === w.id ? "bad" : "ok")] : []),
      ...ref(w, "Prossima domanda"),
      { t: "list", title: "Le risposte", items: (big ? D.groups.slice(0, 5) : D.groups).map((x) => ({ name: x.label, note: big ? String(x.who.length) : x.who.map((p) => nm(g, p)).join(", ") })) },
      ...(big && mineGr ? [say(`Con te, «${mineGr.label}»: ${mineGr.who.length}.`)] : [])] };
  },
};
