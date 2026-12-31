import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, say, shuffle } from "../kit";
import { allDone, cap, line, waiting } from "../testi";

const TRUE = 2, KNEW = 3;
type D = { round: number; word: string; def: string; ans: Record<string, string>; know: Record<string, string>; knew: string[]; ids: string[]; votes: Record<string, string>; pts: Record<string, number>; gain: Record<string, number>; best: { word: string; def: string; by: string; n: number } | null };
const d = (g: G) => g.d as D;
/** Le definizioni finte e quella vera devono avere lo stesso aspetto. */
export const dress = (s: string) => cap(s.replace(/^[«"“]+|[»"”]+$/g, "").replace(/[.;,\s]+$/, ""));
const voters = (g: G) => g.players.filter((p) => !d(g).know[p]);
const add = (D: D, p: string, n: number) => { if (p in D.pts) { D.pts[p] += n; D.gain[p] = (D.gain[p] ?? 0) + n; } };

function ask(g: G, ctx: Ctx) {
  const c = ctx.draw("G20");
  Object.assign(d(g), { round: d(g).round + 1, word: c.text, def: c.def, ans: {}, know: {}, knew: [], ids: [], votes: {}, gain: {} });
  go(g, "WRITE", 100, ctx);
}
function poll(g: G, ctx: Ctx) {
  const D = d(g);
  D.ids = shuffle(["*", ...Object.keys(D.ans)], ctx);
  if (D.ids.length < 2 || !voters(g).length) return score(g, ctx);
  go(g, "VOTE", 60, ctx);
}
function score(g: G, ctx: Ctx) {
  const D = d(g);
  for (const [p, v] of Object.entries(D.votes)) add(D, v === "*" ? p : v, v === "*" ? TRUE : 1);
  for (const p of Object.keys(D.ans)) { const n = Object.values(D.votes).filter((v) => v === p).length; if (n > (D.best?.n ?? 0)) D.best = { word: D.word, def: D.ans[p], by: p, n }; }
  go(g, "SHOW", null, ctx);
}
function finish(g: G, ctx: Ctx) {
  const D = d(g), top = Math.max(...g.players.map((p) => D.pts[p])), win = top ? g.players.filter((p) => D.pts[p] === top) : [];
  end(g, {
    title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Nessuno ha convinto nessuno", reason: win.length ? `Con ${top} punti.` : "Zero punti per tutti.", winners: win, points: Object.fromEntries(win.map((p) => [p, 1])),
    extra: D.best ? [{ t: "card", label: `La bugia migliore, di ${nm(g, D.best.by)}`, title: D.best.word, body: D.best.def }] : [],
    reveal: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })),
  }, ctx);
}

export const g20: Game = {
  id: "G20", modes: { one: false, many: true }, min: 3, max: 10,
  how: [
    "Esce una parola italiana vera che quasi nessuno conosce.",
    "Ognuno inventa una definizione credibile. Il sito ci mette in mezzo quella giusta.",
    "Votate quella che vi sembra vera. Due punti se la trovate.",
    "Un punto per ogni persona che crede alla tua. Vince chi mente meglio.",
  ],
  options: [{ id: "n", label: "Parole", choices: [{ v: "4", label: "4" }, { v: "6", label: "6" }, { v: "8", label: "8" }], def: "6" }],
  start(g, ctx) {
    g.d = { round: 0, word: "", def: "", ans: {}, know: {}, knew: [], ids: [], votes: {}, pts: Object.fromEntries(g.players.map((p) => [p, 0])), gain: {}, best: null } satisfies D;
    ask(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), seat = g.players.includes(w.id);
    if (g.phase === "SHOW") {
      needRef(w);
      if (a.k === "knew") { const p = a.v!; if (!D.know[p] || D.knew.includes(p)) no(); D.knew.push(p); add(D, p, KNEW); return; }
      if (a.k !== "next") no();
      return D.round < Number(g.opts.n) ? ask(g, ctx) : finish(g, ctx);
    }
    if (!seat) no();
    if (g.phase === "WRITE") {
      if (D.ans[w.id] || (D.know[w.id] && D.know[w.id] !== "?")) no("Hai già scritto", "ALREADY");
      if (a.k === "know") { D.know[w.id] = "?"; return; }
      if (a.k === "back") { delete D.know[w.id]; return; }
      const s = a.k === "def" ? dress(line(a.v, 120)) : no();
      if (!s) no("Scrivi qualcosa", "EMPTY");
      if (D.know[w.id]) D.know[w.id] = s; else D.ans[w.id] = s;
      if (allDone(g, (p) => !!D.ans[p] || (!!D.know[p] && D.know[p] !== "?"))) poll(g, ctx);
      return;
    }
    if (D.know[w.id]) no("Hai detto che la sapevi: non voti");
    if (D.votes[w.id]) no("Hai già votato", "ALREADY");
    const id = D.ids[Number(a.v)];
    if (a.k !== "vote" || !id) no();
    if (id === w.id) no("Questa è la tua", "SELF");
    D.votes[w.id] = id;
    if (voters(g).every((p) => D.votes[p])) score(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "WRITE") { for (const p of Object.keys(D.know)) if (D.know[p] === "?") delete D.know[p]; return poll(g, ctx); }
    if (g.phase === "VOTE") return score(g, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    delete D.pts[id]; delete D.know[id];
    if (g.phase === "WRITE" && allDone(g, (p) => !!D.ans[p] || (!!D.know[p] && D.know[p] !== "?"))) poll(g, ctx);
    else if (g.phase === "VOTE" && voters(g).every((p) => D.votes[p])) score(g, ctx);
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id), title = `Parola ${D.round} di ${g.opts.n}`, word = say(D.word, "xl");
    if (g.phase === "WRITE") {
      const done = (p: string) => !!D.ans[p] || (!!D.know[p] && D.know[p] !== "?");
      if (!seat || done(w.id)) return { title, blocks: [word, ...(seat ? [say(`Hai scritto: «${D.ans[w.id] ?? D.know[w.id]}».`, undefined, "ok")] : []), ...waiting(g, g.players.filter((p) => !done(p)))] };
      const k = !!D.know[w.id];
      return { title, blocks: [word, { t: "input", k: "def", label: k ? "Scrivi che cosa vuol dire davvero" : "Inventa una definizione credibile", confirm: "Consegna", max: 120, help: k ? "Se è giusta prendi tre punti. In questo giro non voti." : "Deve sembrare presa dal dizionario.", auto: true, long: true }, { t: "buttons", items: [k ? { label: "No, invento", act: { k: "back" } } : { label: "La conosco davvero", act: { k: "know" } }] }] };
    }
    if (g.phase === "VOTE") {
      const text = (id: string) => (id === "*" ? D.def : D.ans[id]);
      if (!seat || D.votes[w.id] || D.know[w.id]) return { title, blocks: [word, say(D.votes[w.id] ? "Voto registrato." : "Stanno votando."), { t: "list", items: D.ids.map((id) => ({ name: text(id) })) }, ...waiting(g, voters(g).filter((p) => !D.votes[p]))] };
      return { title, blocks: [word, { t: "choose", k: "vote", wide: true, prompt: "Qual è quella vera?", options: D.ids.map((id, i) => ({ id: String(i), label: text(id) })).filter((_, i) => D.ids[i] !== w.id), confirm: "Voto questa" }] };
    }
    const by = (id: string) => Object.keys(D.votes).filter((p) => D.votes[p] === id).map((p) => nm(g, p)).join(", "), claims = Object.keys(D.know);
    return { title, blocks: [
      { t: "card", label: "La definizione vera", title: D.word, body: D.def }, say(by("*") ? `L'ha trovata: ${by("*")}.` : "Non l'ha trovata nessuno.", undefined, by("*") ? "ok" : "bad"),
      ...claims.map((p) => say(`${nm(g, p)} diceva di saperla: «${D.know[p]}».${D.knew.includes(p) ? " Tre punti." : ""}`)),
      ...(w.ref ? [{ t: "buttons", items: [{ label: D.round < Number(g.opts.n) ? "Prossima parola" : "Chi ha vinto?", act: { k: "next" }, main: true }, ...claims.filter((p) => !D.knew.includes(p)).map((p) => ({ label: `${nm(g, p)} la sapeva davvero`, act: { k: "knew", v: p } }))] } as Block] : []),
      ...(D.ids.length > 1 ? [{ t: "list", title: "Le bugie", items: D.ids.filter((x) => x !== "*").map((p) => ({ name: D.ans[p], sub: by(p) ? `Di ${nm(g, p)}. Ci è cascato: ${by(p)}` : `Di ${nm(g, p)}`, note: by(p) ? `+${Object.values(D.votes).filter((v) => v === p).length}` : undefined })) } as Block] : []),
      { t: "list", title: "Punti", items: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: `${D.pts[p]}${D.gain[p] ? ` (+${D.gain[p]})` : ""}` })) }] };
  },
};
