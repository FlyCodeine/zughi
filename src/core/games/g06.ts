import type { Block, Ctx, G, Game } from "../types";
import { ack, deal, dealView, end, go, isTable, needRef, nm, no, pick, ref, say, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";

function cards(g: G, ctx: Ctx) {
  const n = g.players.length, at = ctx.rnd(n);
  g.d = { card: ctx.draw("G06"), secret: ctx.rnd(16), mim: pick(g.players, ctx), order: g.players.map((_, i) => g.players[(at + i) % n]), turn: 0 };
  deal(g, ctx);
}

function finish(g: G, kind: "free" | "guessed" | "caught", ctx: Ctx) {
  const m = g.d.mim, word = g.d.card.words[g.d.secret];
  const winners = kind === "caught" ? g.players.filter((p) => p !== m) : [m];
  end(g, {
    title: kind === "caught" ? "Mimetico scoperto" : `Vince il mimetico`,
    reason: `Era ${nm(g, m)}${kind === "free" ? " e non l'avete preso" : kind === "guessed" ? ", scoperto, ma ha indicato la parola giusta" : " e non ha trovato la parola"}. La parola era «${word}».`,
    winners, points: Object.fromEntries(winners.map((p) => [p, kind === "guessed" ? 1 : 2])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: p === m ? "Mimetico" : "Conosceva la parola", tone: p === m ? "bad" : undefined })),
  }, ctx);
}

export const g06: Game = {
  id: "G06", modes: { one: true, many: true }, min: 3, max: 8, options: [],
  how: [
    "Al centro ci sono sedici parole. Tutti sanno qual è quella segreta, tranne il mimetico.",
    "Avete trenta secondi per preparare una parola collegata, poi un solo giro veloce.",
    "Vietato dire le parole della griglia. Ripetere un indizio già detto si può.",
    "Si vota. Il mimetico scoperto può ancora indicare la casella giusta.",
    "Non scoperto vale 2 punti, scoperto ma preciso 1. Altrimenti 2 a tutti gli altri. Si gioca a 5.",
  ],
  start: cards,
  act(g, w, a, ctx) {
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => this.voted!(g, x, ctx));
    switch (g.phase) {
      case "DEAL":
        if (a.k === "skip" && g.players.includes(w.id)) return cards(g, ctx);
        if (a.k !== "ack") no();
        if (ack(g, w)) go(g, "PREP", 30, ctx);
        return;
      case "PREP":
        if (a.k !== "next") no();
        needRef(w);
        return go(g, "TURN", 10, ctx);
      case "TURN":
        if (a.k !== "next" || !(w.ref || w.id === g.d.order[g.d.turn])) no("Non è il tuo turno");
        return this.expire(g, ctx);
      case "TALK":
        if (a.k !== "next") no();
        needRef(w);
        return this.expire(g, ctx);
      case "PICK": {
        const i = Number(a.v);
        if (a.k !== "cell" || !(isTable(w) || w.id === g.d.mim) || !Number.isInteger(i) || i < 0 || i > 15) no("Sceglie il mimetico");
        return finish(g, i === g.d.secret ? "guessed" : "caught", ctx);
      }
      default: no();
    }
  },
  voted(g, x, ctx) {
    if (x !== g.d.mim) return finish(g, "free", ctx);
    go(g, "PICK", 20, ctx);
  },
  expire(g, ctx) {
    if (votePhase(g)) return voteClose(g, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "PREP") return go(g, "TURN", 10, ctx);
    if (g.phase === "TURN") {
      g.d.turn++;
      return g.d.turn < g.players.length ? go(g, "TURN", 10, ctx) : go(g, "TALK", 120, ctx);
    }
    if (g.phase === "TALK") return startVote(g, ctx, g.players, g.players, "Chi è il mimetico?");
    if (g.phase === "PICK") finish(g, "caught", ctx);
  },
  view(g, w) {
    const words: string[] = g.d.card.words;
    const grid: Block = { t: "grid", words };
    const theme = say(g.d.card.theme, "sm");
    const secret: Block[] = !g.players.includes(w.id) ? [] : w.id === g.d.mim
      ? [{ t: "card", title: "Sei il mimetico", body: "Non sai qual è la parola. Ascolta e confonditi con gli altri." }]
      : [{ t: "card", label: "La parola è", title: words[g.d.secret] }];
    if (g.phase === "DEAL") return dealView(g, w, secret, g.one ? [] : [theme, grid], true);
    const cover = secret.length && !g.one ? { label: "Rivedi la tua carta", blocks: secret, hold: true } : undefined;
    if (votePhase(g)) {
      const v = voteView(g, w);
      return { ...v, blocks: [...v.blocks, theme, grid], cover };
    }
    if (g.phase === "PREP") return { title: "Preparate una parola", blocks: [say("Pensate a un indizio, senza dirlo ancora."), theme, grid, ...ref(w, "Siamo pronti")], cover };
    if (g.phase === "TURN") {
      const sp = g.d.order[g.d.turn];
      return { title: `Voce ${g.d.turn + 1} di ${g.players.length}`, blocks: [say(sp === w.id ? "Tocca a te" : `Tocca a ${nm(g, sp)}`, "xl"), ...(w.ref || sp === w.id ? ref({ ...w, ref: true }, "Prossimo") : []), theme, grid], cover };
    }
    if (g.phase === "TALK") return { title: "Discussione", blocks: [say("Chi ha improvvisato?", "xl"), theme, grid, ...ref(w, "Vai al voto")], cover };
    const can = isTable(w) || w.id === g.d.mim;
    return { title: "Ultima possibilità", blocks: [say(w.id === g.d.mim ? "Ti hanno scoperto. Tocca la parola segreta." : `${nm(g, g.d.mim)} era il mimetico. ${isTable(w) ? "Toccate la parola che indica." : "Sta scegliendo una parola."}`, "lg"), theme, { t: "grid", words, k: can ? "cell" : undefined }] };
  },
};
