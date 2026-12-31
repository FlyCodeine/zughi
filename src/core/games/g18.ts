import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, norm, ref, say, shuffle } from "../kit";
import { line, waiting } from "../testi";

/** Distanza massima dal bersaglio e punti. */
export const ZONES: [number, number][] = [[3, 4], [8, 3], [13, 2]];
export const zone = (v: number, t: number) => ZONES.find(([m]) => Math.abs(v - t) <= m)?.[1] ?? 0;
const GOAL = 10, CARDS = 7, MAX_TURNS = 24;
/** Parole di servizio: compaiono sui quadranti ma non svelano niente. */
const COMMON = new Set("alla nella della dello degli delle solo soli sola tutti tutto niente nemmeno fare fanno dire meglio serve primo ultimo buon".split(" "));
type Axis = { a: string; b: string };
type D = { teams: string[][]; psy: number[]; pts: number[]; t: number; turns: number; axes: Axis[]; ax: Axis | null; target: number; clue: string; val: number; side: [string, string][]; news: string; gain: number; left: number; sudden: number | null; again: boolean };
const d = (g: G) => g.d as D;
const coop = (D: D) => D.teams.length === 1;
const psychic = (D: D) => D.teams[D.t][D.psy[D.t] % D.teams[D.t].length];
const guessers = (D: D) => D.teams[D.t].filter((p) => p !== psychic(D));
const NAMES = ["Rossi", "Blu"];

function turn(g: G, ctx: Ctx) {
  const D = d(g);
  D.turns++;
  Object.assign(D, { axes: [ctx.draw("G18"), ctx.draw("G18")].map(({ a, b }) => ({ a, b })), ax: null, target: 0, clue: "", val: 50, side: [], news: "", gain: 0, again: false });
  go(g, "CLUE", 100, ctx);
}
function reveal(g: G, ctx: Ctx) {
  const D = d(g), z = zone(D.val, D.target);
  if (coop(D)) {
    // Da soli contro il quadrante il centro vale tre punti e una carta in più.
    D.gain = Math.min(3, z); D.pts[0] += D.gain;
    if (z === 4) D.left++;
    D.news = z === 4 ? "Centro pieno! Tre punti e una carta in più." : z ? `${D.gain} punti.` : "Fuori. Zero punti.";
  } else {
    D.gain = z; D.pts[D.t] += z;
    const l = D.side.filter(([, s]) => s === "sx").length, r = D.side.length - l, s = l === r ? D.side[0]?.[1] : l > r ? "sx" : "dx";
    const ok = s && z !== 4 && D.target !== D.val && (D.target < D.val ? "sx" : "dx") === s;
    if (ok) D.pts[1 - D.t]++;
    D.news = `${z === 4 ? "Centro pieno! Quattro punti" : z ? `${z} punti` : "Zero punti"} ai ${NAMES[D.t]}.${ok ? ` Un punto ai ${NAMES[1 - D.t]}, che avevano indovinato il lato.` : ""}`;
  }
  go(g, "SHOW", null, ctx);
}
function lock(g: G, ctx: Ctx) { if (coop(d(g))) return reveal(g, ctx); go(g, "SIDE", 25, ctx); }
const GRADE: [number, string][] = [[17, "Condividete un cervello solo. Fatevi vedere."], [13, "Vi capite al volo. È quasi inquietante."], [9, "Bene, ma ogni tanto parlate lingue diverse."], [5, "Vi conoscete di vista."], [0, "Siete sicuri di essere amici?"]];

function finish(g: G, ctx: Ctx, void_ = false) {
  const D = d(g), score = coop(D) ? `${D.pts[0]} punti` : `${NAMES[0]} ${D.pts[0]}, ${NAMES[1]} ${D.pts[1]}`;
  if (void_) return end(g, { title: "Partita interrotta", reason: "Una squadra è rimasta senza abbastanza persone.", winners: [], void: true }, ctx);
  if (coop(D)) return end(g, { title: score, reason: GRADE.find(([m]) => D.pts[0] >= m)![1], winners: D.pts[0] >= 13 ? [...g.players] : [], points: {} }, ctx);
  const win = D.pts[0] === D.pts[1] ? [0, 1] : [D.pts[0] > D.pts[1] ? 0 : 1], w = win.flatMap((i) => D.teams[i]);
  end(g, { title: win.length > 1 ? "Pareggio" : `Vincono i ${NAMES[win[0]]}`, reason: `${score}.`, winners: w, points: win.length > 1 ? {} : Object.fromEntries(w.map((p) => [p, 1])), reveal: D.teams.flatMap((t, i) => t.map((p) => ({ name: nm(g, p), note: NAMES[i] }))) }, ctx);
}
/** Una squadra che fa centro ed è ancora sotto gioca subito un altro turno. */
export const catchUp = (gain: number, mine: number, other: number) => gain === 4 && mine < other;
function next(g: G, ctx: Ctx) {
  const D = d(g), was = D.t;
  D.psy[was]++;
  if (coop(D)) return --D.left > 0 ? turn(g, ctx) : finish(g, ctx);
  if (D.turns >= MAX_TURNS) return finish(g, ctx);
  const over = Math.max(...D.pts) >= GOAL, tie = D.pts[0] === D.pts[1];
  if (D.sudden !== null) { if (--D.sudden === 0) { if (!tie) return finish(g, ctx); D.sudden = 2; } D.t = 1 - was; return turn(g, ctx); }
  if (over && !tie) return finish(g, ctx);
  if (over) D.sudden = 2;
  const again = !over && catchUp(D.gain, D.pts[was], D.pts[1 - was]);
  D.t = again ? was : 1 - was;
  turn(g, ctx);
  D.again = again;
}

export const g18: Game = {
  id: "G18", modes: { one: false, many: true }, min: 3, max: 16,
  how: [
    "Sul quadrante ci sono due estremi, per esempio «Innocuo» e «Da galera». Uno di voi vede dove sta il bersaglio.",
    "Dà un indizio solo: qualcosa che secondo lui sta proprio in quel punto.",
    "I compagni discutono e spostano la lancetta. Più sono vicini, più punti fanno.",
    "A squadre, gli avversari scommettono se il bersaglio è più a sinistra o più a destra. Si vince a dieci punti.",
  ],
  options: [{ id: "mode", label: "Come giocate", choices: [{ v: "squadre", label: "A squadre" }, { v: "insieme", label: "Tutti insieme" }], def: "squadre", when: (n) => n >= 4, help: "Tutti insieme: sette carte e un punteggio solo. In tre si gioca sempre così." }],
  start(g, ctx) {
    const p = shuffle(g.players, ctx), solo = g.opts.mode === "insieme" || p.length < 4;
    g.d = { teams: solo ? [p] : [p.filter((_, i) => i % 2 === 0), p.filter((_, i) => i % 2)], psy: [0, 0], pts: solo ? [0] : [0, 1], t: 0, turns: 0, axes: [], ax: null, target: 0, clue: "", val: 50, side: [], news: "", gain: 0, left: CARDS, sudden: null, again: false } satisfies D;
    if (solo) turn(g, ctx); else go(g, "TEAMS", null, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "TEAMS" || g.phase === "SHOW") { if (a.k !== "next") no(); needRef(w); return g.phase === "TEAMS" ? turn(g, ctx) : next(g, ctx); }
    if (g.phase === "CLUE") {
      if (w.id !== psychic(D)) no("Non tocca a te");
      if (a.k === "axis" && !D.ax) { D.ax = D.axes[Number(a.v)] ?? no(); D.target = 4 + ctx.rnd(93); return; }
      if (a.k !== "clue" || !D.ax) no();
      const s = line(a.v, 60), bad = norm(`${D.ax!.a} ${D.ax!.b}`).split(" ").filter((x) => x.length > 3 && !COMMON.has(x));
      if (/\d/.test(s)) no("Niente numeri nell'indizio", "BAD_CLUE");
      if (norm(s).split(" ").some((x) => bad.includes(x))) no("Non usare le parole scritte sul quadrante", "BAD_CLUE");
      D.clue = s;
      return go(g, "GUESS", 90, ctx);
    }
    if (g.phase === "GUESS") {
      if (!guessers(D).includes(w.id)) no("La lancetta la muove la squadra");
      if (a.k === "lock") return lock(g, ctx);
      const v = Number(a.v);
      if (a.k !== "dial" || !Number.isInteger(v) || v < 0 || v > 100) no();
      D.val = v;
      return;
    }
    if (g.phase !== "SIDE" || !["sx", "dx"].includes(a.k) || !D.teams[1 - D.t].includes(w.id)) no("Scommettono gli avversari");
    if (D.side.some(([p]) => p === w.id)) no("Hai già scommesso", "ALREADY");
    D.side.push([w.id, a.k]);
    if (D.teams[1 - D.t].every((p) => D.side.some(([q]) => q === p))) reveal(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "CLUE") { D.news = `${nm(g, psychic(D))} non ha dato l'indizio. Zero punti.`; D.ax = null; return go(g, "SHOW", null, ctx); }
    if (g.phase === "GUESS") return lock(g, ctx);
    if (g.phase === "SIDE") return reveal(g, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g), was = psychic(D), live = ["CLUE", "GUESS"].includes(g.phase);
    g.players = g.players.filter((p) => p !== id);
    D.teams = D.teams.map((t, i) => { const at = t.indexOf(id), len = t.length, cur = D.psy[i] % len; if (at < 0) return t; D.psy[i] = at < cur ? cur - 1 : cur; return t.filter((p) => p !== id); });
    if (D.teams.some((t) => t.length < 2)) return finish(g, ctx, true);
    D.psy = D.psy.map((x, i) => (D.teams[i] ? x % D.teams[i].length : 0));
    if (was === id && live) return turn(g, ctx);
    if (g.phase === "SIDE" && D.teams[1 - D.t].every((p) => D.side.some(([q]) => q === p))) reveal(g, ctx);
  },
  view(g, w) {
    const D = d(g), solo = coop(D), psy = psychic(D), mine = w.id === psy, team = D.teams[D.t].includes(w.id), score = solo ? `Punti: ${D.pts[0]}. Carte rimaste: ${D.left}.` : `${NAMES[0]} ${D.pts[0]}, ${NAMES[1]} ${D.pts[1]}.`;
    if (g.phase === "TEAMS") return { title: "Le squadre", blocks: [say("Sedetevi vicini ai vostri", "xl"), ...D.teams.map((t, i) => ({ t: "list", title: `${NAMES[i]}${i ? ", partono da 1 punto" : ", cominciano"}`, items: t.map((p) => ({ name: nm(g, p) })) }) as Block), ...ref(w, "Cominciamo")] };
    const title = solo ? "Tutti insieme" : `Turno dei ${NAMES[D.t]}`, face = D.ax ? { t: "dial", left: D.ax.a, right: D.ax.b } as const : null;
    if (g.phase === "CLUE") {
      const extra = [...(D.again ? [say(`Centro e ancora sotto: i ${NAMES[D.t]} giocano di nuovo.`, "lg", "ok")] : []), ...(D.sudden ? [say("Spareggio: un turno a testa.", "lg", "warn")] : [])];
      if (!mine) return { title, blocks: [...extra, say(`${nm(g, psy)} pensa all'indizio`, "xl"), say(team ? "Poi tocca a voi muovere la lancetta." : "Poi scommettete se il bersaglio è più a sinistra o più a destra."), say(score, "sm")] };
      if (!face) return { title, blocks: [...extra, say("Scegli il quadrante", "xl"), { t: "choose", k: "axis", options: D.axes.map((x, i) => ({ id: String(i), label: `${x.a} / ${x.b}` })), wide: true, confirm: "Uso questo" }] };
      return { title, blocks: [say("Non far vedere lo schermo. Che cosa sta proprio lì?", "lg"), { ...face, target: D.target }, { t: "input", k: "clue", label: "Il tuo indizio", confirm: "Do l'indizio", max: 60, help: "Una cosa sola, senza numeri e senza le parole del quadrante. Poi stai zitto.", auto: true }] };
    }
    if (g.phase === "SHOW" && !face) return { title, blocks: [say("Tempo scaduto", "xl"), say(D.news), ...ref(w, "Avanti"), say(score)] };
    const clue = say(`«${D.clue}»`, "xl");
    if (g.phase === "GUESS") {
      const can = team && !mine;
      return { title, blocks: [clue, { ...face!, value: D.val, ...(can ? { k: "dial" } : {}) }, ...(can ? [say("La lancetta è di tutta la squadra. Mettetevi d'accordo a voce."), { t: "buttons", items: [{ label: "Blocca la lancetta", act: { k: "lock" }, main: true, ask: "Tutti d'accordo? Tocca ancora" }] } as Block] : [say(mine ? "Niente smorfie, niente commenti." : "Guardate dove la mettono.")])] };
    }
    if (g.phase === "SIDE") {
      const opp = D.teams[1 - D.t], done = D.side.some(([p]) => p === w.id);
      return { title, blocks: [clue, { ...face!, value: D.val }, ...(opp.includes(w.id) && !done ? [say("Il bersaglio secondo te è più a…", "lg"), { t: "buttons", items: [{ label: "Sinistra", act: { k: "sx" }, main: true }, { label: "Destra", act: { k: "dx" }, main: true }] } as Block] : [say(done ? "Scommessa fatta." : `I ${NAMES[1 - D.t]} scommettono: più a sinistra o più a destra?`), ...waiting(g, opp.filter((p) => !D.side.some(([q]) => q === p)))])] };
    }
    return { title, blocks: [clue, { ...face!, value: D.val, target: D.target }, say(D.news, "lg", D.gain ? "ok" : "bad"), ...ref(w, "Avanti"), say(score)] };
  },
};
