import { Err, type Act, type Block, type Ctx, type G, type Opt, type OptionDef, type Result, type Who } from "./types";

export const no = (message = "Azione non disponibile adesso", code = "NOT_ALLOWED"): never => {
  throw new Err(code, message);
};

/** Casualità di sistema senza distorsione da modulo. */
export function secureInt(max: number): number {
  if (max <= 1) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export function shuffle<T>(list: readonly T[], ctx: Pick<Ctx, "rnd">): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = ctx.rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pick = <T>(list: readonly T[], ctx: Pick<Ctx, "rnd">): T => list[ctx.rnd(list.length)];

export function go(g: G, phase: string, seconds: number | null, ctx: Pick<Ctx, "now">) {
  g.phase = phase;
  g.pn++;
  g.opensAt = ctx.now;
  g.deadline = seconds === null ? null : ctx.now + seconds * 1000;
}

export function end(g: G, r: Result, ctx: Pick<Ctx, "now">) {
  g.result = r;
  g.vote = undefined;
  go(g, "END", null, ctx);
}

export const nm = (g: G, id: string) => g.names[id] ?? "?";
export const opts = (g: G, ids: string[]): Opt[] => ids.map((id) => ({ id, label: nm(g, id) }));
export const isTable = (w: Who) => w.id === "table";
export const needRef = (w: Who) => (w.ref ? undefined : no("Può farlo solo chi conduce"));

export const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLocaleLowerCase("it-IT")
    .replace(/^(il|lo|la|i|gli|le|un|uno|una|l) /, "");

// ───────────── Distribuzione delle carte

export function deal(g: G, ctx: Ctx) {
  g.acks = [];
  go(g, "DEAL", null, ctx);
}

/** Restituisce true quando hanno confermato tutti. */
export function ack(g: G, w: Who): boolean {
  if (!g.players.includes(w.id)) no();
  if (!g.acks.includes(w.id)) g.acks.push(w.id);
  return g.acks.length === g.players.length;
}

export function dealView(g: G, w: Who, secret: Block[], extra: Block[] = [], skip = false) {
  const missing = g.players.filter((p) => !g.acks.includes(p));
  const mine = g.players.includes(w.id);
  const buttons: Block = {
    t: "buttons",
    items: [
      { label: "Ho capito", act: { k: "ack" }, main: true },
      ...(skip ? [{ label: "Non conosco questa carta", act: { k: "skip" } }] : []),
    ],
  };
  const done = mine && g.acks.includes(w.id);
  return {
    title: "Le carte",
    pass: g.one ? missing[0] : undefined,
    blocks: [
      ...(mine && !done
        ? [{ t: "text", text: "Guarda la tua carta senza farla vedere a nessuno." } as Block, ...extra, buttons]
        : [
            { t: "text", text: "Si comincia quando tutti hanno letto la carta." } as Block,
            { t: "list", title: "Mancano", items: missing.map((p) => ({ name: nm(g, p) })) } as Block,
          ]),
    ],
    cover: mine ? { label: "La tua carta", blocks: secret, hold: true, first: !done } : undefined,
  };
}

// ───────────── Voto con ballottaggio

export function startVote(g: G, ctx: Ctx, electors: string[], cands: string[], prompt: string) {
  g.vote = { electors, cands, votes: {}, round: 1, prompt };
  go(g, "VOTE", g.one ? null : 30, ctx);
}

export const votePhase = (g: G) => g.phase === "VOTE" || g.phase === "DEFENCE" || g.phase === "RUNOFF";

/** Gestisce azioni e scadenze di voto. `closed` riceve l'eletto oppure null. */
export function voteAct(g: G, w: Who, a: Act, ctx: Ctx, closed: (winner: string | null) => void) {
  const v = g.vote!;
  if (g.phase === "DEFENCE") {
    if (a.k !== "next") no();
    needRef(w);
    return runoff(g, ctx);
  }
  if (a.k !== "vote") no();
  if (g.one) {
    // Il gruppo indica a voce: il telefono registra solo l'esito.
    if (a.v !== "none" && !v.cands.includes(a.v!)) no("Persona non votabile");
    return closed(a.v === "none" ? null : a.v!);
  }
  if (!v.electors.includes(w.id)) no("In questo voto non puoi votare");
  if (v.votes[w.id]) no("Hai già votato", "ALREADY");
  if (a.v !== "none" && (!v.cands.includes(a.v!) || a.v === w.id)) no("Persona non votabile");
  v.votes[w.id] = a.v!;
  if (v.electors.every((e) => v.votes[e])) voteClose(g, ctx, closed);
}

function runoff(g: G, ctx: Ctx) {
  g.vote!.votes = {};
  g.vote!.round = 2;
  go(g, "RUNOFF", 20, ctx);
}

export function voteClose(g: G, ctx: Ctx, closed: (winner: string | null) => void) {
  const v = g.vote!;
  if (g.phase === "DEFENCE") return runoff(g, ctx);
  const top = leaders(Object.values(v.votes).filter((x) => x !== "none"));
  if (top.length === 1) return closed(top[0]);
  if (top.length === 0 || v.round === 2) return closed(null);
  v.cands = top;
  go(g, "DEFENCE", 30, ctx);
}

export function leaders(votes: string[]): string[] {
  const c = tally(votes);
  const max = Math.max(0, ...Object.values(c));
  return Object.keys(c).filter((k) => c[k] === max);
}

export function tally(votes: string[]): Record<string, number> {
  const c: Record<string, number> = {};
  for (const x of votes) c[x] = (c[x] ?? 0) + 1;
  return c;
}

export function voteView(g: G, w: Who): { title: string; blocks: Block[] } {
  const v = g.vote!;
  if (g.phase === "DEFENCE")
    return {
      title: "Parità",
      blocks: [
        { t: "text", text: `${v.cands.map((c) => nm(g, c)).join(" e ")}: avete 30 secondi in tutto per difendervi.`, size: "lg" },
        { t: "text", text: "Poi si rivota solo tra loro." },
        ...ref(w, "Rivotiamo"),
      ],
    };
  const title = g.phase === "RUNOFF" ? "Ballottaggio" : "Si vota";
  if (g.one)
    return {
      title,
      blocks: [
        { t: "text", text: "Al tre, indicate tutti insieme.", size: "lg" },
        { t: "text", text: "Se c'è parità fate difendere chi è in testa e rivotate solo tra loro. Poi segnate qui l'esito." },
        { t: "choose", k: "vote", prompt: v.prompt, options: [...opts(g, v.cands), { id: "none", label: "Nessuno" }], confirm: "Conferma l'esito" },
      ],
    };
  if (!v.electors.includes(w.id)) return { title, blocks: [{ t: "text", text: "Gli altri stanno votando." }] };
  if (v.votes[w.id]) return { title, blocks: [{ t: "text", text: "Voto registrato. Aspettiamo gli altri.", tone: "ok" }] };
  return {
    title,
    blocks: [{ t: "choose", k: "vote", prompt: v.prompt, options: opts(g, v.cands.filter((c) => c !== w.id)), confirm: "Vota", pass: "none" }],
  };
}

export const ref = (w: Who, label: string, k = "next"): Block[] =>
  w.ref ? [{ t: "buttons", items: [{ label, act: { k }, main: true }] }] : [];

export const say = (text: string, size?: "xl" | "lg" | "sm", tone?: "ok" | "bad" | "warn"): Block => ({ t: "text", text, size, tone });

/** Nuova schermata senza toccare il tempo: un doppio tocco non vale due volte. */
/** Come si passa la notte nei giochi con ruoli che agiscono al buio. */
export const nightOption: OptionDef = {
  id: "cue", label: "La notte", help: "Con la voce tenete tutti gli occhi chiusi: il telefono di chi conduce chiama i ruoli. In silenzio restate con gli occhi sul vostro schermo.",
  choices: [{ v: "voice", label: "Occhi chiusi, con la voce" }, { v: "quiet", label: "In silenzio" }, { v: "private", label: "In silenzio, vibra solo chi agisce" }], def: "voice",
};
export const spoken = (g: G) => g.opts.cue === "voice";
/** Chiude il ruolo precedente e chiama il successivo. */
export const call = (lines: Record<string, [string, string]>, prev: string | undefined, now?: string) => [prev && lines[prev]?.[1], now && lines[now]?.[0]].filter(Boolean).join(" ... ");
export const asleep = (g: G, w: { id: string }, list: string[]): Block[] => spoken(g)
  ? [{ t: "text", text: "Non tocca a te. Richiudi gli occhi.", size: "lg" }]
  : [{ t: "text", text: "Non tocca a te. Tieni il telefono in mano." }, { t: "choose", k: "", prompt: "Chi sospetti?", options: opts(g, list.filter((x) => x !== w.id)), confirm: "Conferma", decoy: true }];

export const bump = (g: G) => { g.pn++; };

/** Uguali a meno di articoli, accenti, maiuscole e di un errore di battitura nelle parole lunghe. */
export function near(a: string, b: string, slack = 1): boolean {
  const x = norm(a), y = norm(b);
  if (x === y) return true;
  if (Math.min(x.length, y.length) < 5 || Math.abs(x.length - y.length) > slack) return false;
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const next = [i];
    for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(x[i - 1] !== y[j - 1]));
    row = next;
  }
  return row[y.length] <= slack;
}

// ───────────── Squadre

export const TEAM = ["Spade", "Coppe", "Denari", "Bastoni"];
export const teamCount = (n: number) => (n < 12 ? 2 : n < 16 ? 3 : 4);
export function makeTeams(g: G, ctx: Ctx): string[][] {
  const t: string[][] = Array.from({ length: teamCount(g.players.length) }, () => []);
  shuffle(g.players, ctx).forEach((p, i) => t[i % t.length].push(p));
  return t;
}
export const teamList = (g: G, teams: string[][]): Block => ({ t: "list", title: "Le squadre", items: teams.map((m, i) => ({ name: TEAM[i], note: m.map((p) => nm(g, p)).join(", ") })) });
export const scoreList = (pts: number[]): Block => ({ t: "list", title: "Punti", items: pts.map((n, i) => ({ name: TEAM[i], note: String(n) })) });
export function endTeams(g: G, teams: string[][], pts: number[], ctx: Ctx) {
  const max = Math.max(...pts), top = pts.flatMap((n, i) => (n === max ? [i] : []));
  const winners = top.flatMap((i) => teams[i]);
  end(g, {
    title: top.length > 1 ? `Vittoria condivisa: ${top.map((i) => TEAM[i]).join(" e ")}` : `Vince la squadra ${TEAM[top[0]]}`,
    reason: `Con ${max} ${Math.abs(max) === 1 ? "punto" : "punti"}.`, winners, points: Object.fromEntries(winners.map((p) => [p, 1])),
    reveal: teams.map((m, i) => ({ name: `${TEAM[i]}: ${m.map((p) => nm(g, p)).join(", ")}`, note: String(pts[i]) })),
  }, ctx);
}
