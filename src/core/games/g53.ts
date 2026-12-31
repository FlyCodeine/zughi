import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { waiting } from "../testi";

type Q = { q: string; opt: string[] };
type D = { n: number; duo: string[]; jobs: Record<string, number>; scene: string; qs: Q[]; ans: Record<string, string[]>; bet: Record<string, string>; same: number; gain: Record<string, number>; pts: Record<string, number>; log: string[] };
const d = (g: G) => g.d as D;
const QS = 5, GOOD = 4;
const police = (g: G) => g.players.filter((p) => !d(g).duo.includes(p));
export const matches = (a: string[] = [], b: string[] = []) => Array.from({ length: QS }, (_, i) => a[i] !== undefined && a[i] === b[i]).filter(Boolean).length;
/** Punti di un pronostico: due se è esatto, uno se sbaglia di uno. */
export const guess = (bet: number, same: number) => Math.max(0, 2 - Math.abs(bet - same));

function scene(g: G, ctx: Ctx) {
  const D = d(g), order = shuffle(g.players, ctx).sort((a, b) => D.jobs[a] - D.jobs[b]), qs: Q[] = [];
  D.duo = order.slice(0, 2);
  const who = (s: string) => s.replace("{A}", nm(g, D.duo[0])).replace("{B}", nm(g, D.duo[1]));
  while (qs.length < QS) { const c = ctx.draw("G53-2", (x) => !qs.some((q) => q.q === x.text)); qs.push({ q: c.text, opt: shuffle(([c.a, c.b, c.c, c.d] as string[]).map(who), ctx) }); }
  D.duo.forEach((p) => D.jobs[p]++);
  Object.assign(D, { n: D.n + 1, scene: ctx.draw("G53-1").text, qs, ans: {}, bet: {}, same: 0, gain: {} });
  go(g, "READY", null, ctx);
}
const finished = (g: G) => d(g).duo.every((p) => (d(g).ans[p]?.length ?? 0) >= QS) && police(g).every((p) => d(g).bet[p]);
function score(g: G, ctx: Ctx) {
  const D = d(g), add = (p: string, n: number) => { if (n) { D.gain[p] = n; D.pts[p] += n; } };
  D.same = matches(D.ans[D.duo[0]], D.ans[D.duo[1]]);
  if (D.same >= GOOD) D.duo.forEach((p) => add(p, 3));
  for (const p of police(g)) if (D.bet[p]) add(p, guess(Number(D.bet[p]), D.same));
  D.log.push(`${D.scene}: ${D.duo.map((p) => nm(g, p)).join(" e ")}, ${D.same} risposte uguali su ${QS}`);
  go(g, "SHOW", null, ctx);
}

export const g53: Game = {
  id: "G53", modes: { one: false, many: true }, min: 4, max: 12,
  options: [{ id: "n", label: "Casi", choices: [{ v: "2", label: "Due" }, { v: "4", label: "Quattro" }, { v: "6", label: "Sei" }], def: "4" }],
  start(g, ctx) {
    const zero = () => Object.fromEntries(g.players.map((p) => [p, 0]));
    g.d = { n: 0, duo: [], jobs: zero(), scene: "", qs: [], ans: {}, bet: {}, same: 0, gain: {}, pts: zero(), log: [] } satisfies D;
    scene(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), me = w.id;
    if (g.phase === "QUIZ") {
      if (D.duo.includes(me)) {
        const mine = (D.ans[me] ??= []), [i, v] = String(a.v ?? "").split(":");
        if (a.k !== "ans" || Number(i) !== mine.length || !D.qs[mine.length]?.opt[Number(v)]) no();
        mine.push(String(Number(v)));
      } else {
        if (a.k !== "bet" || !g.players.includes(me) || !/^[0-5]$/.test(a.v ?? "")) no();
        if (D.bet[me]) no("Hai già scommesso", "ALREADY");
        D.bet[me] = a.v!;
      }
      if (finished(g)) score(g, ctx);
      return;
    }
    if (a.k !== "next") no();
    needRef(w);
    if (g.phase === "READY") return go(g, "PREP", 60, ctx);
    if (g.phase === "PREP") return go(g, "QUIZ", 90, ctx);
    if (D.n < Number(g.opts.n)) return scene(g, ctx);
    const max = Math.max(...g.players.map((p) => D.pts[p])), win = max ? g.players.filter((p) => D.pts[p] === max) : [];
    end(g, { title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Nessun punto", reason: `Con ${max} punti dopo ${D.n} casi.`, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: [...g.players].sort((x, y) => D.pts[y] - D.pts[x]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })), log: D.log }, ctx);
  },
  expire(g, ctx) { if (g.phase === "PREP") return go(g, "QUIZ", 90, ctx); if (g.phase === "QUIZ") score(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g), was = D.duo.includes(id);
    g.players = g.players.filter((p) => p !== id);
    for (const m of [D.jobs, D.pts, D.bet, D.gain]) delete m[id];
    if (g.phase === "SHOW") return;
    // Senza un complice il caso ricomincia con altre due persone.
    if (was) { D.n--; return scene(g, ctx); }
    if (g.phase === "QUIZ" && finished(g)) score(g, ctx);
  },
  view(g, w) {
    const D = d(g), me = w.id, [a, b] = D.duo.map((p) => nm(g, p)), inn = D.duo.includes(me), mate = me === D.duo[0] ? b : a, title = `Caso ${D.n} di ${g.opts.n}`;
    switch (g.phase) {
      case "READY": return { title, blocks: [say(D.scene, "xl"), say(inn ? `I sospettati siete tu e ${mate}. Allontanatevi dagli altri: avrete un minuto per inventare la stessa storia.` : `I sospettati sono ${a} e ${b}. Fateli uscire a mettersi d'accordo.`, "lg"), ...ref(w, "Parte il minuto")] };
      case "PREP": return { title, blocks: inn ? [say(D.scene, "xl"), say(`Inventa la storia con ${mate}: dove, quando, chi c'era, cosa è andato storto, com'è finita. Più dettagli avete, meglio è.`, "lg"), ...ref(w, "Siamo pronti")] : [say(`${a} e ${b} si mettono d'accordo`, "xl"), say("Non ascoltate. Fra poco scommettete su quante risposte uguali daranno."), ...ref(w, "Sono pronti")] };
      case "QUIZ": {
        const n = D.ans[me]?.length ?? 0, x = D.qs[n], wait = waiting(g, g.players.filter((p) => (D.duo.includes(p) ? (D.ans[p]?.length ?? 0) < QS : !D.bet[p])));
        if (inn) return { title, blocks: n < QS ? [{ t: "choose", k: "ans", prompt: `${n + 1}. ${x.q}`, options: x.opt.map((o, i) => ({ id: `${n}:${i}`, label: o })), confirm: "Lo giuro", wide: true }, say(`Non parlare con ${mate}. Rispondi come risponderebbe.`)] : [say("Hai firmato la deposizione", "xl"), ...wait] };
        if (D.bet[me] || !g.players.includes(me)) return { title, blocks: [say("Interrogatorio in corso", "xl"), ...wait, { t: "list", title: "Le domande", items: D.qs.map((q) => ({ name: q.q })) }] };
        return { title, blocks: [say(`${a} e ${b} rispondono separati`, "xl"), { t: "choose", k: "bet", prompt: "Su cinque domande, quante risposte uguali?", options: Array.from({ length: QS + 1 }, (_, i) => ({ id: String(i), label: String(i) })), confirm: "Scommetto" }, { t: "list", title: "Le domande", items: D.qs.map((q) => ({ name: q.q })) }] };
      }
    }
    const said = (p: string, i: number) => D.qs[i].opt[Number(D.ans[p]?.[i] ?? -1)] ?? "Ha taciuto";
    return { title, blocks: [say(`${D.same} su ${QS}`, "xl"), say(D.same >= GOOD ? `${a} e ${b} l'hanno fatta franca.` : `${a} e ${b}, siete in arresto.`, "lg", D.same >= GOOD ? "ok" : "bad"),
      { t: "list", items: D.qs.map((q, i) => { const s = said(D.duo[0], i), t = said(D.duo[1], i), ok = D.ans[D.duo[0]]?.[i] !== undefined && D.ans[D.duo[0]]?.[i] === D.ans[D.duo[1]]?.[i]; return { name: q.q, sub: ok ? `Tutti e due: ${s}` : `${a}: ${s}. ${b}: ${t}`, note: ok ? "Uguale" : "Diversa", tone: ok ? "ok" : "bad" }; }) } as Block, ...ref(w, D.n < Number(g.opts.n) ? "Prossimo caso" : "Chi ha vinto?"),
      { t: "list", title: "Punti", items: [...g.players].sort((x, y) => D.pts[y] - D.pts[x]).map((p) => ({ name: nm(g, p), note: `${D.pts[p]}${D.gain[p] ? ` (+${D.gain[p]})` : ""}` })) }] };
  },
};
