import type { Block, Ctx, G, Game } from "../types";
import { Err } from "../types";
import { bump, end, endTeams, go, isTable, makeTeams, needRef, nm, no, norm, say, scoreList, shuffle, TEAM, teamList } from "../kit";

type D = {
  teams: string[][]; pts: number[]; count: number[]; turn: number; giver: string; per: number; size: number; notes: { by: string; text: string }[]; full: string[];
  cards: string[]; pile: number[]; re: Record<number, number>; m: number; left: number; hits: number; dry: number; news: string;
};
const d = (g: G) => g.d as D;
const RULE = [
  { title: "Descrizione", text: "Parla quanto vuoi, ma senza dire la parola né un suo pezzo." },
  { title: "Una parola sola", text: "Un solo indizio di una parola, poi silenzio." },
  { title: "Mimo", text: "Solo gesti. Niente parole e niente versi." },
];
const team = (g: G) => d(g).turn % d(g).teams.length;

function fill(g: G, ctx: Ctx) {
  const D = d(g), seen = new Set(D.notes.map((x) => norm(x.text)));
  D.cards = D.notes.map((x) => x.text);
  for (let i = 0; D.cards.length < D.size && i < 400; i++) {
    const w = ctx.draw("G15").word as string;
    if (!seen.has(norm(w))) { seen.add(norm(w)); D.cards.push(w); }
  }
  D.notes = [];
  D.pile = shuffle(D.cards.map((_, i) => i), ctx);
  go(g, "TEAMS", null, ctx);
}

function ready(g: G, ctx: Ctx) {
  const D = d(g), t = team(g);
  D.giver = D.teams[t][D.count[t] % D.teams[t].length];
  D.hits = 0;
  go(g, "READY", null, ctx);
}

/** Mazzo vuoto: stesse carte rimescolate e regola nuova. Restituisce false se era l'ultima manche. */
function nextRound(g: G, ctx: Ctx): boolean {
  const D = d(g);
  if (D.m >= 2) { endTeams(g, D.teams, D.pts, ctx); return false; }
  D.m++;
  D.re = {};
  D.dry = 0;
  D.pile = shuffle(D.cards.map((_, i) => i), ctx);
  return true;
}

const bottom = (g: G) => { const D = d(g), c = D.pile.shift()!; D.pile.push(c); D.re[c] = (D.re[c] ?? 0) + 1; };

function closeTurn(g: G, ctx: Ctx) {
  const D = d(g);
  D.news = `${nm(g, D.giver)} ne ha fatte indovinare ${D.hits}.`;
  D.count[team(g)]++;
  D.dry = D.hits ? 0 : D.dry + 1;
  D.turn++;
  if (D.dry >= D.teams.length) {
    const hard = [...D.pile].sort((a, b) => (D.re[b] ?? 0) - (D.re[a] ?? 0))[0];
    D.pile = D.pile.filter((x) => x !== hard);
    D.dry = 0;
    D.news = `Nessuno indovina da un giro: «${D.cards[hard]}» esce da questa manche.`;
    if (!D.pile.length && !nextRound(g, ctx)) return;
  }
  ready(g, ctx);
}

const mine = (g: G, p: string) => d(g).notes.filter((x) => x.by === p).length;
const ended = (g: G, p: string) => mine(g, p) >= d(g).per || d(g).full.includes(p);

export const g15: Game = {
  id: "G15", modes: { one: true, many: true }, min: 4, max: 20,
  how: [
    "Ognuno scrive dei biglietti: persone, cose, luoghi, film. Finiscono tutti in un solo mazzo.",
    "A squadre, trenta secondi a turno: uno suggerisce, i compagni indovinano.",
    "Stesse parole per tre manche: prima si descrive, poi una parola sola, infine solo mimo.",
    "Ogni biglietto indovinato vale un punto. Vince il totale delle tre manche.",
  ],
  options: [
    { id: "deck", label: "Biglietti", choices: [{ v: "own", label: "Li scriviamo noi" }, { v: "auto", label: "Mazzo pronto" }], def: "own" },
    { id: "size", label: "Quanti", choices: [{ v: "40", label: "40" }, { v: "24", label: "24" }], def: "40" },
    { id: "mime", label: "Manche", choices: [{ v: "no", label: "Tutte e tre" }, { v: "si", label: "Solo mimo" }], def: "no" },
  ],
  start(g, ctx) {
    const teams = makeTeams(g, ctx), size = Number(g.opts.size);
    g.d = { teams, pts: teams.map(() => 0), count: teams.map(() => 0), turn: 0, giver: "", per: Math.max(1, Math.floor(size / g.players.length)), size, notes: [], full: [], cards: [], pile: [], re: {}, m: g.opts.mime === "si" ? 2 : 0, left: 0, hits: 0, dry: 0, news: "" } satisfies D;
    if (g.opts.deck === "auto") return fill(g, ctx);
    go(g, "NOTES", null, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), holds = isTable(w) || w.id === D.giver;
    switch (g.phase) {
      case "NOTES": {
        if (a.k === "close") { needRef(w); return fill(g, ctx); }
        if (!g.players.includes(w.id) || ended(g, w.id)) no("Hai finito i tuoi biglietti");
        if (a.k === "enough") D.full.push(w.id);
        else if (a.k === "note") {
          const s = String(a.v ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
          if (!norm(s)) no("Scrivi qualcosa");
          if (D.notes.some((x) => norm(x.text) === norm(s))) throw new Err("DUPLICATE_CLUE", "Questo biglietto c'è già: scrivine un altro");
          D.notes.push({ by: w.id, text: s });
        } else no();
        if (g.players.every((p) => ended(g, p))) fill(g, ctx);
        return;
      }
      case "TEAMS":
        needRef(w);
        if (a.k === "mix") { D.teams = makeTeams(g, ctx); return bump(g); }
        if (a.k !== "next") no();
        return ready(g, ctx);
      case "READY":
        if (a.k === "skip-turn") { needRef(w); D.count[team(g)]++; D.turn++; D.news = `${nm(g, D.giver)} salta il turno.`; return ready(g, ctx); }
        if (a.k !== "next" || !holds) no("Non tocca a te");
        return go(g, "PLAY", 30, ctx);
      case "PLAY":
        if (!holds) no("Non tocca a te");
        if (a.k === "ok") {
          D.pts[team(g)]++;
          D.hits++;
          D.pile.shift();
          if (D.pile.length) return bump(g);
          D.left = (g.deadline! - ctx.now) / 1000;
          if (nextRound(g, ctx)) go(g, "SWAP", null, ctx);
          return;
        }
        if (a.k !== "bad" && !(a.k === "pass" && D.m > 0)) no();
        bottom(g);
        return bump(g);
      case "SWAP":
        if (a.k !== "next" || !holds) no("Non tocca a te");
        return go(g, "PLAY", D.left, ctx);
      default: no();
    }
  },
  expire(g, ctx) {
    if (g.phase !== "PLAY") return;
    bottom(g);
    closeTurn(g, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g), was = D.giver === id;
    g.players = g.players.filter((p) => p !== id);
    D.teams = D.teams.map((t) => t.filter((p) => p !== id));
    if (D.teams.some((t) => t.length < 2)) return end(g, { title: "Partita annullata", reason: "Una squadra è rimasta con una sola persona.", winners: [], void: true }, ctx);
    if (g.phase === "NOTES" && g.players.every((p) => ended(g, p))) return fill(g, ctx);
    if (!was) return;
    if (g.phase === "PLAY") { bottom(g); closeTurn(g, ctx); }
    else if (g.phase === "READY" || g.phase === "SWAP") ready(g, ctx);
  },
  view(g, w) {
    const D = d(g), holds = isTable(w) || w.id === D.giver, seat = g.players.includes(w.id), rule = RULE[D.m];
    if (g.phase === "NOTES") {
      const missing = g.players.filter((p) => !ended(g, p)), n = mine(g, w.id);
      if (seat && !ended(g, w.id)) return { title: g.one ? `${nm(g, w.id)}, i tuoi biglietti` : "I tuoi biglietti", pass: g.one ? missing[0] : undefined, blocks: [
        say("Persone, cose, luoghi, film: basta che li conoscano tutti."),
        { t: "input", k: "note", label: `Biglietto ${n + 1} di ${D.per}`, confirm: "Metti nel mazzo", max: 40 },
        { t: "buttons", items: [{ label: "Non ne ho altri", act: { k: "enough" }, ask: "Completa il sito?" }] }] };
      return { title: "I biglietti", pass: g.one ? missing[0] : undefined, blocks: [say("Aspettiamo chi sta ancora scrivendo.", "lg"), { t: "list", title: "Mancano", items: missing.map((p) => ({ name: nm(g, p), note: `${mine(g, p)} su ${D.per}` })) },
        ...(w.ref && !g.one ? [{ t: "buttons", items: [{ label: "Basta così", act: { k: "close" }, ask: "Completare con il mazzo pronto?" }] } as Block] : [])] };
    }
    if (g.phase === "TEAMS") return { title: "Squadre", blocks: [say(`${D.cards.length} biglietti nel mazzo.`), teamList(g, D.teams), ...(w.ref ? [{ t: "buttons", items: [{ label: "Cominciamo", act: { k: "next" }, main: true }, { label: "Rimescola", act: { k: "mix" } }] } as Block] : [])] };
    const title = `${rule.title}, squadra ${TEAM[team(g)]}`;
    const who = say(!g.one && holds ? "Tocca a te" : g.one ? `Il telefono a ${nm(g, D.giver)}` : `Suggerisce ${nm(g, D.giver)}`, "xl");
    if (g.phase === "READY") return { title, blocks: [
      ...(D.news ? [say(D.news, undefined, "ok")] : []), who, say(rule.text),
      ...(holds || w.ref ? [{ t: "buttons", items: [...(holds ? [{ label: "Via, 30 secondi", act: { k: "next" }, main: true }] : []), ...(w.ref && !g.one ? [{ label: "Salta il turno", act: { k: "skip-turn" }, ask: "Passare alla squadra dopo?" }] : [])] } as Block] : []),
      say(`Biglietti rimasti: ${D.pile.length}`, "sm"), scoreList(D.pts)] };
    if (g.phase === "SWAP") return { title: `Nuova manche: ${rule.title}`, blocks: [say(rule.text, "xl"), say(`Il mazzo riparte. ${nm(g, D.giver)} ha ancora ${Math.ceil(D.left)} secondi.`), ...(holds ? [{ t: "buttons", items: [{ label: "Riprendi", act: { k: "next" }, main: true }] } as Block] : []), scoreList(D.pts)] };
    if (!holds) return { title, blocks: [who, say(rule.text), say(`Indovinati in questo turno: ${D.hits}`, "lg"), scoreList(D.pts)] };
    return { title, blocks: [
      { t: "card", title: D.cards[D.pile[0]], body: rule.text },
      { t: "buttons", items: [{ label: "Indovinato", act: { k: "ok" }, main: true }, { label: "Errore", act: { k: "bad" } }, ...(D.m > 0 ? [{ label: "Passo", act: { k: "pass" } }] : [])] },
      say(`Indovinati in questo turno: ${D.hits}`)] };
  },
};
