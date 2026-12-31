import deck from "../content/mazzi.json";
import extra from "../content/extra.json";
import { quarta } from "../content/quarta";
import { quinta } from "../content/quinta";
import { seconda } from "../content/seconda";
import { sesta } from "../content/sesta";
import { MAX_DRAW } from "./draw";
import { GAMES } from "./games";
import { no, secureInt } from "./kit";
import { type Act, type Block, type Ctx, type G, type View } from "./types";

export type Seat = { id: string; name: string; online: boolean; offAt?: number; joined: number; watch?: boolean };

/** Stato completo di un tavolo. Vive nella Durable Object oppure, con un solo telefono, nel browser. */
export type Table = {
  code: string; one: boolean; seats: Seat[]; host: string; locked: boolean;
  gid: string | null; opts: Record<string, string>; g: G | null;
  /** Gioco scelto da chi conduce, prima di cominciare. */
  pick?: string;
  scores: Record<string, number>; rounds: number; seen: Record<string, string[]>;
  paused: number | null; note?: string; nextId: number;
};

export type SeatInfo = { id: string; name: string; online: boolean; playing: boolean; score: number };
export type Shown = {
  code: string; you: string; host: string; locked: boolean; paused: boolean;
  seats: SeatInfo[]; gid: string | null; pick: string | null; opts: Record<string, string>; rounds: number; note?: string; view: View | null;
};

export const CARDS = [...(deck as any[]), ...(extra as any[]), ...seconda, ...quarta, ...quinta, ...sesta];

export const newTable = (code: string, one: boolean): Table => ({
  code, one, seats: [], host: "", locked: false, gid: null, opts: {}, g: null, scores: {}, rounds: 0, seen: {}, paused: null, nextId: 1,
});

export function makeCtx(t: Table, now: number, rnd: Ctx["rnd"] = secureInt): Ctx {
  return {
    now, rnd,
    online: (id) => t.one || !!t.seats.find((s) => s.id === id)?.online,
    draw(game, ok = () => true) {
      const all = CARDS.filter((c) => c.game === game && ok(c));
      let left = all.filter((c) => !t.seen[game]?.includes(c.id));
      if (!left.length) {
        // Mazzo esaurito: si riparte senza riproporre subito l'ultima carta.
        const last = t.seen[game]?.at(-1);
        t.seen[game] = [];
        left = all.filter((c) => c.id !== last);
      }
      const c = left[rnd(left.length)];
      (t.seen[game] ??= []).push(c.id);
      return c;
    },
  };
}

export function cleanName(raw: unknown): string {
  const s = String(raw ?? "").normalize("NFKC").replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim();
  const name = [...s].slice(0, 20).join("");
  if (!name) no("Scrivi un nome", "BAD_NAME");
  return name;
}

export function addSeat(t: Table, rawName: unknown, now: number): Seat {
  const name = cleanName(rawName);
  if (t.locked) no("Il tavolo non accetta altre persone", "LOCKED");
  if (t.seats.length >= 104) no("Il tavolo è pieno", "FULL");
  if (t.seats.some((s) => s.name.toLocaleLowerCase("it-IT") === name.toLocaleLowerCase("it-IT"))) no("Questo nome è già al tavolo: usane un altro", "NAME_TAKEN");
  const seat: Seat = { id: `p${t.nextId++}`, name, online: true, joined: now };
  t.seats.push(seat);
  if (!t.host) t.host = seat.id;
  return seat;
}

/** Fa entrare nella partita in corso chi è appena arrivato, se il gioco lo prevede. */
export function joinRunning(t: Table, id: string, ctx: Ctx) {
  const g = t.g, s = t.seats.find((x) => x.id === id);
  if (!g || !s || g.phase === "END" || t.paused !== null || g.players.includes(id) || g.players.length >= GAMES[g.id].max || !GAMES[g.id].join) return;
  g.names[id] = s.name;
  GAMES[g.id].join!(g, id, ctx);
}

export function removeSeat(t: Table, id: string, ctx: Ctx) {
  const g = t.g;
  t.seats = t.seats.filter((s) => s.id !== id);
  delete t.scores[id];
  if (t.host === id) passHost(t);
  if (!g || g.phase === "END" || !g.players.includes(id)) return;
  const game = GAMES[g.id];
  if (game.leave && g.players.length > game.min) game.leave(g, id, ctx);
  else toLobby(t, "Partita annullata: è uscita una persona. Nessun punto assegnato.");
}

/** I comandi passano al più anziano ancora collegato. */
export function passHost(t: Table) {
  const next = t.seats.filter((s) => s.online && s.id !== t.host).sort((a, b) => a.joined - b.joined)[0] ?? t.seats.find((s) => s.id !== t.host);
  if (next) t.host = next.id;
}

export function toLobby(t: Table, note?: string) {
  t.g = null;
  t.paused = null;
  t.note = note;
}

/** Tiene solo le opzioni previste, con valori ammessi. */
export function cleanOpts(gid: string, raw: unknown, n: number, one: boolean): Record<string, string> {
  const r = (raw ?? {}) as Record<string, unknown>;
  return Object.fromEntries(GAMES[gid].options.map((o) => [o.id, (!o.when || o.when(n, one)) && o.choices.some((c) => c.v === r[o.id]) ? String(r[o.id]) : o.def]));
}

export function startGame(t: Table, gid: string, rawOpts: unknown, ctx: Ctx) {
  const game = GAMES[gid];
  if (!game) no("Gioco sconosciuto", "BAD_GAME");
  if (!(t.one ? game.modes.one : game.modes.many)) no("Questo gioco non si può giocare così", "BAD_MODE");
  if (t.g && t.g.phase !== "END") no("C'è già una partita in corso", "BUSY");
  const seats = t.seats.filter((s) => (t.one || s.online) && !s.watch);
  if (seats.length < game.min) no(`Servono almeno ${game.min} persone collegate`, "TOO_FEW");
  if (seats.length > game.max) no(`Si gioca al massimo in ${game.max}: dividetevi in più tavoli`, "TOO_MANY");
  if (t.gid !== gid) { t.scores = {}; t.rounds = 0; }
  const g: G = {
    id: gid, mid: Array.from({ length: 4 }, () => ctx.rnd(36 ** 4).toString(36)).join(""), one: t.one, phase: "", pn: 0, opensAt: ctx.now, deadline: null,
    players: seats.map((s) => s.id), names: Object.fromEntries(seats.map((s) => [s.id, s.name])),
    opts: cleanOpts(gid, rawOpts, seats.length, t.one), acks: [], d: {},
  };
  game.start(g, ctx);
  Object.assign(t, { gid, pick: gid, opts: g.opts, g, paused: null, note: undefined });
}

function settle(t: Table) {
  const r = t.g?.result;
  if (!r || t.g!.d.settled) return;
  t.g!.d.settled = true;
  if (r.void) return;
  t.rounds++;
  for (const [p, n] of Object.entries(r.points ?? {})) t.scores[p] = (t.scores[p] ?? 0) + n;
}

const phaseId = (g: G) => `${g.mid}.${g.pn}`;

export function act(t: Table, seat: string, phase: string, a: Act, ctx: Ctx) {
  const g = t.g;
  if (!g) no("Nessuna partita in corso", "NO_GAME");
  if (t.paused !== null) no("La partita è in pausa", "PAUSED");
  if (phase !== phaseId(g!)) no("La fase è già cambiata", "STALE_PHASE");
  if (g!.deadline !== null && ctx.now >= g!.deadline) no("Tempo scaduto", "EXPIRED");
  if (g!.phase === "END") no("La partita è finita");
  GAMES[g!.id].act(g!, { id: seat, ref: t.one || seat === t.host }, { k: String(a?.k), v: a?.v === undefined ? undefined : String(a.v).slice(0, a.k === "draw" ? MAX_DRAW : 300) }, ctx);
  settle(t);
}

/** Applica le scadenze arrivate. Restituisce true se lo stato è cambiato. */
export function tick(t: Table, ctx: Ctx): boolean {
  const g = t.g;
  if (!g || t.paused !== null || g.phase === "END" || g.deadline === null || ctx.now < g.deadline) return false;
  GAMES[g.id].expire(g, ctx);
  settle(t);
  return true;
}

export function pause(t: Table, ctx: Ctx) {
  const g = t.g;
  if (!g || g.phase === "END" || t.paused !== null) return;
  t.paused = g.deadline === null ? -1 : Math.max(0, g.deadline - ctx.now);
}

export function resume(t: Table, ctx: Ctx) {
  const g = t.g;
  if (!g || t.paused === null) return;
  if (t.paused >= 0) g.deadline = ctx.now + t.paused + 3000;
  g.opensAt = ctx.now - 3000; // I richiami già partiti non si ripetono.
  t.paused = null;
}

function endBlocks(t: Table, ref: boolean): Block[] {
  const r = t.g!.result!;
  const inTable = (p: string) => t.g!.names[p] ?? "";
  const rank = Object.entries(t.scores).filter(([p]) => inTable(p)).sort((a, b) => b[1] - a[1]);
  return [
    { t: "text", text: r.title, size: "xl" },
    { t: "text", text: r.reason },
    ...(r.extra ?? []),
    ...(ref ? [{ t: "buttons", items: [{ label: "Un'altra partita", act: { k: "again" }, main: true }, { label: "Cambia gioco", act: { k: "lobby" } }] } as Block]
      : [{ t: "text", text: `Conduce ${t.seats.find((s) => s.id === t.host)?.name ?? "un'altra persona"}: dal suo telefono si rigioca o si cambia gioco.` } as Block]),
    ...(t.one ? [] : [{ t: "buttons", items: [{ label: "Lascia il tavolo", act: { k: "leave" }, ask: "Lasci il tavolo?" }] } as Block]),
    ...(r.reveal?.length ? [{ t: "list", title: "Com'è andata", items: r.reveal } as Block] : []),
    ...(t.rounds > 1 && rank.length ? [{ t: "list", title: `Punti dopo ${t.rounds} partite`, items: rank.map(([p, n]) => ({ name: inTable(p), note: String(n) })) } as Block] : []),
    ...(r.log?.length ? [{ t: "list", title: "Cronaca", items: r.log.map((name) => ({ name })) } as Block] : []),
  ];
}

/** Vista destinata a un solo posto: contiene soltanto ciò che quel posto può sapere. */
export function viewFor(t: Table, id: string, now: number): View | null {
  const g = t.g;
  if (!g) return null;
  const ref = t.one || id === t.host;
  const base = { game: g.id, matchId: g.mid, phaseId: phaseId(g), opensAt: g.opensAt, deadline: g.deadline, tone: "day" as const };
  if (t.paused !== null) return { ...base, deadline: null, title: "In pausa", blocks: [{ t: "text", text: "La partita è in pausa.", size: "xl" }] };
  if (g.phase === "END") {
    const cue = g.id === "G02" && g.players.includes(id) ? { id: base.phaseId, kind: "DAWN" as const, expiresAt: g.opensAt + 3000 } : undefined;
    return { ...base, title: "Fine", blocks: endBlocks(t, ref), ended: true, cue, voice: ref ? GAMES[g.id].voice?.(g) : undefined };
  }
  const v = GAMES[g.id].view(g, { id, ref }, { now });
  const out: View = { ...base, ...v };
  if (ref) out.voice = GAMES[g.id].voice?.(g);
  // Il timer della bomba è un segreto anche per l'interfaccia.
  if (g.phase === "LIVE") out.deadline = null;
  if (!t.one && !g.players.includes(id)) {
    out.cover = undefined;
    out.blocks = [...out.blocks, { t: "text", text: "Stai guardando. Entri dalla prossima partita.", size: "sm" }];
  }
  return out;
}

export function show(t: Table, id: string, now: number): Shown {
  return {
    code: t.code, you: id, host: t.host, locked: t.locked, paused: t.paused !== null, gid: t.gid, pick: t.pick ?? t.gid, opts: t.opts, rounds: t.rounds, note: t.note,
    seats: t.seats.map((s) => ({ id: s.id, name: s.name, online: s.online, playing: !!t.g?.players.includes(s.id), score: t.scores[s.id] ?? 0 })),
    view: viewFor(t, id, now),
  };
}


