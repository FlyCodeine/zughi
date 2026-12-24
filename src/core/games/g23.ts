import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, say } from "../kit";

const total = (g: G) => (g.opts.len === "short" ? 10 : 20);
const fingers = (g: G) => (g.opts.len === "short" ? 5 : 10);
const secret = (g: G) => !g.one && g.opts.mode === "secret" && g.players.length >= 5;

function next(g: G, ctx: Ctx) {
  if (g.d.n >= total(g)) return finish(g, ctx);
  g.d.n++;
  g.d.card = ctx.draw("G23", (c) => c.level === "tutti" || g.opts.level === "ragazzi").text;
  g.d.ans = {};
  go(g, "ASK", g.one ? null : 20, ctx);
}

function finish(g: G, ctx: Ctx) {
  if (g.one || secret(g)) return end(g, { title: "Fine delle frasi", reason: g.one ? "Vince chi ha ancora più dita alzate." : "Qui non vince nessuno: contano le storie.", winners: [] }, ctx);
  const left = (p: string) => g.d.left[p] ?? fingers(g);
  const max = Math.max(...g.players.map(left));
  const winners = g.players.filter((p) => left(p) === max);
  end(g, {
    title: winners.length > 1 ? "Vittoria condivisa" : `Vince ${nm(g, winners[0])}`, reason: `Dita ancora alzate: ${max}.`,
    winners, points: Object.fromEntries(winners.map((p) => [p, 1])),
    reveal: [...g.players].sort((a, b) => left(b) - left(a)).map((p) => ({ name: nm(g, p), note: `${left(p)} dita` })),
  }, ctx);
}

/** Con pochi voti su un lato il risultato identificherebbe qualcuno: resta riservato. */
export function aggregate(yes: number, noes: number): string {
  if (yes + noes < 5) return "Dati insufficienti";
  if (yes < 2 || noes < 2) return "Risultato riservato";
  return `${yes} su ${yes + noes} l'hanno fatto`;
}

export const g23: Game = {
  id: "G23", modes: { one: true, many: true }, min: 3, max: 99,
  how: [
    "Compare una frase. Chi l'ha fatto davvero abbassa un dito.",
    "Le storie si raccontano solo se ne avete voglia. Passare è sempre gratis.",
    "In modalità riservata si vede solo quanti l'hanno fatto, mai chi. Servono almeno cinque persone.",
  ],
  options: [
    { id: "mode", label: "Risposte", help: "Riservate: si vede solo il totale, senza punti.", choices: [{ v: "open", label: "Aperte" }, { v: "secret", label: "Riservate" }], def: "open", when: (n, one) => !one && n >= 5 },
    { id: "len", label: "Frasi", choices: [{ v: "short", label: "10" }, { v: "long", label: "20" }], def: "short" },
    { id: "level", label: "Mazzo", choices: [{ v: "tutti", label: "Per tutti" }, { v: "ragazzi", label: "Anche scuola e chat" }], def: "tutti" },
  ],
  start(g, ctx) {
    g.d = { n: 0, left: {}, skips: 0 };
    next(g, ctx);
  },
  act(g, w, a, ctx) {
    if (g.phase === "ASK" && !g.one) {
      if (a.k !== "say" || !["si", "no", "pass", "skip"].includes(a.v!) || !g.players.includes(w.id)) no();
      if (a.v === "skip" && !secret(g)) no();
      if (g.d.ans[w.id]) no("Hai già risposto", "ALREADY");
      g.d.ans[w.id] = a.v;
      // In modalità riservata la finestra è fissa: chiudere prima rivelerebbe chi manca.
      if (!secret(g) && g.players.every((p) => g.d.ans[p])) this.expire(g, ctx);
      return;
    }
    needRef(w);
    if (a.k === "stop") return finish(g, ctx);
    if (a.k !== "next") no();
    next(g, ctx);
  },
  expire(g, ctx) {
    const v = Object.values(g.d.ans as Record<string, string>);
    const n = (x: string) => v.filter((y) => y === x).length;
    if (secret(g)) {
      const skipped = n("skip") > 0;
      g.d.skips = skipped ? g.d.skips + 1 : 0;
      g.d.res = skipped ? "Frase saltata" : aggregate(n("si"), n("no"));
      g.d.who = [];
    } else {
      g.d.who = g.players.filter((p) => g.d.ans[p] === "si");
      for (const p of g.d.who) g.d.left[p] = Math.max(0, (g.d.left[p] ?? fingers(g)) - 1);
      g.d.res = g.d.who.length ? "" : "Nessuno l'ha mai fatto";
    }
    g.d.ans = {};
    go(g, "SHOW", null, ctx);
  },
  leave(g, id) {
    g.players = g.players.filter((p) => p !== id);
    delete g.d.ans?.[id];
  },
  view(g, w) {
    const title = `Frase ${g.d.n} di ${total(g)}`;
    const card = say(g.d.card, "xl");
    const lastOne = g.d.n >= total(g);
    const nav: Block[] = w.ref ? [{ t: "buttons", items: [{ label: lastOne ? "Fine" : "Prossima frase", act: { k: "next" }, main: true }, ...(lastOne ? [] : [{ label: "Chiudi qui", act: { k: "stop" } }])] }] : [];
    if (g.one) return { title, blocks: [card, say(`Chi l'ha fatto abbassa un dito. Si parte con ${fingers(g)} dita alzate.`), ...nav] };
    if (g.phase === "ASK") {
      if (!g.players.includes(w.id)) return { title, blocks: [card] };
      if (g.d.ans[w.id]) return { title, blocks: [card, say("Risposta registrata.", undefined, "ok")] };
      return { title, blocks: [card, { t: "buttons", items: [{ label: "L'ho fatto", act: { k: "say", v: "si" }, main: true }, { label: "Mai", act: { k: "say", v: "no" }, main: true }, { label: "Passo", act: { k: "say", v: "pass" } }, ...(secret(g) ? [{ label: "Salta per tutti", act: { k: "say", v: "skip" } }] : [])] }] };
    }
    return {
      title,
      blocks: [say(g.d.card, "lg"), ...(g.d.res ? [say(g.d.res, "xl")] : []),
        ...(g.d.who.length ? [{ t: "list", title: "L'hanno fatto", items: g.d.who.map((p: string) => ({ name: nm(g, p), note: `${g.d.left[p]} dita` })) } as Block] : []),
        ...(g.d.skips >= 3 ? [say("Tre frasi saltate di fila: forse è ora di cambiare gioco.", undefined, "warn")] : []), ...nav],
    };
  },
};
