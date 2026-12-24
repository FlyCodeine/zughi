import type { Block, Ctx, Cue, G, Game, Opt, View, Who } from "../types";
import { ack, asleep, call, deal, dealView, end, go, leaders, nightOption, nm, no, opts, pick, ref, say, shuffle, spoken, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";

const ROLE = {
  lupo: { title: "Lupo", body: "Ogni notte scegli una vittima con il branco. Di giorno fai finta di niente." },
  veggente: { title: "Veggente", body: "Ogni notte scopri se una persona è un lupo." },
  guardia: { title: "Guardia", body: "Ogni notte proteggi un'altra persona dai lupi, mai la stessa due notti di fila." },
  medium: { title: "Medium", body: "Ogni notte scopri se chi è andato al rogo era un lupo." },
  cacciatore: { title: "Cacciatore", body: "Quando vieni eliminato puoi portare con te un'altra persona." },
  strega: { title: "Strega", body: "Hai una pozione per salvare e una per avvelenare. Una sola azione per notte." },
  massone: { title: "Massone", body: "Tu e l'altro massone vi conoscete e potete fidarvi." },
  contadino: { title: "Contadino", body: "Nessun potere: osserva, discuti e vota bene." },
} as const;
type Role = keyof typeof ROLE;

type D = {
  roles: Record<string, Role>; deck: Role[]; alive: string[]; dusk: string[];
  night: number; slots: string[]; prev: string | null; guard: string | null; bites: Record<string, string>; bite: string | null;
  save: boolean; poison: string | null; hasSave: boolean; hasPoison: boolean; done: string[];
  sees: Record<string, string>; burned: string | null; dead: string[]; shooter: string | null; shot: string | null;
  after: "DAY" | "NIGHT"; calm: number; diedThisCycle: boolean; last: boolean; ready: string[]; gone: number; log: string[];
};
const d = (g: G) => g.d as D;
const has = (g: G, r: Role) => d(g).deck.includes(r);
const who = (g: G, r: Role, list = d(g).dusk) => list.filter((p) => d(g).roles[p] === r);
const isWolf = (g: G, p: string) => d(g).roles[p] === "lupo";

export function preset(n: number, wolves = "auto", powers = "preset"): Role[] {
  const w = wolves === "auto" ? (n < 8 ? 1 : n < 12 ? 2 : n < 16 ? 3 : n < 20 ? 4 : 5) : Number(wolves);
  const p: Role[] = ["veggente"];
  if (powers !== "min") {
    if (n >= 8) p.push("guardia");
    if (n >= 12) p.push("medium", "cacciatore");
    if (n >= 16) p.push("strega");
    if (n >= 20) p.push("massone", "massone");
  }
  const rest = n - w - p.length;
  if (rest < 1 || w >= n - w) no("Troppi lupi per questo numero di persone", "BAD_OPTIONS");
  return [...Array<Role>(w).fill("lupo"), ...p, ...Array<Role>(rest).fill("contadino")];
}

/** Finestre della notte: dipendono dal mazzo iniziale, non da chi è ancora vivo. */
const nightSlots = (g: G) => [
  ...(has(g, "guardia") ? ["GUARD"] : []), "WOLF",
  ...(has(g, "strega") ? ["WITCH"] : []), "SEER",
  ...(has(g, "medium") ? ["MEDIUM"] : []),
  ...(has(g, "cacciatore") ? ["HUNT"] : []),
];
const SECS: Record<string, number> = { REC: 15, MAS: 15, SEER0: 20, GUARD: 15, WOLF: 25, WITCH: 20, SEER: 15, MEDIUM: 10, HUNT: 20 };
/** Con la voce serve il tempo di ascoltare la chiamata. */
const secs = (g: G, p: string) => SECS[p] + (spoken(g) ? 6 : 0);
/** Ad alta voce lupi e massoni non possono aprire gli occhi insieme. */
const firstNight = (g: G) => ["REC", ...(spoken(g) && has(g, "massone") ? ["MAS"] : []), "SEER0"];
const LINES: Record<string, [string, string]> = {
  REC: ["Lupi, aprite gli occhi e riconoscetevi.", "Lupi, chiudete gli occhi."],
  MAS: ["Massoni, aprite gli occhi e riconoscetevi.", "Massoni, chiudete gli occhi."],
  SEER0: ["Veggente, apri gli occhi. Scegli sul telefono chi controllare.", "Veggente, chiudi gli occhi."],
  GUARD: ["Guardia, apri gli occhi. Scegli sul telefono chi proteggere.", "Guardia, chiudi gli occhi."],
  WOLF: ["Lupi, aprite gli occhi. Scegliete sul telefono chi sbranare, senza parlare.", "Lupi, chiudete gli occhi."],
  WITCH: ["Strega, apri gli occhi. Decidi sul telefono se usare una pozione.", "Strega, chiudi gli occhi."],
  SEER: ["Veggente, apri gli occhi. Scegli sul telefono chi controllare.", "Veggente, chiudi gli occhi."],
  MEDIUM: ["Medium, apri gli occhi e guarda il telefono.", "Medium, chiudi gli occhi."],
  HUNT: ["Cacciatore, apri gli occhi. Se sei stato colpito, il telefono ti fa scegliere.", "Cacciatore, chiudi gli occhi."],
};
const isNight = (p: string) => p in SECS || p === "DOWN" || p === "DUSK";

function winner(g: G): "village" | "wolves" | "none" | null {
  const a = d(g).alive, w = a.filter((p) => isWolf(g, p)).length;
  if (!a.length) return "none";
  if (!w) return "village";
  return w >= a.length - w ? "wolves" : null;
}

function finish(g: G, w: "village" | "wolves" | "none", reason: string, ctx: Ctx) {
  const D = d(g);
  const winners = w === "none" ? [] : g.players.filter((p) => isWolf(g, p) === (w === "wolves"));
  end(g, {
    title: w === "village" ? "Vince il villaggio" : w === "wolves" ? "Vincono i lupi" : "Pareggio",
    reason, winners, points: Object.fromEntries(winners.map((p) => [p, 1])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: `${ROLE[D.roles[p]].title}${D.alive.includes(p) ? "" : ", fuori"}`, tone: isWolf(g, p) ? "bad" : undefined })),
    log: D.log,
  }, ctx);
}

/** Dopo ogni eliminazione completa. Restituisce true se la partita è finita. */
function check(g: G, ctx: Ctx): boolean {
  const w = winner(g);
  if (!w) return false;
  const dead = d(g).dead.length ? `Fuori: ${d(g).dead.map((p) => nm(g, p)).join(", ")}. ` : "";
  finish(g, w, dead + (w === "village" ? "Non ci sono più lupi." : w === "wolves" ? "I lupi sono almeno quanti gli altri." : "Non è rimasto nessuno."), ctx);
  return true;
}

const kill = (g: G, p: string) => {
  const D = d(g);
  if (!D.alive.includes(p)) return;
  D.alive = D.alive.filter((x) => x !== p);
  D.dead.push(p);
  D.diedThisCycle = true;
  if (D.roles[p] === "cacciatore") D.shooter = p;
};

function startNight(g: G, ctx: Ctx) {
  const D = d(g);
  D.calm = D.diedThisCycle ? 0 : D.calm + 1;
  if (D.calm >= 3) {
    D.last = true;
    D.log.push("Tre giri senza morti: ultimo rogo.");
    return startVote(g, ctx, D.alive, D.alive, "Ultimo rogo: chi mandate?");
  }
  D.diedThisCycle = false;
  Object.assign(D, { night: D.night + 1, dusk: [...D.alive], dead: [], guard: null, bites: {}, bite: null, save: false, poison: null, done: [], sees: {}, shooter: null, shot: null, slots: nightSlots(g) });
  go(g, "DUSK", spoken(g) ? 8 : 5, ctx);
}

function resolveNight(g: G) {
  const D = d(g);
  if (D.bite && D.guard !== D.bite && !D.save) kill(g, D.bite);
  if (D.poison) kill(g, D.poison);
  D.prev = D.guard;
  const n = (p: string | null) => (p ? nm(g, p) : "nessuno");
  D.log.push(`Notte ${D.night}: ${has(g, "guardia") ? `guardia su ${n(D.guard)}, ` : ""}lupi su ${n(D.bite)}${D.save ? ", salvataggio della strega" : ""}${D.poison ? `, veleno a ${n(D.poison)}` : ""}.`);
}

function dawn(g: G, ctx: Ctx) {
  if (check(g, ctx)) return;
  go(g, "DAWN", 8, ctx);
}

function afterHunt(g: G, ctx: Ctx) {
  const D = d(g);
  if (D.shooter && D.shot) {
    D.log.push(`${nm(g, D.shooter)}, cacciatore, colpisce ${nm(g, D.shot)}.`);
    kill(g, D.shot);
  }
  if (D.after === "DAY") return dawn(g, ctx);
  if (check(g, ctx)) return;
  if (D.last && !D.burned) return finish(g, "none", "Troppi giri senza una svolta.", ctx);
  D.last = false;
  if (D.shot) return go(g, "NEWS", 8, ctx);
  startNight(g, ctx);
}

function nextSlot(g: G, ctx: Ctx) {
  const D = d(g);
  const at = g.phase === "DUSK" ? -1 : D.slots.indexOf(g.phase);
  const next = D.slots[at + 1];
  if (next === "HUNT" || !next) {
    resolveNight(g);
    D.after = "DAY";
    if (!next) return dawn(g, ctx);
  }
  go(g, next, secs(g, next), ctx);
}

/** Azione disponibile per un posto nella finestra corrente. */
function task(g: G, p: string): Block[] | null {
  const D = d(g), r = D.roles[p];
  const others = (l: string[]): Opt[] => opts(g, l.filter((x) => x !== p));
  if (g.phase === "HUNT")
    return D.shooter === p && !D.done.includes(p) && D.alive.length
      ? [say("Sei stato eliminato. Puoi colpire qualcuno.", "lg"), { t: "choose", k: "do", options: opts(g, D.alive), confirm: "Colpisci", pass: "none" }] : null;
  if (!D.dusk.includes(p)) return null;
  if (g.phase === "REC" || g.phase === "MAS") {
    if (spoken(g) && r !== (g.phase === "REC" ? "lupo" : "massone")) return null;
    const mates = r === "lupo" || r === "massone" ? who(g, r).filter((x) => x !== p) : null;
    return mates ? [{ t: "card", title: r === "lupo" ? (mates.length ? "Il tuo branco" : "Sei l'unico lupo") : "L'altro massone", list: mates.map((x) => nm(g, x)) }] : null;
  }
  if ((g.phase === "SEER0" || g.phase === "SEER") && r === "veggente")
    return D.sees[p] ? [say(D.sees[p], "lg")]
      : [{ t: "choose", k: "do", prompt: "Chi vuoi controllare?", options: others(D.dusk), confirm: "Controlla", pass: "none" }];
  if (D.done.includes(p)) return null;
  if (g.phase === "GUARD" && r === "guardia")
    return [{ t: "choose", k: "do", prompt: "Chi proteggi?", options: others(D.dusk.filter((x) => x !== D.prev)), confirm: "Proteggi", pass: "none" }];
  if (g.phase === "WOLF" && r === "lupo") {
    const mates = who(g, "lupo").filter((x) => x !== p).map((x) => nm(g, x));
    return [...(mates.length ? [say(`Con te: ${mates.join(", ")}`, "sm")] : []),
      { t: "choose", k: "do", prompt: "Chi sbranate?", options: opts(g, D.dusk.filter((x) => !isWolf(g, x))), confirm: "Scegli", pass: "none" }];
  }
  if (g.phase === "WITCH" && r === "strega") {
    const o: Opt[] = [
      ...(D.bite && D.hasSave ? [{ id: "save", label: `Salva ${D.bite === p ? "te stessa" : nm(g, D.bite)}` }] : []),
      ...(D.hasPoison ? others(D.dusk).map((x) => ({ id: x.id, label: `Avvelena ${x.label}` })) : []),
    ];
    return [say(D.bite ? `I lupi hanno scelto ${D.bite === p ? "te" : nm(g, D.bite)}.` : "I lupi non hanno scelto nessuno."),
      ...(o.length ? [{ t: "choose", k: "do", options: o, confirm: "Usa la pozione", pass: "none" } as Block] : [say("Non hai più pozioni utili.")])];
  }
  if (g.phase === "MEDIUM" && r === "medium")
    return [say(D.burned ? `${nm(g, D.burned)} ${isWolf(g, D.burned) ? "era un lupo" : "non era un lupo"}.` : "Oggi nessun rogo.", "lg")];
  return null;
}

export const g02: Game = {
  id: "G02", modes: { one: false, many: true }, min: 6, max: 24,
  how: [
    "Di notte chiudete tutti gli occhi. Il telefono di chi conduce fa da narratore e chiama i ruoli ad alta voce.",
    "Quando senti il tuo ruolo apri gli occhi, scegli sul tuo telefono e richiudili.",
    "All'alba si scopre chi è stato sbranato. Si discute, poi si vota chi mandare al rogo.",
    "Il villaggio vince eliminando tutti i lupi. I lupi vincono quando sono almeno quanti gli altri.",
    "Chi è fuori resta muto fino alla fine. I ruoli si scoprono solo al termine.",
  ],
  options: [
    { id: "wolves", label: "Lupi", choices: [{ v: "auto", label: "Consigliati" }, ...["1", "2", "3", "4", "5", "6"].map((v) => ({ v, label: v }))], def: "auto" },
    { id: "powers", label: "Poteri del villaggio", choices: [{ v: "preset", label: "Consigliati" }, { v: "min", label: "Solo il veggente" }], def: "preset" },
    nightOption,
    { id: "spy", label: "Chi è fuori vede i ruoli", choices: [{ v: "no", label: "No" }, { v: "si", label: "Sì" }], def: "no" },
  ],
  voice(g) {
    const D = d(g);
    if (!spoken(g)) return;
    const out = D.dead?.length ? `Stanotte avete perso ${D.dead.map((p) => nm(g, p)).join(" e ")}.` : D.night ? "Stanotte non è morto nessuno." : "La prima notte è passata tranquilla.";
    const slots = D.night === 0 ? firstNight(g) : D.slots, i = slots.indexOf(g.phase);
    if (g.phase === "END") return `Aprite tutti gli occhi. La partita è finita. ${g.result!.title}.`;
    if (g.phase === "DOWN" || g.phase === "DUSK") return "Scende la notte. Chiudete tutti gli occhi, e tenete il telefono in mano.";
    if (g.phase === "HUNT" && D.after === "NIGHT") return "Prima della notte, guardate tutti il vostro telefono.";
    if (g.phase === "DAWN") return `${call(LINES, slots.at(-1))} ... È giorno. Aprite tutti gli occhi. ${out}`;
    if (i >= 0) return call(LINES, slots[i - 1], g.phase);
  },
  start(g, ctx) {
    const deck = preset(g.players.length, g.opts.wolves, g.opts.powers);
    const p = shuffle(g.players, ctx);
    g.d = {
      roles: Object.fromEntries(p.map((id, i) => [id, deck[i]])), deck, alive: [...g.players], dusk: [...g.players], night: 0, slots: [],
      prev: null, guard: null, bites: {}, bite: null, save: false, poison: null, hasSave: true, hasPoison: true, done: [], sees: {},
      burned: null, dead: [], shooter: null, shot: null, after: "DAY", calm: 0, diedThisCycle: true, last: false, ready: [], gone: 0, log: [],
    } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "DEAL") {
      if (a.k !== "ack") no();
      if (ack(g, w)) go(g, "DOWN", spoken(g) ? 8 : 5, ctx);
      return;
    }
    if (g.phase === "DAY") {
      if (a.k !== "ready" || !D.alive.includes(w.id)) no();
      if (!D.ready.includes(w.id)) D.ready.push(w.id);
      if (D.ready.length === D.alive.length) g.deadline = Math.min(g.deadline!, Math.max(ctx.now, g.opensAt + 60_000));
      return;
    }
    if (a.k !== "do" || !(g.phase in SECS)) no();
    const v = a.v!, r = D.roles[w.id];
    // L'elenco delle scelte lecite è lo stesso mostrato al giocatore.
    const offer = task(g, w.id)?.find((b) => b.t === "choose");
    if (!offer || offer.t !== "choose") no("Non tocca a te");
    else if (v !== "none" && !offer.options.some((o) => o.id === v)) no("Scelta non valida");
    D.done.push(w.id);
    if (v === "none") return;
    if (g.phase === "HUNT") D.shot = v;
    else if (r === "guardia") D.guard = v;
    else if (r === "lupo") D.bites[w.id] = v;
    else if (r === "veggente") {
      D.sees[w.id] = `${nm(g, v)} ${isWolf(g, v) ? "è un lupo" : "non è un lupo"}.`;
      D.log.push(`Notte ${D.night}: il veggente controlla ${nm(g, v)}.`);
    } else if (r === "strega") {
      if (v === "save") { D.save = true; D.hasSave = false; }
      else { D.poison = v; D.hasPoison = false; }
    }
  },
  voted(g, x, ctx) {
    const D = d(g);
    Object.assign(D, { burned: x, dead: [], shooter: null, shot: null, done: [], after: "NIGHT" });
    if (x) { D.dusk = [...D.alive]; kill(g, x); D.log.push(`Giorno ${D.night + 1}: al rogo ${nm(g, x)}.`); }
    else D.log.push(`Giorno ${D.night + 1}: nessun rogo.`);
    g.vote = undefined;
    go(g, "VERDICT", 8, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteClose(g, ctx, (x) => this.voted!(g, x, ctx));
    switch (g.phase) {
      case "DOWN": return go(g, "REC", secs(g, "REC"), ctx);
      case "REC":
      case "MAS": { D.done = []; const f = firstNight(g), n = f[f.indexOf(g.phase) + 1]; return go(g, n, secs(g, n), ctx); }
      case "SEER0": D.sees = {}; D.dead = []; return go(g, "DAWN", 8, ctx);
      case "DAWN": D.ready = []; return go(g, "DAY", g.players.length >= 12 ? 300 : 180, ctx);
      case "DAY": return startVote(g, ctx, D.alive, D.alive, "Chi mandate al rogo?");
      case "VERDICT":
        if (D.burned && has(g, "cacciatore")) return go(g, "HUNT", SECS.HUNT, ctx);
        return afterHunt(g, ctx);
      case "NEWS": return startNight(g, ctx);
      case "WOLF": {
        const pack = who(g, "lupo");
        D.gone = pack.every((p) => !ctx.online(p)) ? D.gone + 1 : 0;
        if (D.gone >= 2) return end(g, { title: "Partita annullata", reason: "Tutti i lupi sono scollegati.", winners: [], void: true }, ctx);
        const top = leaders(Object.values(D.bites));
        D.bite = top.length ? pick(top, ctx) : null;
        return nextSlot(g, ctx);
      }
      case "HUNT": return afterHunt(g, ctx);
      default: return nextSlot(g, ctx);
    }
  },
  view(g, w: Who, ctx) {
    const D = d(g), role = D.roles[w.id];
    const mates = role === "lupo" || role === "massone" ? g.players.filter((p) => p !== w.id && D.roles[p] === role) : [];
    const secret: Block[] = role ? [{ t: "card", title: ROLE[role].title, body: ROLE[role].body, list: mates.length && g.phase !== "DEAL" ? [`Con te: ${mates.map((m) => nm(g, m)).join(", ")}`] : undefined }] : [];
    const night = isNight(g.phase) && !(g.phase === "HUNT" && D.after === "NIGHT");
    if (g.phase === "DEAL") {
      const count = (r: Role) => D.deck.filter((x) => x === r).length;
      return dealView(g, w, secret, [{ t: "list", title: "Nel mazzo", items: (Object.keys(ROLE) as Role[]).filter(count).map((r) => ({ name: ROLE[r].title, note: String(count(r)) })) }]);
    }
    const inNight = D.dusk.includes(w.id);
    const seat = g.players.includes(w.id);
    const dead = seat && (isNight(g.phase) ? !inNight : !D.alive.includes(w.id));
    const mk = (kind: Cue["kind"]): Cue => ({ id: `${g.mid}.${g.pn}`, kind, expiresAt: Math.min(g.opensAt + 3000, g.deadline ?? Infinity) });
    const rolesCard: Block[] = g.opts.spy === "si" ? [{ t: "list", title: "I ruoli", items: g.players.map((p) => ({ name: nm(g, p), note: ROLE[D.roles[p]].title })) }] : [];

    if (isNight(g.phase)) {
      const slots = D.night === 0 ? firstNight(g) : D.slots;
      const i = slots.indexOf(g.phase);
      const rogo = g.phase === "HUNT" && D.after === "NIGHT";
      const title = rogo ? "Dopo il rogo" : i < 0 ? "Scende la notte" : `Notte, fase ${i + 1} di ${slots.length}`;
      const tone: View["tone"] = night ? "night" : "day";
      if (!seat || dead) return { title, tone, blocks: [say(seat ? "Sei fuori. Resta in silenzio." : "Il villaggio dorme.", "lg")], cover: dead && rolesCard.length ? { label: "Vedi i ruoli", blocks: rolesCard, hold: false } : undefined };
      if (i < 0 && !rogo) return { title, tone, cue: mk("NIGHT"), blocks: [...(spoken(g) ? [say("Chiudi gli occhi.", "xl"), say("Tieni il telefono in mano. Aprili solo quando la voce chiama il tuo ruolo.")] : [say("Abbassa lo sguardo.", "xl"), say("Tieni il telefono in mano e guarda solo il tuo schermo.")])] };
      const t = task(g, w.id);
      const active = !!t && !D.sees[w.id];
      const quiet = g.opts.cue === "quiet";
      return {
        title, tone,
        blocks: [say(rogo ? "Un momento prima della notte." : spoken(g) ? "Occhi chiusi, finché non ti chiamano." : "Silenzio. Controlla il tuo pannello.", "lg")],
        cue: !spoken(g) && (active || quiet) ? mk("TURN") : undefined,
        cover: {
          label: "Apri il pannello", hold: false,
          blocks: t ?? (rogo ? [say("Non tocca a te.")] : asleep(g, w, D.dusk)),
        },
      };
    }

    const cover = seat ? (dead && rolesCard.length ? { label: "Vedi i ruoli", blocks: rolesCard, hold: false } : { label: "Rivedi la tua carta", blocks: secret, hold: true }) : undefined;
    const aliveList: Block = { t: "list", title: "Ancora in gioco", items: D.alive.map((p) => ({ name: nm(g, p) })) };
    const names = (l: string[]) => l.map((p) => nm(g, p)).join(" e ");
    if (votePhase(g)) return { ...voteView(g, w), cover };
    if (g.phase === "DAWN")
      return { title: "Alba", cue: seat && (!dead || D.dead.includes(w.id)) ? mk("DAWN") : undefined, blocks: [say("È giorno. Alzate lo sguardo.", "xl"), say(D.night === 0 ? "La prima notte è passata tranquilla." : D.dead.length ? `Stanotte avete perso ${names(D.dead)}.` : "Stanotte non è morto nessuno.", "lg", D.dead.length ? "bad" : "ok")], cover };
    if (g.phase === "VERDICT")
      return { title: "Il rogo", blocks: [say(D.burned ? `${nm(g, D.burned)} va al rogo.` : "Nessuno va al rogo.", "xl"), say("Il ruolo resta segreto.")], cover };
    if (g.phase === "NEWS") return { title: "Un colpo", blocks: [say(`Il cacciatore ha colpito ${nm(g, D.shot!)}.`, "xl")], cover };
    const iReady = D.ready.includes(w.id);
    return {
      title: `Giorno ${D.night + 1}`,
      blocks: [
        say(dead ? "Sei fuori. Ascolta senza parlare." : "Chi è un lupo?", "xl"),
        ...(!seat || dead ? [] : iReady ? [say("Sei pronto. Si vota quando lo sono tutti, dopo almeno un minuto.", undefined, "ok")] : ref({ ...w, ref: true }, "Pronto a votare", "ready")),
        aliveList,
      ],
      cover,
    };
  },
};
