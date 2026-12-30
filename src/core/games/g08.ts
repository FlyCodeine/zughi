import type { Block, Ctx, Cue, G, Game, Opt } from "../types";
import { ack, asleep, call, deal, dealView, end, go, nightOption, nm, no, opts, say, shuffle, spoken, tally } from "../kit";

const ROLE = {
  lupo: { title: "Lupo", body: "Di notte vedi gli altri lupi. Se sei solo, guardi una carta al centro." },
  servo: { title: "Servo", body: "Sai chi sono i lupi e vinci con loro. Loro non sanno chi sei." },
  veggente: { title: "Veggente", body: "Guardi la carta di una persona, oppure due carte al centro." },
  ladro: { title: "Ladro", body: "Puoi scambiare la tua carta con quella di un altro e guardare la nuova." },
  piantagrane: { title: "Piantagrane", body: "Puoi scambiare le carte di altre due persone, senza guardarle." },
  insonne: { title: "Insonne", body: "Alla fine della notte ricontrolli la tua carta." },
  contadino: { title: "Contadino", body: "Nessun potere: ascolta e cerca chi mente." },
} as const;
type Role = keyof typeof ROLE;
const NIGHT: Role[] = ["lupo", "servo", "veggente", "ladro", "piantagrane", "insonne"];
const BASE: Role[] = ["lupo", "lupo", "veggente", "ladro", "piantagrane", "contadino"];
const EXTRA: Role[] = ["contadino", "insonne", "contadino", "servo", "contadino", "lupo", "contadino"];
export const deck08 = (n: number): Role[] => [...BASE, ...EXTRA.slice(0, n - 3)];
const MID = ["c1", "c2", "c3"], MIDNAME: Record<string, string> = { c1: "a sinistra", c2: "in mezzo", c3: "a destra" };

const LINES: Record<string, [string, string]> = {
  lupo: ["Lupi, aprite gli occhi e riconoscetevi. Se sei solo, guarda il telefono.", "Lupi, chiudete gli occhi."],
  servo: ["Servo, apri gli occhi e guarda sul telefono chi sono i lupi.", "Servo, chiudi gli occhi."],
  veggente: ["Veggente, apri gli occhi. Scegli sul telefono cosa guardare.", "Veggente, chiudi gli occhi."],
  ladro: ["Ladro, apri gli occhi. Scegli sul telefono con chi scambiare la carta.", "Ladro, chiudi gli occhi."],
  piantagrane: ["Piantagrane, apri gli occhi. Scegli sul telefono due persone da scambiare.", "Piantagrane, chiudi gli occhi."],
  insonne: ["Insonne, apri gli occhi e ricontrolla la tua carta.", "Insonne, chiudi gli occhi."],
};

type D = { init: Record<string, Role>; cur: Record<string, Role>; slots: Role[]; at: number; done: string[]; first: string | null; sees: Record<string, string>; votes: Record<string, string>; log: string[]; ready: string[]; over?: string[] };
const d = (g: G) => g.d as D;
const T = (r: Role) => ROLE[r].title;

/** Esito in base alle carte finali. Funzione pura, usata anche dalle prove. */
export function judge(cur: Record<string, Role>, seats: string[], votes: Record<string, string>) {
  const c = tally(Object.values(votes).filter((v) => v !== "none")), max = Math.max(0, ...Object.values(c));
  const out = max < 2 ? [] : seats.filter((p) => c[p] === max);
  const wolves = seats.filter((p) => cur[p] === "lupo"), evil = seats.filter((p) => cur[p] === "lupo" || cur[p] === "servo");
  const good = seats.filter((p) => !evil.includes(p));
  if (wolves.length) return wolves.some((p) => out.includes(p)) ? { out, side: "village", winners: good } : { out, side: "wolves", winners: evil };
  if (!out.length) return { out, side: "village", winners: good };
  const servo = seats.filter((p) => cur[p] === "servo" && !out.includes(p));
  return { out, side: servo.length ? "servo" : "none", winners: servo };
}

function finish(g: G, ctx: Ctx) {
  const D = d(g), r = judge(D.cur, g.players, D.votes);
  const outs = r.out.length ? `Fuori: ${r.out.map((p) => nm(g, p)).join(", ")}.` : "Non esce nessuno.";
  end(g, {
    title: { village: "Vince il villaggio", wolves: "Vincono i lupi", servo: "Vince il servo", none: "Non vince nessuno" }[r.side]!,
    reason: `${outs} ${g.players.some((p) => D.cur[p] === "lupo") ? "" : "Tutti i lupi erano al centro."}`.trim(),
    winners: r.winners, points: Object.fromEntries(r.winners.map((p) => [p, 1])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: D.init[p] === D.cur[p] ? T(D.cur[p]) : `${T(D.init[p])}, poi ${T(D.cur[p])}`, tone: D.cur[p] === "lupo" ? "bad" : undefined })),
    log: [...D.log, `Al centro: ${MID.map((c) => T(D.cur[c])).join(", ")}.`],
  }, ctx);
}

function slot(g: G, ctx: Ctx) {
  const D = d(g);
  D.first = null;
  D.over = [];
  if (D.at >= D.slots.length) return go(g, "DAWN", 6, ctx);
  if (D.slots[D.at] === "insonne") for (const p of g.players) if (D.init[p] === "insonne") D.sees[p] = `La tua carta adesso è: ${T(D.cur[p])}.`;
  // Se il ruolo è al centro nessuno può dire «Ho fatto»: una pausa a caso evita che la durata lo riveli.
  const held = g.players.some((p) => D.init[p] === D.slots[D.at]);
  go(g, "SLOT", held ? (spoken(g) ? 26 : 20) : (spoken(g) ? 10 : 7) + ctx.rnd(9), ctx);
}

/** «Ho fatto»: quando l'hanno detto tutti quelli chiamati, la notte prosegue senza aspettare il tempo pieno. */
function rest(g: G, p: string, ctx: Ctx) {
  const D = d(g), over = (D.over ??= []);
  if (!over.includes(p)) over.push(p);
  if (!g.players.every((x) => D.init[x] !== D.slots[D.at] || over.includes(x) || !ctx.online(x))) return;
  // Il tempo di finire la frase e di richiudere gli occhi.
  const soon = Math.max(ctx.now + 2000, g.opensAt + (spoken(g) ? 8000 : 5000));
  g.deadline = Math.min(g.deadline ?? soon, soon);
}
const DONE: Block = { t: "buttons", items: [{ label: "Ho fatto", act: { k: "over" }, main: true }] };

/** Cosa può fare un posto nella finestra corrente: dipende dal ruolo iniziale, mai da quello scambiato. */
function task(g: G, p: string): Block[] | null {
  const D = d(g), r = D.init[p];
  if (g.phase !== "SLOT" || r !== D.slots[D.at]) return null;
  const others = opts(g, g.players.filter((x) => x !== p)), wolves = g.players.filter((x) => D.init[x] === "lupo" && x !== p).map((x) => nm(g, x));
  if (D.over?.includes(p)) return [say(spoken(g) ? "Fatto. Richiudi gli occhi." : "Fatto.", "lg", "ok")];
  if (D.sees[p]) return [say(D.sees[p], "lg"), DONE];
  const choose = (prompt: string, options: Opt[], confirm: string): Block => ({ t: "choose", k: "do", prompt, options, confirm, pass: "none" });
  switch (r) {
    case "lupo": return wolves.length ? [{ t: "card", title: "Il tuo branco", list: wolves }, DONE] : [say("Sei l'unico lupo.", "lg"), choose("Vuoi guardare una carta al centro?", MID.map((id) => ({ id, label: `Quella ${MIDNAME[id]}` })), "Guarda")];
    case "servo": return [wolves.length ? { t: "card", title: "I lupi", list: wolves } : say("Nessun lupo fra voi: le loro carte sono al centro.", "lg"), DONE];
    case "veggente": return [choose("Cosa vuoi guardare?", [...others, { id: "c1c2", label: "Centro: sinistra e mezzo" }, { id: "c1c3", label: "Centro: sinistra e destra" }, { id: "c2c3", label: "Centro: mezzo e destra" }], "Guarda")];
    case "ladro": return [choose("Con chi scambi la tua carta?", others, "Scambia")];
    case "piantagrane": return [D.first ? choose(`Scambi ${nm(g, D.first)} con chi?`, others.filter((o) => o.id !== D.first), "Scambia") : choose("Chi è la prima persona?", others, "Avanti")];
    default: return null;
  }
}

export const g08: Game = {
  id: "G08", modes: { one: false, many: true }, min: 3, max: 10,
  how: [
    "Una carta a testa e tre al centro. Una sola notte, poi cinque minuti di discussione e un solo voto.",
    "Di notte chiudete tutti gli occhi. Il telefono di chi conduce chiama i ruoli ad alta voce, uno alla volta. Chi ha finito tocca «Ho fatto» e la voce va avanti.",
    "Le carte possono cambiare di mano mentre dormi: conta quella che hai alla fine, e nessuno ti avvisa.",
    "Se esce almeno un lupo vince il villaggio, altrimenti vincono i lupi e il servo. Con meno di due voti non esce nessuno.",
  ],
  options: [nightOption],
  voice(g) {
    const D = d(g);
    if (!spoken(g)) return;
    if (g.phase === "DOWN") return "Scende la notte. Chiudete tutti gli occhi, e tenete il telefono in mano.";
    if (g.phase === "SLOT") return call(LINES, D.slots[D.at - 1], D.slots[D.at]);
    if (g.phase === "DAWN") return `${call(LINES, D.slots.at(-1))} ... È giorno. Aprite tutti gli occhi.`;
  },
  start(g, ctx) {
    const deck = deck08(g.players.length), init = Object.fromEntries(shuffle(deck, ctx).map((r, i) => [[...g.players, ...MID][i], r]));
    g.d = { init, cur: { ...init }, slots: NIGHT.filter((r) => deck.includes(r)), at: 0, done: [], first: null, sees: {}, votes: {}, log: [], ready: [] } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), p = w.id;
    if (!g.players.includes(p)) no();
    if (g.phase === "DEAL") {
      if (a.k !== "ack") no();
      if (ack(g, w)) go(g, "DOWN", spoken(g) ? 8 : 5, ctx);
      return;
    }
    if (g.phase === "DAY") {
      if (a.k !== "ready") no();
      if (!D.ready.includes(p)) D.ready.push(p);
      if (D.ready.length === g.players.length) go(g, "VOTE", 30, ctx);
      return;
    }
    if (g.phase === "VOTE") {
      if (a.k !== "vote" || D.votes[p]) no("Hai già votato", "ALREADY");
      if (a.v !== "none" && (!g.players.includes(a.v!) || a.v === p)) no("Persona non votabile");
      D.votes[p] = a.v!;
      if (g.players.every((x) => D.votes[x])) finish(g, ctx);
      return;
    }
    if (a.k === "over") { if (!task(g, p)?.includes(DONE)) no("Non tocca a te"); return rest(g, p, ctx); }
    const offer = a.k === "do" ? task(g, p)?.find((b) => b.t === "choose") : undefined, v = a.v!;
    if (!offer || offer.t !== "choose") return no("Non tocca a te");
    if (v !== "none" && !offer.options.some((o) => o.id === v)) no("Scelta non valida");
    const r = D.init[p], me = nm(g, p);
    if (r === "piantagrane" && v !== "none" && !D.first) { D.first = v; return; }
    D.done.push(p);
    if (v === "none") return rest(g, p, ctx);
    if (r === "lupo") { D.sees[p] = `La carta ${MIDNAME[v]} è: ${T(D.cur[v])}.`; D.log.push(`${me} (lupo) guarda la carta ${MIDNAME[v]}.`); }
    if (r === "veggente") {
      const two = /^(c\d)(c\d)$/.exec(v);
      D.sees[p] = two ? `Al centro: ${T(D.cur[two[1]])} ${MIDNAME[two[1]]}, ${T(D.cur[two[2]])} ${MIDNAME[two[2]]}.` : `${nm(g, v)} ha la carta: ${T(D.cur[v])}.`;
      D.log.push(`${me} (veggente) guarda ${two ? "due carte al centro" : nm(g, v)}.`);
    }
    const swap = (x: string, y: string) => { [D.cur[x], D.cur[y]] = [D.cur[y], D.cur[x]]; };
    if (r === "ladro") { swap(p, v); D.sees[p] = `Hai preso la carta di ${nm(g, v)}: ora sei ${T(D.cur[p])}.`; D.log.push(`${me} (ladro) scambia la sua carta con ${nm(g, v)}.`); }
    if (r === "piantagrane") { swap(D.first!, v); D.sees[p] = `Hai scambiato ${nm(g, D.first!)} e ${nm(g, v)}.`; D.log.push(`${me} (piantagrane) scambia ${nm(g, D.first!)} e ${nm(g, v)}.`); }
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "DOWN") return slot(g, ctx);
    if (g.phase === "SLOT") { D.at++; return slot(g, ctx); }
    if (g.phase === "DAWN") return go(g, "DAY", 300, ctx);
    if (g.phase === "DAY") return go(g, "VOTE", 30, ctx);
    if (g.phase === "VOTE") return finish(g, ctx);
  },
  view(g, w) {
    const D = d(g), p = w.id, seat = g.players.includes(p);
    const secret: Block[] = seat ? [{ t: "card", label: "All'inizio della notte", title: T(D.init[p]), body: ROLE[D.init[p]].body }] : [];
    const all = deck08(g.players.length);
    const list: Block = { t: "list", title: "Nel mazzo, tre sono al centro", items: (Object.keys(ROLE) as Role[]).filter((r) => all.includes(r)).map((r) => ({ name: T(r), note: String(all.filter((x) => x === r).length) })) };
    if (g.phase === "DEAL") return dealView(g, w, secret, [list]);
    const mk = (kind: Cue["kind"]): Cue => ({ id: `${g.mid}.${g.pn}`, kind, expiresAt: Math.min(g.opensAt + 3000, g.deadline ?? Infinity) });
    if (g.phase === "DOWN") return { title: "Scende la notte", tone: "night", cue: seat ? mk("NIGHT") : undefined, blocks: spoken(g) ? [say("Chiudi gli occhi.", "xl"), say("Tieni il telefono in mano. Aprili solo quando la voce chiama il tuo ruolo.")] : [say("Abbassa lo sguardo.", "xl"), say("Tieni il telefono in mano e guarda solo il tuo schermo.")] };
    if (g.phase === "SLOT") {
      const t = seat ? task(g, p) : null;
      return {
        title: `Notte, fase ${D.at + 1} di ${D.slots.length}`, tone: "night", deadline: null, blocks: [say(spoken(g) ? "Occhi chiusi, finché non ti chiamano." : "Silenzio. Controlla il tuo pannello.", "lg")],
        cue: seat && !spoken(g) && (g.opts.cue === "quiet" || (t && !D.done.includes(p))) ? mk("TURN") : undefined,
        cover: seat ? { label: "Apri il pannello", hold: false, blocks: t ?? asleep(g, w, g.players) } : undefined,
      };
    }
    const cover = seat ? { label: "La tua notte", hold: true, blocks: [...secret, ...(D.sees[p] ? [say(D.sees[p])] : [])] } : undefined;
    if (g.phase === "DAWN") return { title: "Alba", cue: seat ? mk("DAWN") : undefined, blocks: [say("È giorno. Alzate lo sguardo.", "xl"), say("Forse non hai più la carta di ieri sera.")], cover };
    if (g.phase === "VOTE") return { title: "Un solo voto", cover, blocks: !seat ? [say("Stanno votando.")] : D.votes[p] ? [say("Voto registrato. Aspettiamo gli altri.", undefined, "ok")] : [{ t: "choose", k: "vote", prompt: "Chi mandate fuori?", options: opts(g, g.players.filter((x) => x !== p)), confirm: "Vota", pass: "none" }] };
    return { title: "Discussione", cover, blocks: [say("Chi è un lupo, adesso?", "xl"), ...(!seat ? [] : D.ready.includes(p) ? [say("Sei pronto. Si vota appena lo sono tutti.", undefined, "ok")] : [{ t: "buttons", items: [{ label: "Pronto a votare", act: { k: "ready" }, main: true }] } as Block]), list] };
  },
};
