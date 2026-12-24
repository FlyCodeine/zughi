import type { Ctx, G, Game } from "../types";
import { end, go, isTable, nm, no, opts, pick, ref, say } from "../kit";

const SILL = ["STR", "GNO", "CIA", "PRE", "BRA", "QUA", "SCI", "TRO", "GLI", "FIO", "MEN", "SPA"];
const alive = (g: G) => g.players.filter((p) => g.opts.len !== "long" || (g.d.lost[p] ?? 0) < 3);

function next(g: G, ctx: Ctx) {
  g.d.prompt = g.opts.kind === "sil" ? `Parole con ${pick(SILL.filter((s) => !String(g.d.prompt).endsWith(s)), ctx)}` : ctx.draw("G22").category;
  go(g, "ARMED", null, ctx);
}

export const g22: Game = {
  id: "G22", modes: { one: true, many: false }, min: 3, max: 15,
  how: [
    "Il telefono è la bomba. Compare una categoria: di' una parola giusta e passalo in mano al prossimo.",
    "Parola ripetuta o sbagliata? Il telefono resta a te finché non ne trovi un'altra.",
    "Perde chi lo tiene quando esplode. Se succede durante il passaggio, perde chi lo sta cedendo.",
    "Dopo dieci bombe vince chi ne ha prese meno. Vietato lanciare il telefono.",
  ],
  options: [
    { id: "len", label: "Partita", choices: [{ v: "short", label: "Dieci bombe" }, { v: "long", label: "Tre vite a testa" }], def: "short" },
    { id: "kind", label: "Si gioca con", choices: [{ v: "cat", label: "Categorie" }, { v: "sil", label: "Sillabe" }], def: "cat" },
  ],
  start(g, ctx) {
    g.d = { lost: {}, n: 0, holder: pick(g.players, ctx), prompt: "" };
    go(g, "TEST", null, ctx);
  },
  act(g, w, a, ctx) {
    if (!isTable(w)) no();
    if (g.phase === "TEST" && a.k === "next") return next(g, ctx);
    if (g.phase === "ARMED" && a.k === "next") {
      const lo = g.players.length > 8 ? 20 : 15;
      return go(g, "LIVE", lo + ctx.rnd(61 - lo), ctx);
    }
    if (g.phase === "ARMED" && a.k === "swap") return next(g, ctx);
    // Pagina nascosta o telefono bloccato: la bomba si annulla senza penalità.
    if (g.phase === "LIVE" && a.k === "hidden") { g.d.void = true; return next(g, ctx); }
    if (g.phase === "BOOM" && a.k === "retry") return next(g, ctx);
    if (g.phase === "BOOM" && a.k === "lost" && alive(g).includes(a.v!)) {
      g.d.lost[a.v!] = (g.d.lost[a.v!] ?? 0) + 1;
      g.d.n++;
      const left = alive(g);
      if (g.opts.len === "long" ? left.length === 1 : g.d.n >= 10) {
        const min = Math.min(...g.players.map((p) => g.d.lost[p] ?? 0));
        const winners = g.opts.len === "long" ? left : g.players.filter((p) => (g.d.lost[p] ?? 0) === min);
        return end(g, {
          title: winners.length > 1 ? "Vittoria condivisa" : `Vince ${nm(g, winners[0])}`,
          reason: g.opts.len === "long" ? "È l'ultimo rimasto in gioco." : min === 0 ? "Nessuna bomba esplosa in mano." : `Bombe prese: ${min}.`,
          winners, points: Object.fromEntries(winners.map((p) => [p, 1])),
          reveal: [...g.players].sort((x, y) => (g.d.lost[x] ?? 0) - (g.d.lost[y] ?? 0)).map((p) => ({ name: nm(g, p), note: `${g.d.lost[p] ?? 0} bombe` })),
        }, ctx);
      }
      // Riparte chi ha perso o, se è uscito, il primo in gioco dopo di lui.
      const i = g.players.indexOf(a.v!);
      g.d.holder = [...g.players.slice(i), ...g.players.slice(0, i)].find((p) => left.includes(p));
      g.d.void = false;
      return next(g, ctx);
    }
    no();
  },
  expire(g, ctx) {
    if (g.phase === "LIVE") go(g, "BOOM", null, ctx);
  },
  view(g, w) {
    const score = Object.keys(g.d.lost).length ? [{ t: "list" as const, title: "Bombe prese", items: g.players.map((p) => ({ name: nm(g, p), note: String(g.d.lost[p] ?? 0) })) }] : [];
    if (g.phase === "TEST") return { title: "Prova il segnale", blocks: [say("Alza il volume.", "xl"), say("Quando la bomba esplode sentirete un botto e lo schermo diventerà rosso."), { t: "buttons", items: [{ label: "Prova il botto", act: { k: "test-sound" } }] }, ...ref(w, "Si comincia")] };
    if (g.phase === "ARMED") return { title: g.opts.len === "long" ? `Bomba ${g.d.n + 1}` : `Bomba ${g.d.n + 1} di 10`, blocks: [...(g.d.void ? [say("Bomba annullata: lo schermo si è spento. Nessuna penalità.", undefined, "warn")] : []), say(`Inizia ${nm(g, g.d.holder)}`), say(g.d.prompt, "xl"), ...ref(w, "Accendi la miccia"), { t: "buttons", items: [{ label: "Cambia", act: { k: "swap" } }] }, ...score] };
    if (g.phase === "LIVE") return { title: "Passa!", sound: "tick", blocks: [say(g.d.prompt, "xl"), say("Rispondi e passa il telefono.")] };
    return { title: "Boom!", sound: "boom", blocks: [say("Chi ce l'aveva in mano?", "xl"), { t: "choose", k: "lost", options: opts(g, alive(g)), confirm: "Ha perso" }, { t: "buttons", items: [{ label: "Non siamo d'accordo, rifacciamola", act: { k: "retry" } }] }] };
  },
};
