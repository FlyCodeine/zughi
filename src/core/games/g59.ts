import type { Block, Ctx, G, Game } from "../types";
import { RACERS, TRACKS } from "../corsa/content";
import { applyAction, createGame } from "../corsa/engine";
import type { ActionInput, GameEvent, GameState } from "../corsa/types";
import { end, go, needRef, nm, no, pick, ref, say } from "../kit";

/** `seat[i]` è chi muove i personaggi del posto i. Chi esce resta in pista guidato dal caso. */
type D = { s: GameState; seat: string[]; from: Record<string, number>; out: string[]; seen: number };
const d = (g: G) => g.d as D;
const FINISH = TRACKS.mild.length + 1;
const here = (g: G, i: number) => g.players.includes(d(g).seat[i]);
const idx = (g: G, id: string) => (g.players.includes(id) ? d(g).seat.indexOf(id) : -1);
const pts = (n: number) => `${n} ${n === 1 ? "punto" : "punti"}`;

/** A chi tocca: il posto che deve muovere, oppure null se si aspetta tutti. */
function mover(g: G): number | null {
  const s = d(g).s;
  if (s.phase === "draft") return s.draftOrder[s.draftIndex];
  if (s.phase === "race") return s.pending ? s.pending.playerId : s.racers.find((r) => r.id === s.turn!.actor)!.playerId;
  return null;
}
const free = (s: GameState, i: number) => s.players[i].team.filter((r) => !s.players[i].used.includes(r));

function step(g: G, a: ActionInput, ctx: Ctx) {
  const D = d(g);
  D.s = applyAction(D.s, { ...a, id: `${D.s.revision}`, revision: D.s.revision }, { selectionMode: "simultaneous", drawInt: ctx.rnd });
}

/** Mossa di chi non risponde o non c'è più. */
function auto(g: G, i: number, ctx: Ctx) {
  const s = d(g).s;
  if (s.phase === "draft") step(g, { type: "draft", racerId: pick(s.market, ctx) }, ctx);
  else if (s.phase === "selection") step(g, { type: "select", playerId: i, racerIds: [pick(free(s, i), ctx)] }, ctx);
  else if (s.pending) step(g, { type: "choose", decisionId: s.pending.id, optionId: pick(s.pending.options, ctx).id }, ctx);
  else step(g, { type: "roll" }, ctx);
}

/** Fotografia della pista: da qui la pedina parte per l'animazione. */
function mark(g: G) {
  const D = d(g);
  D.from = Object.fromEntries(D.s.racers.map((r) => [r.id, r.position]));
  D.out = D.s.racers.filter((r) => r.eliminated).map((r) => r.id);
  D.seen = D.s.events.at(-1)?.id ?? 0;
}

/** Va avanti da solo finché non serve una persona, poi apre la fase giusta. */
function flow(g: G, ctx: Ctx) {
  const D = d(g);
  for (let i = 0; i < 2000; i++) {
    const s = D.s;
    if (s.paused) { step(g, { type: "continue" }, ctx); continue; }
    if (s.phase === "selection") {
      const gone = s.players.findIndex((p) => !here(g, p.id) && !s.selections[p.id]);
      if (gone < 0) break;
      auto(g, gone, ctx);
      continue;
    }
    if (s.phase === "reveal") { step(g, { type: "reveal" }, ctx); continue; }
    const m = mover(g);
    if (m === null || here(g, m)) break;
    auto(g, m, ctx);
  }
  const s = D.s, m = mover(g), quick = m !== null && !ctx.online(D.seat[m]);
  if (s.phase === "gameEnd") return finish(g, ctx);
  go(g, s.phase === "draft" ? "DRAFT" : s.phase === "selection" ? "SELECT" : s.phase === "raceEnd" ? "PODIUM" : "RACE", quick ? 8 : s.phase === "selection" ? 60 : s.phase === "raceEnd" ? 40 : 45, ctx);
}

function finish(g: G, ctx: Ctx) {
  const s = d(g).s, max = Math.max(...s.players.map((p) => p.score)), top = s.players.filter((p) => p.score === max), winners = top.map((p) => d(g).seat[p.id]).filter((p) => g.players.includes(p));
  end(g, {
    title: top.length > 1 ? `Palio condiviso: ${top.map((p) => p.name).join(" e ")}` : `Il palio va a ${top[0].name}`, reason: `Con ${pts(max)} in ${s.races === 1 ? "una gara" : `${s.races} gare`}.`,
    winners, points: Object.fromEntries(winners.map((p) => [p, 1])),
    reveal: [...s.players].sort((a, b) => b.score - a.score).map((p) => ({ name: p.name, note: pts(p.score), tone: p.score === max ? "ok" : undefined })),
    log: s.results.map((r) => `Gara ${r.race + 1}: ${r.standings.map((x) => `${RACERS[x.racerId].name} (${s.players[x.playerId].name})`).join(", poi ") || "senza arrivi"}`),
  }, ctx);
}

const racer = (id: string) => ({ id, label: `${RACERS[id].symbol} ${RACERS[id].name}`, sub: RACERS[id].description });
const line = (id: string) => ({ name: `${RACERS[id].symbol} ${RACERS[id].name}`, sub: RACERS[id].description });
const HIDE = new Set(["order", "draft", "selection", "loop", "pause", "turn", "raceEnd", "race"]);

function track(g: G, me: number): Block {
  const D = d(g), s = D.s, fresh = s.events.filter((e: GameEvent) => e.id > D.seen && !HIDE.has(e.type));
  return {
    t: "track", wild: s.track === "wild" || undefined,
    spaces: Array.from({ length: FINISH + 1 }, (_, n) => { const x = TRACKS[s.track].spaces[n]; return !x ? { n } : x.kind === "trip" ? { n, mark: "buca", tone: "bad" as const } : x.kind === "star" ? { n, mark: "★", tone: "ok" as const } : { n, mark: `${x.amount! > 0 ? "+" : "−"}${Math.abs(x.amount!)}`, tone: x.amount! > 0 ? "ok" as const : "bad" as const }; }),
    pawns: s.racers.map((r) => ({ id: r.id, symbol: RACERS[r.id].symbol, name: `${RACERS[r.id].name}, ${s.players[r.playerId].name}`, at: D.from[r.id] ?? 0, color: r.playerId, mine: r.playerId === me || undefined, out: D.out.includes(r.id) || undefined })),
    steps: fresh.map((e) => ({ text: e.message, ...((e.type === "move" || e.type === "teleport") ? { id: e.racerId, to: e.to, ...(e.type === "teleport" ? { jump: true } : {}) } : {}), ...(e.type === "die" ? { die: e.value } : {}), ...(e.type === "eliminate" ? { id: e.racerId, out: true } : {}) })),
  };
}

const standings = (g: G): Block => {
  const s = d(g).s;
  return { t: "list", title: "In pista", items: [...s.racers].sort((a, b) => (a.finished ?? 9) - (b.finished ?? 9) || Number(a.eliminated) - Number(b.eliminated) || b.position - a.position).map((r) => ({
    name: `${RACERS[r.id].symbol} ${RACERS[r.id].name}, ${s.players[r.playerId].name}`, sub: `${RACERS[r.id].description}${r.power && r.power !== r.id ? ` Adesso ha il potere di ${RACERS[r.power].name}: ${RACERS[r.power].description}` : ""}`,
    note: r.finished ? `${r.finished}º` : r.eliminated ? "fuori" : `${r.position || "via"}${r.tripped ? ", a terra" : ""}`, tone: r.eliminated ? "bad" as const : undefined })) };
};
const score = (g: G): Block => ({ t: "list", title: "Punti", items: [...d(g).s.players].sort((a, b) => b.score - a.score).map((p) => ({ name: p.name, note: String(p.score) })) });

export const g59: Game = {
  id: "G59", modes: { one: false, many: true }, min: 3, max: 6,
  how: [
    "Ognuno ha una squadra di personaggi. Per ogni gara ne sceglie uno, in segreto.",
    "A turno si tira il dado e si avanza. Ogni personaggio ha un potere che imbroglia le regole.",
    "Fanno punti solo i primi due al traguardo. Le ultime gare valgono di più.",
    "Vince chi ha più punti alla fine del palio.",
  ],
  options: [
    { id: "races", label: "Gare", choices: [{ v: "4", label: "Quattro" }, { v: "2", label: "Due, più breve" }], def: "4" },
    { id: "team", label: "Le squadre", choices: [{ v: "sorte", label: "A sorte" }, { v: "scelta", label: "Le scegliete a turno" }], def: "sorte", help: "Sceglierle è più tattico, ma allunga l'inizio." },
  ],
  start(g, ctx) {
    g.d = { s: createGame({ names: g.players.map((p) => nm(g, p)), races: Number(g.opts.races) }, { drawInt: ctx.rnd, gameId: g.mid }), seat: [...g.players], from: {}, out: [], seen: 0 } satisfies D;
    if (g.opts.team === "sorte") while (d(g).s.phase === "draft") auto(g, mover(g)!, ctx);
    mark(g);
    flow(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), s = D.s, me = idx(g, w.id);
    if (g.phase === "PODIUM") { if (a.k !== "next") no(); needRef(w); return next(g, ctx); }
    if (me < 0) no();
    if (g.phase === "SELECT") {
      if (a.k !== "pick" || s.selections[me]) no("Hai già scelto", "ALREADY");
      if (!free(s, me).includes(a.v!)) no("Questo personaggio ha già corso");
      step(g, { type: "select", playerId: me, racerIds: [a.v!] }, ctx);
      // Finché manca qualcuno la schermata degli altri non cambia.
      if (D.s.phase !== "selection") { mark(g); flow(g, ctx); }
      return;
    }
    if (mover(g) !== me) no("Non tocca a te");
    if (g.phase === "DRAFT") {
      if (a.k !== "draft" || !s.market.includes(a.v!)) no();
      step(g, { type: "draft", racerId: a.v! }, ctx);
    } else {
      if (s.pending ? a.k !== "do" || !s.pending.options.some((o) => o.id === a.v) : a.k !== "roll") no();
      mark(g);
      step(g, s.pending ? { type: "choose", decisionId: s.pending.id, optionId: a.v! } : { type: "roll" }, ctx);
    }
    flow(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "PODIUM") return next(g, ctx);
    if (g.phase === "SELECT") D.s.players.forEach((p) => { if (!D.s.selections[p.id]) auto(g, p.id, ctx); });
    if (g.phase === "RACE") { mark(g); auto(g, mover(g)!, ctx); }
    if (g.phase === "SELECT") mark(g);
    if (g.phase === "DRAFT") auto(g, mover(g)!, ctx);
    flow(g, ctx);
  },
  leave(g, id, ctx) {
    const D = d(g), m = mover(g), was = m !== null && D.seat[m] === id;
    g.players = g.players.filter((p) => p !== id);
    if (g.phase === "SELECT" ? !D.s.players.some((p) => here(g, p.id) && !D.s.selections[p.id]) || !D.s.selections[D.seat.indexOf(id)] : was) { if (g.phase === "RACE") mark(g); flow(g, ctx); }
  },
  view(g, w) {
    const D = d(g), s = D.s, me = idx(g, w.id), m = mover(g), mine = m !== null && m === me;
    if (g.phase === "DRAFT") return { title: "Le squadre", blocks: [
      say(mine ? "Tocca a te" : `Sceglie ${s.players[m!].name}`, "xl"),
      ...(mine ? [{ t: "choose", k: "draft", prompt: "Chi prendi in squadra?", options: s.market.map(racer), confirm: "Prendo questo" } as Block] : [{ t: "list", title: "Ancora liberi", items: s.market.map(line) } as Block]),
      ...(me >= 0 && s.players[me].team.length ? [{ t: "list", title: "La tua squadra", items: s.players[me].team.map(line) } as Block] : [])] };
    if (g.phase === "SELECT") {
      const title = `Gara ${s.race + 1} di ${s.races}: ${TRACKS[s.track].name}`, missing = s.players.filter((p) => here(g, p.id) && !s.selections[p.id]);
      if (me >= 0 && !s.selections[me]) return { title, blocks: [say("Chi mandi in pista?", "xl"), say("Gli altri lo vedranno solo alla partenza. Ognuno corre una volta sola."), { t: "choose", k: "pick", options: free(s, me).map(racer), confirm: "Manda in pista" }, ...(s.race ? [score(g)] : [])] };
      return { title, blocks: [say("Aspettiamo le altre scelte.", "lg"), { t: "list", title: "Mancano", items: missing.map((p) => ({ name: p.name })) }] };
    }
    const title = `Gara ${s.race + 1} di ${s.races}`;
    if (g.phase === "PODIUM") {
      const r = s.results.at(-1)!;
      return { title, blocks: [track(g, me), ...r.standings.map((x) => say(`${x.place === 1 ? "Primo posto" : "Secondo posto"}: ${RACERS[x.racerId].symbol} ${RACERS[x.racerId].name}, ${s.players[x.playerId].name}. +${x.points}`, "lg")), ...ref(w, "Prossima gara"), score(g)] };
    }
    const actor = s.pending?.actor ?? s.turn!.actor, own = s.racers.find((r) => r.playerId === me);
    return { title, blocks: [
      track(g, me),
      say(mine ? `Tocca a te, ${RACERS[actor].symbol} ${RACERS[actor].name}` : `Tocca a ${s.players[m!].name}, ${RACERS[actor].symbol} ${RACERS[actor].name}`, "lg"),
      ...(mine && s.pending ? [{ t: "choose", k: "do", prompt: s.pending.title, options: s.pending.options.map((o) => (RACERS[o.id] && o.label === RACERS[o.id].name ? { id: o.id, label: `${RACERS[o.id].symbol} ${o.label}`, ...(s.pending!.task.kind === "chooseEgg" || s.pending!.task.kind === "chooseTwin" || s.pending!.task.kind === "chooseCopy" ? { sub: RACERS[o.id].description } : {}) } : { id: o.id, label: o.label })), confirm: "Conferma" } as Block] : []),
      ...(mine && !s.pending ? [{ t: "buttons", items: [{ label: "Comincia il turno", act: { k: "roll" }, main: true }] } as Block] : []),
      ...(own ? [say(`Il tuo potere. ${RACERS[own.power ?? own.id].description}`)] : []),
      standings(g), score(g)] };
  },
};

function next(g: G, ctx: Ctx) {
  const D = d(g);
  // La cronaca della gara chiusa non serve più: lo stato salvato resta piccolo.
  D.s = { ...D.s, events: D.s.events.filter((e) => e.race === D.s.race) };
  step(g, { type: "nextRace" }, ctx);
  mark(g);
  flow(g, ctx);
}
