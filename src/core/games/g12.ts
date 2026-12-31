import type { Block, Ctx, G, Game } from "../types";
import { decode, encode, thin, validDraw } from "../draw";
import { ack, deal, dealView, end, go, near, nm, no, norm, pick, ref, say, shuffle, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";
import { line } from "../testi";

/** Colori riconoscibili anche vicini: niente bianco. */
const PENS = [0, 2, 5, 4, 3, 7, 8, 9, 6, 10], LAPS = 2, POINTS = 110;
type D = { cat: string; subj: string; fake: string; order: string[]; turn: number; strokes: string[]; guess: string; caught: boolean };
const d = (g: G) => g.d as D;
const pen = (D: D, p: string) => PENS[D.order.indexOf(p)];
const now = (D: D) => D.order[D.turn % D.order.length];

/** Prende un tratto solo, con il colore di chi disegna, e lo alleggerisce finché il foglio intero resta leggero. */
export function stroke(raw: unknown, ink: number): string {
  if (!validDraw(raw)) no("Il tratto non è arrivato bene: riprova", "BAD_DRAW");
  let p = decode(raw as string)[0].p;
  const len = p.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - p[i][0], y - p[i][1]), 0);
  if (len < 12) no("Tratto troppo corto: fallo un po' più lungo", "SHORT");
  for (let tol = 2; p.length > POINTS; tol *= 1.6) p = thin(p, tol);
  return encode([{ c: ink, w: 0, p }]);
}
const sheet = (D: D) => D.strokes.join(".");
const paper = (g: G, cur?: string): Block => ({ t: "pic", d: sheet(d(g)), legend: d(g).order.map((p) => ({ name: nm(g, p), ink: pen(d(g), p), now: p === cur })) });

function step(g: G, ctx: Ctx) {
  const D = d(g);
  if (++D.turn >= D.order.length * LAPS) return go(g, "TALK", 60, ctx);
  go(g, "DRAW", 40, ctx);
}
function finish(g: G, fake: boolean, reason: string, ctx: Ctx) {
  const D = d(g), win = fake ? [D.fake] : g.players.filter((p) => p !== D.fake);
  end(g, {
    title: fake ? `${nm(g, D.fake)} la fa franca` : "Vincono gli artisti", reason: `${reason} Il soggetto era «${D.subj}», il falso artista era ${nm(g, D.fake)}.`,
    winners: win, points: Object.fromEntries(win.map((p) => [p, fake ? 2 : 1])), extra: [paper(g)],
  }, ctx);
}
function verdict(g: G, who: string | null, ctx: Ctx) {
  const D = d(g);
  g.vote = undefined;
  if (who !== D.fake) return finish(g, true, who ? `Avete accusato ${nm(g, who)}, che era un vero artista.` : "Non vi siete messi d'accordo su nessuno.", ctx);
  D.caught = true;
  go(g, "GUESS", 45, ctx);
}

export const g12: Game = {
  id: "G12", modes: { one: false, many: true }, min: 4, max: 10, options: [],
  how: [
    "Tutti sanno che cosa disegnare, tranne uno: il falso artista conosce solo la categoria.",
    "Fate un disegno solo in tutti. A turno, un tratto a testa senza staccare il dito, per due giri.",
    "Chi sa deve far capire che sa, senza svelare troppo. Il falso artista finge.",
    "Poi si vota. Se lo beccate ha un'ultima possibilità: se indovina il soggetto vince lo stesso.",
  ],
  start(g, ctx) {
    const c = ctx.draw("G12");
    g.d = { cat: c.cat, subj: c.text, fake: pick(g.players, ctx), order: shuffle(g.players, ctx), turn: -1, strokes: [], guess: "", caught: false } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => verdict(g, x, ctx));
    if (g.phase === "DEAL") { if (a.k !== "ack") no(); if (ack(g, w)) step(g, ctx); return; }
    if (g.phase === "TALK") { if (a.k !== "next" || !w.ref) no("Può farlo solo chi conduce"); return startVote(g, ctx, g.players, g.players, "Chi è il falso artista?"); }
    if (g.phase === "DRAW") {
      if (w.id !== now(D)) no("Non tocca a te");
      if (a.k !== "draw") no();
      D.strokes.push(stroke(a.v, pen(D, w.id)));
      return step(g, ctx);
    }
    if (g.phase === "GUESS") {
      if (w.id !== D.fake || a.k !== "guess") no("Risponde il falso artista");
      D.guess = line(a.v, 40);
      if (near(D.guess, D.subj) || norm(D.guess).split(" ").includes(norm(D.subj))) return finish(g, true, `Scoperto, ma ha indovinato: «${D.guess}».`, ctx);
      return go(g, "JUDGE", null, ctx);
    }
    if (g.phase !== "JUDGE" || w.id === D.fake || !g.players.includes(w.id) || !["yes", "nope"].includes(a.k)) no("Decidono gli altri");
    finish(g, a.k === "yes", a.k === "yes" ? `Scoperto, ma «${D.guess}» gli è stata data buona.` : `Scoperto, e «${D.guess}» era sbagliata.`, ctx);
  },
  expire(g, ctx) {
    if (votePhase(g)) return voteClose(g, ctx, (x) => verdict(g, x, ctx));
    if (g.phase === "DRAW") return step(g, ctx);
    if (g.phase === "TALK") return startVote(g, ctx, g.players, g.players, "Chi è il falso artista?");
    if (g.phase === "GUESS") return finish(g, false, "Scoperto, e senza parole.", ctx);
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id), fake = w.id === D.fake;
    const secret: Block[] = fake ? [{ t: "card", label: `Categoria: ${D.cat}`, title: "Sei il falso artista", body: "Non sai che cosa si disegna. Fai finta di niente." }] : [{ t: "card", label: `Categoria: ${D.cat}`, title: D.subj, body: "Uno di voi non lo sa." }];
    if (g.phase === "DEAL") return dealView(g, w, secret);
    const cover = seat ? { label: "La tua carta", blocks: secret, hold: true } : undefined;
    if (votePhase(g)) { const v = voteView(g, w); return { ...v, cover, blocks: [...v.blocks, paper(g)] }; }
    if (g.phase === "DRAW") {
      const cur = now(D), title = `Giro ${Math.floor(D.turn / D.order.length) + 1} di ${LAPS}`, nxt = D.turn + 1 < D.order.length * LAPS ? D.order[(D.turn + 1) % D.order.length] : null;
      if (w.id === cur) return { title, cover, blocks: [say("Tocca a te", "xl"), { t: "draw", k: "draw", confirm: "Confermo il tratto", ink: pen(D, cur), base: sheet(D) }] };
      return { title, cover, blocks: [say(`Disegna ${nm(g, cur)}`, "xl"), paper(g, cur), ...(nxt ? [say(nxt === w.id ? "Dopo tocca a te." : `Dopo tocca a ${nm(g, nxt)}.`)] : [])] };
    }
    if (g.phase === "TALK") return { title: "Chi non sapeva niente?", cover, blocks: [say("Discutete. Chi ha fatto il tratto più furbo?", "lg"), ...ref(w, "Votiamo"), paper(g)] };
    if (g.phase === "GUESS") return { title: "Ultima possibilità", blocks: [say(`Il falso artista era ${nm(g, D.fake)}`, "xl"), ...(fake ? [{ t: "input", k: "guess", label: `Che cosa avete disegnato? Categoria: ${D.cat}`, confirm: "Rispondo", max: 40, help: "Se indovini vinci tu.", auto: true } as Block] : [say("Se indovina il soggetto, vince lo stesso. Non aiutatelo.")]), paper(g)] };
    return { title: "Ultima possibilità", blocks: [say(`Ha risposto «${D.guess}»`, "xl"), ...(fake ? [say("Gli altri decidono se è giusta.")] : [say(`Il soggetto era «${D.subj}». Decidete insieme, uno solo preme.`), { t: "buttons", items: [{ label: "È sbagliata", act: { k: "nope" }, main: true }, { label: "Gliela diamo buona", act: { k: "yes" } }] } as Block]), paper(g)] };
  },
};
