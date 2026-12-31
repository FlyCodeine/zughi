import type { Block, Ctx, G, Game } from "../types";
import { ack, deal, dealView, end, go, needRef, nm, no, opts, ref, say, shuffle } from "../kit";
import { waiting } from "../testi";

type Past = { team: string[]; sab: number; ok: boolean };
type D = { spies: string[]; lead: number; past: Past[]; team: string[]; votes: Record<string, string>; cards: Record<string, string>; flip: string[]; rejects: number; passed: boolean };
const d = (g: G) => g.d as D;
const SPIES: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const CREW: Record<number, number[]> = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4] };
/** Persone da mandare in missione. */
export const crew = (n: number, m: number) => (CREW[n] ?? [3, 4, 4, 5, 5])[m];
/** Sabotaggi che servono per far fallire la missione: la quarta, da 7 persone in su, ne vuole due. */
export const needed = (n: number, m: number) => (n >= 7 && m === 3 ? 2 : 1);
const MAX_NO = 5;
const lead = (g: G) => g.players[d(g).lead % g.players.length];
const size = (g: G) => crew(g.players.length, d(g).past.length);

function propose(g: G, ctx: Ctx) { Object.assign(d(g), { team: [], votes: {}, cards: {} }); go(g, "TEAM", 90, ctx); }
function finish(g: G, spies: boolean, reason: string, ctx: Ctx) {
  const D = d(g), win = g.players.filter((p) => D.spies.includes(p) === spies);
  end(g, { title: spies ? "Vincono le spie" : "Vince la resistenza", reason, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: g.players.map((p) => ({ name: nm(g, p), note: D.spies.includes(p) ? "Spia" : "Resistenza", tone: D.spies.includes(p) ? "bad" : undefined })), log: D.past.map((x, i) => `Missione ${i + 1}, ${x.team.map((p) => nm(g, p)).join(", ")}: ${x.ok ? "riuscita" : "fallita"}${x.sab ? `, sabotaggi ${x.sab}` : ""}`) }, ctx);
}
function refused(g: G, ctx: Ctx) {
  const D = d(g);
  D.lead++; D.rejects++;
  if (D.rejects >= MAX_NO) return finish(g, true, "Cinque squadre bocciate di fila: la resistenza si è bloccata da sola.", ctx);
  propose(g, ctx);
}
function count(g: G, ctx: Ctx) { const D = d(g); D.passed = Object.values(D.votes).filter((x) => x === "si").length * 2 > g.players.length; go(g, "TALLY", null, ctx); }
function resolve(g: G, ctx: Ctx) {
  const D = d(g), sab = D.team.filter((p) => D.cards[p] === "sab").length, m = D.past.length;
  D.past.push({ team: D.team, sab, ok: sab < needed(g.players.length, m) });
  go(g, "OUT", null, ctx);
}
const path = (g: G): Block => {
  const D = d(g), n = g.players.length;
  return { t: "list", title: "Le cinque missioni", items: Array.from({ length: 5 }, (_, i) => { const x = D.past[i]; return { name: `${i + 1}. ${crew(n, i)} persone${needed(n, i) > 1 ? ", servono 2 sabotaggi" : ""}`, note: x ? (x.ok ? "Riuscita" : `Fallita (${x.sab})`) : i === D.past.length ? "Adesso" : "", tone: x ? (x.ok ? "ok" : "bad") : undefined }; }) };
};

export const g09: Game = {
  id: "G09", modes: { one: false, many: true }, min: 5, max: 10, options: [],
  start(g, ctx) {
    g.d = { spies: shuffle(g.players, ctx).slice(0, SPIES[g.players.length]), lead: ctx.rnd(g.players.length), past: [], team: [], votes: {}, cards: {}, flip: [], rejects: 0, passed: false } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "DEAL") { if (a.k !== "ack") no(); if (ack(g, w)) propose(g, ctx); return; }
    if (g.phase === "TEAM") {
      const ids = [...new Set(String(a.v ?? "").split(","))];
      if (a.k !== "team" || w.id !== lead(g)) no("La squadra la sceglie chi comanda");
      if (ids.length !== size(g) || ids.some((x) => !g.players.includes(x))) no(`Servono ${size(g)} persone`);
      D.team = g.players.filter((p) => ids.includes(p));
      return go(g, "BALLOT", 45, ctx);
    }
    if (g.phase === "BALLOT") {
      if (a.k !== "yn" || !g.players.includes(w.id) || !["si", "no"].includes(a.v!)) no();
      if (D.votes[w.id]) no("Hai già votato", "ALREADY");
      D.votes[w.id] = a.v!;
      if (g.players.every((p) => D.votes[p])) count(g, ctx);
      return;
    }
    if (g.phase === "MISSION") {
      if (a.k !== "card" || !D.team.includes(w.id) || !["ok", "sab"].includes(a.v!)) no();
      if (D.cards[w.id]) no("Hai già scelto", "ALREADY");
      if (a.v === "sab" && !D.spies.includes(w.id)) no("Sei della resistenza: puoi solo far riuscire la missione", "SELF");
      D.cards[w.id] = a.v!;
      if (D.team.every((p) => D.cards[p])) resolve(g, ctx);
      return;
    }
    if (a.k !== "next") no();
    needRef(w);
    if (g.phase === "TALLY") {
      if (!D.passed) return refused(g, ctx);
      D.rejects = 0;
      D.flip = g.players.filter(() => ctx.rnd(2));
      return go(g, "MISSION", 40, ctx);
    }
    const ok = D.past.filter((x) => x.ok).length, bad = D.past.length - ok;
    if (ok === 3) return finish(g, false, "Tre missioni riuscite.", ctx);
    if (bad === 3) return finish(g, true, "Tre missioni sabotate.", ctx);
    D.lead++;
    propose(g, ctx);
  },
  expire(g, ctx) {
    if (g.phase === "TEAM") return refused(g, ctx);
    if (g.phase === "BALLOT") return count(g, ctx);
    if (g.phase === "MISSION") return resolve(g, ctx);
  },
  view(g, w) {
    const D = d(g), me = w.id, seat = g.players.includes(me), spy = D.spies.includes(me), title = `Missione ${Math.min(5, D.past.length + (g.phase === "OUT" ? 0 : 1))}`;
    const secret: Block[] = [spy ? { t: "card", label: "Il tuo ruolo", title: "Spia", body: "Fai fallire tre missioni senza farti scoprire. Con te:", list: D.spies.filter((p) => p !== me).map((p) => nm(g, p)) } : { t: "card", label: "Il tuo ruolo", title: "Resistenza", body: `Fai riuscire tre missioni. Tra voi ci sono ${D.spies.length} spie.` }];
    if (g.phase === "DEAL") return dealView(g, w, secret);
    const cover = seat ? { label: "Il tuo ruolo", blocks: secret, hold: true } : undefined, team = D.team.map((p) => nm(g, p)).join(", "), boss = nm(g, lead(g));
    switch (g.phase) {
      case "TEAM": return { title, cover, blocks: [...(D.rejects ? [say(`Squadre bocciate di fila: ${D.rejects}. Alla quinta vincono le spie.`, undefined, "warn")] : []), ...(me === lead(g)
        ? [say("Comandi tu", "xl"), { t: "many", k: "team", prompt: `Scegli ${size(g)} persone. Puoi metterci anche te.`, options: opts(g, g.players), n: size(g), confirm: "Propongo loro" } as Block]
        : [say(`${boss} sceglie la squadra`, "xl"), say(`Servono ${size(g)} persone. Discutete: di chi vi fidate?`)]), path(g)] };
      case "BALLOT": return { title, cover, blocks: [say(team, "xl"), say(`È la squadra di ${boss}.`), ...(!seat ? [] : D.votes[me] ? [say("Voto registrato.", undefined, "ok")] : [{ t: "choose", k: "yn", prompt: "Li mandiamo in missione?", options: [{ id: "si", label: "Sì" }, { id: "no", label: "No" }], confirm: "Vota" } as Block]), ...waiting(g, g.players.filter((p) => !D.votes[p]))] };
      case "TALLY": return { title, cover, blocks: [say(D.passed ? "Squadra approvata" : "Squadra bocciata", "xl"), say(team), ...ref(w, D.passed ? "Parte la missione" : "Comanda il prossimo"), { t: "list", title: "Chi ha votato cosa", items: g.players.map((p) => ({ name: nm(g, p), note: D.votes[p] === "si" ? "Sì" : D.votes[p] === "no" ? "No" : "–", tone: D.votes[p] === "si" ? "ok" : "bad" })) }] };
      case "MISSION": {
        const go2 = { id: "ok", label: "Riuscita" }, sab = { id: "sab", label: "Sabotaggio" };
        return { title, cover, blocks: D.team.includes(me) && !D.cards[me]
          ? [say("Sei in missione", "xl"), { t: "choose", k: "card", prompt: "Scegli di nascosto. La resistenza può solo farla riuscire.", options: D.flip.includes(me) ? [go2, sab] : [sab, go2], confirm: "Conferma" }]
          : [say("Missione in corso", "xl"), say(D.team.includes(me) ? "Hai scelto. Faccia neutra." : `In missione: ${team}.`), ...waiting(g, D.team.filter((p) => !D.cards[p]))] };
      }
    }
    const x = D.past.at(-1)!;
    return { title, cover, blocks: [say(x.ok ? "Missione riuscita" : "Missione fallita", "xl"), say(x.sab ? `Sabotaggi: ${x.sab} su ${x.team.length} persone.` : "Nessun sabotaggio.", "lg", x.ok ? "ok" : "bad"), say(`C'erano ${x.team.map((p) => nm(g, p)).join(", ")}.`), ...ref(w, "Avanti"), path(g)] };
  },
};
