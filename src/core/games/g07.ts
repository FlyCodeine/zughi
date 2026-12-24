import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";

type D = { q: string; bad: string; imp: string[]; ans: Record<string, string>; inn: string[]; tries: number; acc: string[] };
const d = (g: G) => g.d as D;

function setup(g: G, tries: number, ctx: Ctx) {
  const c = ctx.draw("G07"), flip = ctx.rnd(2);
  const k = g.players.length >= 8 && g.opts.imp === "2" ? 2 : 1;
  g.d = { q: flip ? c.b : c.a, bad: flip ? c.a : c.b, imp: shuffle(g.players, ctx).slice(0, k), ans: {}, inn: [], tries, acc: [] } satisfies D;
  go(g, "WRITE", 60, ctx);
}

function finish(g: G, ctx: Ctx) {
  const D = d(g), ok = D.imp.every((p) => D.acc.includes(p));
  const winners = D.inn.filter((p) => D.imp.includes(p) !== ok);
  end(g, {
    title: ok ? "Vince il gruppo" : D.imp.length > 1 ? "Vincono gli impostori" : "Vince l'impostore",
    reason: `La domanda di tutti: ${D.q} Quella sbagliata: ${D.bad}`, winners, points: Object.fromEntries(winners.map((p) => [p, ok ? 1 : 3])),
    reveal: D.inn.map((p) => ({ name: `${nm(g, p)}: ${D.ans[p]}`, note: D.imp.includes(p) ? "Impostore" : undefined, tone: D.imp.includes(p) ? "bad" : undefined })),
  }, ctx);
  D.ans = {};
}

function vote(g: G, ctx: Ctx) {
  const D = d(g);
  startVote(g, ctx, D.inn, D.inn.filter((p) => !D.acc.includes(p)), D.acc.length ? "Chi è l'altro impostore?" : "Chi aveva un'altra domanda?");
}

export const g07: Game = {
  id: "G07", modes: { one: false, many: true }, min: 4, max: 10,
  how: [
    "Tutti rispondete in privato a una domanda. L'impostore ne riceve una simile, e non lo sa.",
    "Le risposte compaiono con il nome di chi le ha date. Poi si scopre la domanda di tutti.",
    "L'impostore capisce solo allora e deve giustificare la sua risposta. Due minuti, poi si vota.",
  ],
  options: [{ id: "imp", label: "Impostori", choices: [{ v: "1", label: "Uno" }, { v: "2", label: "Due" }], def: "1", when: (n) => n >= 8 }],
  start: (g, ctx) => setup(g, 0, ctx),
  act(g, w, a, ctx) {
    const D = d(g);
    if (a.k === "void" && ["TALK", "VOTE", "RUNOFF", "DEFENCE"].includes(g.phase)) {
      needRef(w);
      return end(g, { title: "Manche annullata", reason: "Qualcuno ha confessato. Nessun punto.", winners: [], void: true }, ctx);
    }
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "WRITE") {
      if (a.k !== "ans" || !g.players.includes(w.id)) no();
      if (D.ans[w.id]) no("Hai già risposto", "ALREADY");
      const s = String(a.v ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (!s) no("Scrivi una risposta");
      D.ans[w.id] = s;
      if (g.players.every((p) => D.ans[p])) this.expire(g, ctx);
      return;
    }
    if (a.k !== "next" || g.phase !== "TALK") no();
    needRef(w);
    vote(g, ctx);
  },
  voted(g, x, ctx) {
    const D = d(g);
    if (x) D.acc.push(x);
    if (x && D.acc.length < D.imp.length) return vote(g, ctx);
    finish(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteClose(g, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "WRITE") {
      D.inn = g.players.filter((p) => D.ans[p]);
      if (D.inn.length >= 4 && D.imp.every((p) => D.ans[p])) return go(g, "SHOW", 8, ctx);
      if (D.tries >= 1) return end(g, { title: "Manche annullata", reason: "Per due volte sono mancate troppe risposte.", winners: [], void: true }, ctx);
      return setup(g, D.tries + 1, ctx);
    }
    if (g.phase === "SHOW") return go(g, "TALK", 120, ctx);
    if (g.phase === "TALK") return vote(g, ctx);
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id), mine = D.imp.includes(w.id) ? D.bad : D.q;
    const list: Block = { t: "list", title: "Le risposte", items: D.inn.map((p) => ({ name: nm(g, p), note: D.ans[p] })) };
    const cover = seat ? { label: "Rivedi la tua domanda", hold: true, blocks: [{ t: "card", label: "La tua domanda", title: mine } as Block] } : undefined;
    const stop: Block[] = w.ref ? [{ t: "buttons", items: [{ label: "Qualcuno ha confessato", act: { k: "void" }, ask: "Annullare la manche?" }] }] : [];
    if (g.phase === "WRITE") {
      const done = !!D.ans[w.id];
      return {
        title: "Rispondi in segreto",
        blocks: [
          ...(D.tries ? [say("Mancavano delle risposte: si riparte con domande nuove.", undefined, "warn")] : []),
          say(!seat ? "Stanno rispondendo." : done ? "Risposta inviata. Aspettiamo gli altri." : "Apri la tua domanda e rispondi.", "lg", done ? "ok" : undefined),
          say("La tua risposta sarà mostrata a tutti con il tuo nome."),
        ],
        cover: seat && !done ? { label: "Apri la tua domanda", hold: false, blocks: [say(mine, "lg"), { t: "input", k: "ans", label: "La tua risposta", confirm: "Invia", max: 40, help: "Breve e sincera." }] } : cover,
      };
    }
    if (g.phase === "SHOW") return { title: "Le risposte", blocks: [say("Guardate chi ha scritto cosa.", "lg"), list], cover };
    const q = say(D.q, "xl");
    if (votePhase(g)) { const v = voteView(g, w); return { ...v, blocks: [...v.blocks, say(`La domanda era: ${D.q}`), list, ...stop], cover }; }
    return { title: "La domanda di tutti", blocks: [q, say(D.imp.length > 1 ? "In due hanno risposto a un'altra domanda. Chi?" : "Qualcuno ha risposto a un'altra domanda. Chi?"), list, ...ref(w, "Vai al voto"), ...stop], cover };
  },
};
