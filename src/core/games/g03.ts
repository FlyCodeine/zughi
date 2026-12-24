import type { Block, Ctx, G, Game, Who } from "../types";
import { Err } from "../types";
import { ack, deal, dealView, end, go, isTable, needRef, nm, no, norm, pick, ref, say, shuffle, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";

type D = {
  card: any; imp: string[]; order: string[]; laps: number; turn: number; entries: { id: string; lap: number; text: string | null; key: string }[];
  found: string[]; guess?: string; yes: Record<string, string>;
};
const d = (g: G) => g.d as D;
const speaker = (g: G) => d(g).order[d(g).turn % d(g).order.length];
const lap = (g: G) => Math.floor(d(g).turn / d(g).order.length) + 1;
const rec = (g: G) => g.opts.rec === "si";
const secs = (g: G) => (g.opts.slow === "si" ? 35 : 20);

function cards(g: G, ctx: Ctx) {
  const n = g.players.length;
  const count = n >= 10 || (n >= 7 && g.opts.imp === "2") ? 2 : 1;
  const imp = shuffle(g.players, ctx).slice(0, count);
  // Il primo a parlare pesa 1 se impostore e 2 se innocente: è svantaggiato, ma mai escluso.
  const bag = g.players.flatMap((p) => (imp.includes(p) ? [p] : [p, p]));
  const at = g.players.indexOf(pick(bag, ctx));
  const dir = ctx.rnd(2) ? 1 : -1;
  const order = g.players.map((_, i) => g.players[(at + dir * i + n * 2) % n]);
  g.d = { card: ctx.draw("G03"), imp, order, laps: n <= 5 ? 3 : 2, turn: 0, entries: [], found: [], yes: {} } satisfies D;
  deal(g, ctx);
}

function openTurn(g: G, ctx: Ctx) {
  if (d(g).turn >= d(g).order.length * d(g).laps) return go(g, "TALK", 120, ctx);
  if (g.one && rec(g)) return go(g, "READY", 10, ctx);
  go(g, "TURN", secs(g), ctx);
}

/** Convalida forma e ripetizioni. Non confronta mai con la soluzione, per non farla scoprire. */
export function parseClue(raw: string, taken: string[]): { text: string; key: string } {
  const text = raw.normalize("NFKC").trim().replaceAll("’", "'");
  if (!/^\p{L}[\p{L}\p{M}]*(?:['-]\p{L}[\p{L}\p{M}]*)*$/u.test(text) || [...text].length > 32)
    throw new Err("INVALID_CLUE", "Scrivi una sola parola, senza spazi o numeri");
  const key = text.toLocaleLowerCase("it-IT");
  if (taken.includes(key)) throw new Err("DUPLICATE_CLUE", "Questa parola è già stata detta");
  return { text, key };
}

function finish(g: G, impWin: boolean, reason: string, ctx: Ctx) {
  const D = d(g);
  const winners = g.players.filter((p) => D.imp.includes(p) === impWin);
  end(g, {
    title: impWin ? (D.imp.length > 1 ? "Vincono gli impostori" : "Vince l'impostore") : "Impostore smascherato",
    reason: `${reason} La parola era «${D.card.word}».`,
    winners, points: Object.fromEntries(winners.map((p) => [p, impWin ? 3 : 1])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: D.imp.includes(p) ? "Impostore" : "Innocente", tone: D.imp.includes(p) ? "bad" : undefined })),
  }, ctx);
  D.entries = [];
}

const vote = (g: G, ctx: Ctx) => {
  const alive = g.players.filter((p) => !d(g).found.includes(p));
  startVote(g, ctx, alive, alive, "Chi è l'impostore?");
};

const clues = (g: G): Block[] =>
  rec(g) && d(g).entries.length
    ? [{ t: "clues", laps: d(g).laps, rows: d(g).entries.map((e) => ({ name: nm(g, e.id), lap: e.lap, text: e.text })) }]
    : [];

export const g03: Game = {
  id: "G03", modes: { one: true, many: true }, min: 3, max: 12,
  how: [
    "Tutti vedono la stessa parola, tranne l'impostore che ha solo un indizio vago.",
    "A turno ognuno dice una parola collegata. Troppo precisa aiuta l'impostore, troppo vaga ti rende sospetto.",
    "Fino a cinque persone si fanno tre giri, altrimenti due. Poi si discute e si vota.",
    "Se votate un innocente vince l'impostore. Se lo scoprite, può ancora salvarsi indovinando la parola.",
  ],
  options: [
    { id: "rec", label: "Registra gli indizi", help: "Scrivete una parola a turno. Durante la discussione vedrete chi ha detto cosa.", choices: [{ v: "no", label: "No" }, { v: "si", label: "Sì" }], def: "no" },
    { id: "imp", label: "Impostori", choices: [{ v: "1", label: "Uno" }, { v: "2", label: "Due" }], def: "1", when: (n) => n >= 7 && n <= 9 },
    { id: "hint", label: "Cosa vede l'impostore", choices: [{ v: "hint", label: "Un indizio" }, { v: "cat", label: "La categoria" }, { v: "no", label: "Niente" }], def: "hint" },
    { id: "slow", label: "Tempo a turno", choices: [{ v: "no", label: "20 secondi" }, { v: "si", label: "35 secondi" }], def: "no" },
  ],
  start: cards,
  act(g, w, a, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => this.voted!(g, x, ctx));
    switch (g.phase) {
      case "DEAL":
        if (a.k === "skip" && g.players.includes(w.id)) return cards(g, ctx);
        if (a.k !== "ack") no();
        if (ack(g, w)) openTurn(g, ctx);
        return;
      case "READY":
        if (a.k !== "next") no();
        return go(g, "TURN", secs(g), ctx);
      case "TURN": {
        const mine = isTable(w) || w.id === speaker(g);
        if (rec(g)) {
          if (a.k !== "clue" || !mine) no("Non è il tuo turno");
          const c = parseClue(String(a.v ?? ""), D.entries.map((e) => e.key));
          D.entries.push({ id: speaker(g), lap: lap(g), ...c });
        } else if (a.k !== "next" || !(mine || w.ref)) no("Non è il tuo turno");
        D.turn++;
        return openTurn(g, ctx);
      }
      case "TALK":
      case "TALK2":
        if (a.k !== "next") no();
        needRef(w);
        return vote(g, ctx);
      case "GUESS": {
        const last = D.found[D.found.length - 1];
        if (g.one) {
          if (a.k !== "next") no();
          return go(g, "JUDGE", null, ctx);
        }
        if (a.k !== "guess" || w.id !== last) no("Tocca all'impostore");
        const s = String(a.v ?? "").trim().slice(0, 40);
        if (!s) no("Scrivi la parola");
        D.guess = s;
        if (norm(s) === norm(D.card.word)) return finish(g, true, `Avete scoperto ${nm(g, last)}, che però ha indovinato.`, ctx);
        return go(g, "JUDGE", 20, ctx);
      }
      case "JUDGE": {
        const last = D.found[D.found.length - 1];
        if (a.k !== "judge" || (a.v !== "si" && a.v !== "no")) no();
        if (!g.one) {
          if (!g.players.includes(w.id) || D.imp.includes(w.id)) no("Decidono gli innocenti");
          if (D.yes[w.id]) no("Hai già risposto", "ALREADY");
          D.yes[w.id] = a.v!;
          if (Object.keys(D.yes).length < g.players.length - D.imp.length) return;
          return this.expire(g, ctx);
        }
        return finish(g, a.v === "si", a.v === "si" ? `Avete scoperto ${nm(g, last)}, che però ha indovinato.` : `${nm(g, last)} non ha indovinato.`, ctx);
      }
      default: no();
    }
  },
  voted(g, x, ctx) {
    const D = d(g);
    if (!x) return finish(g, true, "Non vi siete messi d'accordo su nessuno.", ctx);
    if (!D.imp.includes(x)) return finish(g, true, `${nm(g, x)} era innocente.`, ctx);
    D.found.push(x);
    if (D.found.length < D.imp.length) return go(g, "TALK2", 30, ctx);
    go(g, "GUESS", g.one ? null : 20, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteClose(g, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "READY") return go(g, "TURN", secs(g), ctx);
    if (g.phase === "TURN") {
      if (rec(g)) D.entries.push({ id: speaker(g), lap: lap(g), text: null, key: "" });
      D.turn++;
      return openTurn(g, ctx);
    }
    if (g.phase === "TALK" || g.phase === "TALK2") return vote(g, ctx);
    const last = D.found[D.found.length - 1];
    if (g.phase === "GUESS") return finish(g, false, `${nm(g, last)} non ha risposto in tempo.`, ctx);
    if (g.phase === "JUDGE") {
      const need = Math.floor((g.players.length - D.imp.length) / 2) + 1;
      const ok = Object.values(D.yes).filter((v) => v === "si").length >= need;
      finish(g, ok, `${nm(g, last)} ha risposto «${D.guess}» e ${ok ? "gliel'avete data buona" : "non basta"}.`, ctx);
    }
  },
  view(g, w: Who) {
    const D = d(g);
    const imp = D.imp.includes(w.id);
    const hint = g.opts.hint === "cat" ? `Categoria: ${D.card.category}` : g.opts.hint === "no" ? "Nessun indizio: ascolta gli altri." : `Indizio: ${D.card.hint}`;
    const secret: Block[] = !g.players.includes(w.id) ? [] : imp
      ? [{ t: "card", title: "Sei l'impostore", body: hint, list: D.imp.length > 1 ? ["Siete in due, ma non sai chi è l'altro."] : undefined }]
      : [{ t: "card", label: "La parola è", title: D.card.word, body: D.imp.length > 1 ? "Gli impostori sono due." : "L'impostore è uno." }];
    if (g.phase === "DEAL") return dealView(g, w, secret, [], true);
    const cover = secret.length && !g.one ? { label: "Rivedi la tua carta", blocks: secret, hold: true } : undefined;
    if (votePhase(g)) {
      const v = voteView(g, w);
      return { ...v, blocks: [...v.blocks, ...clues(g)], cover };
    }
    const sp = speaker(g);
    const after = d(g).turn + 1 < D.order.length * D.laps ? D.order[(D.turn + 1) % D.order.length] : null;
    const last = D.found[D.found.length - 1];
    const out = D.found.includes(w.id);
    switch (g.phase) {
      case "READY":
        return { title: `Giro ${lap(g)} di ${D.laps}`, blocks: [say(`Passa a ${nm(g, sp)}`, "xl"), ...ref(w, "Sono pronto"), ...clues(g)] };
      case "TURN": {
        const mine = isTable(w) || w.id === sp;
        const act: Block[] = !mine && !(w.ref && !rec(g)) ? []
          : rec(g) ? [{ t: "input", k: "clue", label: `La parola di ${nm(g, sp)}`, confirm: "Conferma", max: 32, help: "Dilla anche ad alta voce." }]
          : [{ t: "buttons", items: [{ label: mine && !g.one ? "Ho detto la mia" : "Prossimo", act: { k: "next" }, main: mine }] }];
        return {
          title: `Giro ${lap(g)} di ${D.laps}`,
          blocks: [
            say(mine && !g.one ? "Tocca a te" : `Tocca a ${nm(g, sp)}`, "xl"),
            say(after ? `Una sola parola. Poi ${nm(g, after)}.` : "Una sola parola, l'ultima del giro."),
            ...act, ...clues(g),
          ],
          cover,
        };
      }
      case "TALK":
        return { title: "Discussione", blocks: [say("Chi non sapeva la parola?", "xl"), ...clues(g), ...ref(w, "Vai al voto")], cover };
      case "TALK2":
        return { title: "Ne manca uno", blocks: [say(`${nm(g, last)} era un impostore.`, "xl"), say("Trenta secondi, poi votate per il secondo."), ...clues(g), ...ref(w, "Vai al voto")], cover };
      case "GUESS":
        return {
          title: "Ultima possibilità",
          blocks: g.one
            ? [say(`${nm(g, last)}, qual è la parola?`, "xl"), say("Venti secondi e un solo tentativo, a voce."), ...ref(w, "Ha risposto, scopri la parola")]
            : w.id === last
              ? [say("Ti hanno scoperto. Qual è la parola?", "lg"), { t: "input", k: "guess", label: "La parola segreta", confirm: "Rispondi", max: 40 }]
              : [say(`${nm(g, last)} era ${D.imp.length > 1 ? "l'altro impostore" : "l'impostore"}.`, "xl"), say("Ha venti secondi per indovinare la parola.")],
        };
      default: {
        const judge: Block = { t: "buttons", items: [{ label: "Sì, vale", act: { k: "judge", v: "si" }, main: true }, { label: "No", act: { k: "judge", v: "no" } }] };
        if (g.one) return { title: "Verifica", blocks: [say(`La parola era «${D.card.word}».`, "xl"), say(`${nm(g, last)} ha indovinato?`), judge] };
        const can = g.players.includes(w.id) && !imp && !out && !D.yes[w.id];
        return {
          title: "Verifica",
          blocks: [say(`«${D.guess}»`, "xl"), say(can ? `La parola era «${D.card.word}». Vale come risposta giusta?` : "Gli innocenti stanno decidendo se vale."), ...(can ? [judge] : [])],
        };
      }
    }
  },
};
