import type { Block, Ctx, G, Game } from "../types";
import { ack, deal, dealView, end, go, leaders, needRef, nm, no, pick, ref, say, shuffle, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";
import { waiting } from "../testi";

type D = { moles: string[]; n: number; q: string; opt: string[]; right: number; ans: Record<string, string>; tie: string[]; got: number; ok: number; lead: number; log: string[] };
const d = (g: G) => g.d as D;
const ROUNDS = 5;
const boss = (g: G) => g.players[d(g).lead % g.players.length];
/** Tre risposte giuste al gruppo, meno di tre alla talpa. L'altra metà la decide il voto finale. */
export const outcome = (ok: number, found: boolean) => (ok >= 3 === found ? (found ? "gruppo" : "talpe") : "pari");

function ask(g: G, ctx: Ctx) {
  const D = d(g), c = ctx.draw("G40"), opt = shuffle([c.a, c.b, c.c, c.d] as string[], ctx);
  Object.assign(D, { n: D.n + 1, q: c.text, opt, right: opt.indexOf(c.a), ans: {}, tie: [], got: -1, lead: D.lead + 1 });
  go(g, "TALK", 75, ctx);
}
function count(g: G, ctx: Ctx) {
  const D = d(g), top = leaders(Object.values(D.ans));
  if (top.length > 1) { D.tie = top; return go(g, "TIE", 20, ctx); }
  settle(g, top.length ? Number(top[0]) : -1, ctx);
}
function settle(g: G, i: number, ctx: Ctx) {
  const D = d(g);
  D.got = i;
  if (i === D.right) D.ok++;
  D.log.push(`${D.q} ${i === D.right ? "Giusta" : "Sbagliata"}: ${D.opt[D.right]}.`);
  go(g, "SHOW", null, ctx);
}
function closed(g: G, who: string | null, ctx: Ctx) {
  const D = d(g), found = !!who && D.moles.includes(who), r = outcome(D.ok, found), win = r === "pari" ? [] : g.players.filter((p) => D.moles.includes(p) === (r === "talpe"));
  const names = D.moles.map((p) => nm(g, p)).join(" e ");
  end(g, { title: r === "pari" ? "Pareggio" : r === "gruppo" ? "Vince il gruppo" : D.moles.length > 1 ? "Vincono le talpe" : "Vince la talpa", reason: `${D.moles.length > 1 ? "Le talpe erano" : "La talpa era"} ${names}. Risposte giuste: ${D.ok} su ${ROUNDS}. ${found ? "L'avete trovata." : who ? `Avete accusato ${nm(g, who)}, che era del gruppo.` : "Non avete accusato nessuno."}`, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: g.players.map((p) => ({ name: nm(g, p), note: D.moles.includes(p) ? "Talpa" : "Gruppo", tone: D.moles.includes(p) ? "bad" : undefined })), log: D.log }, ctx);
}

export const g40: Game = {
  id: "G40", modes: { one: false, many: true }, min: 5, max: 10, options: [],
  start(g, ctx) {
    g.d = { moles: shuffle(g.players, ctx).slice(0, g.players.length > 8 ? 2 : 1), n: 0, q: "", opt: [], right: 0, ans: {}, tie: [], got: -1, ok: 0, lead: ctx.rnd(g.players.length), log: [] } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "DEAL") { if (a.k !== "ack") no(); if (ack(g, w)) ask(g, ctx); return; }
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => closed(g, x, ctx));
    if (g.phase === "BALLOT") {
      if (a.k !== "ans" || !g.players.includes(w.id) || !D.opt[Number(a.v)]) no();
      if (D.ans[w.id]) no("Hai già risposto", "ALREADY");
      D.ans[w.id] = String(Number(a.v));
      if (g.players.every((p) => D.ans[p])) count(g, ctx);
      return;
    }
    if (g.phase === "TIE") { if (a.k !== "tie" || w.id !== boss(g) || !D.tie.includes(a.v!)) no("Decide il portavoce"); return settle(g, Number(a.v), ctx); }
    if (a.k !== "next") no();
    needRef(w);
    if (g.phase === "TALK") return go(g, "BALLOT", 30, ctx);
    if (g.phase === "SHOW") return D.n < ROUNDS ? ask(g, ctx) : go(g, "LAST", 90, ctx);
    if (g.phase === "LAST") startVote(g, ctx, g.players, g.players, "Chi è la talpa?");
  },
  expire(g, ctx) {
    if (votePhase(g)) return voteClose(g, ctx, (x) => closed(g, x, ctx));
    if (g.phase === "TALK") return go(g, "BALLOT", 30, ctx);
    if (g.phase === "BALLOT") return count(g, ctx);
    if (g.phase === "TIE") return settle(g, Number(pick(d(g).tie, ctx)), ctx);
    if (g.phase === "LAST") startVote(g, ctx, g.players, g.players, "Chi è la talpa?");
  },
  view(g, w) {
    const D = d(g), me = w.id, seat = g.players.includes(me), mole = D.moles.includes(me), mates = D.moles.filter((p) => p !== me).map((p) => nm(g, p));
    const live = ["TALK", "BALLOT", "TIE"].includes(g.phase), secret: Block[] = [mole ? { t: "card", label: "Il tuo ruolo", title: "Talpa", body: `${live ? `La risposta giusta è: ${D.opt[D.right]}. Portali fuori strada.` : "Vedrai le risposte giuste in anticipo. Fai sbagliare il gruppo senza farti notare."}${mates.length ? ` Con te c'è ${mates.join(", ")}.` : ""}` } : { t: "card", label: "Il tuo ruolo", title: "Gruppo", body: "Rispondete bene ad almeno tre domande e scoprite chi vi depista." }];
    if (g.phase === "DEAL") return dealView(g, w, secret);
    const cover = seat ? { label: "Il tuo ruolo", blocks: secret, hold: true } : undefined, title = `Domanda ${D.n} di ${ROUNDS}`, q = say(D.q, "xl"), list: Block = { t: "list", items: D.opt.map((x) => ({ name: x })) };
    if (votePhase(g)) return { ...voteView(g, w), cover };
    switch (g.phase) {
      case "TALK": return { title, cover, blocks: [q, list, say("Discutetene ad alta voce. La talpa conosce la risposta."), ...ref(w, "Rispondiamo")] };
      case "BALLOT": return { title, cover, blocks: !seat || D.ans[me] ? [q, say("Risposta data.", undefined, "ok"), ...waiting(g, g.players.filter((p) => !D.ans[p]))] : [{ t: "choose", k: "ans", prompt: D.q, options: D.opt.map((x, i) => ({ id: String(i), label: x })), confirm: "Rispondo" }] };
      case "TIE": return { title, cover, blocks: me === boss(g) ? [say("Parità: decidi tu", "xl"), { t: "choose", k: "tie", prompt: D.q, options: D.tie.map((i) => ({ id: i, label: D.opt[Number(i)] })), confirm: "Questa" }] : [say(`Parità: decide ${nm(g, boss(g))}`, "xl"), say(D.tie.map((i) => D.opt[Number(i)]).join(" oppure "))] };
      case "LAST": return { title: "Chi è la talpa?", cover, blocks: [say(`Risposte giuste: ${D.ok} su ${ROUNDS}`, "xl"), say(D.ok >= 3 ? "Se trovate la talpa avete vinto, se no è pareggio." : "Se trovate la talpa è pareggio, se no vince lei.", "lg"), say("Chi spingeva verso la risposta sbagliata?"), ...ref(w, "Si vota")] };
    }
    const good = D.got === D.right;
    return { title, cover, blocks: [say(D.opt[D.right], "xl"), say(good ? "Avete risposto giusto!" : D.got < 0 ? "Non avete risposto." : `Avevate detto «${D.opt[D.got]}».`, "lg", good ? "ok" : "bad"), say(`Giuste finora: ${D.ok} su ${D.n}.`), ...ref(w, D.n < ROUNDS ? "Prossima domanda" : "Troviamo la talpa"), { t: "list", title: "I voti", items: D.opt.map((x, i) => ({ name: x, note: String(Object.values(D.ans).filter((v) => v === String(i)).length) })) }] };
  },
};
