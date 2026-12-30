import type { Block, Ctx, G, Game, Who } from "../types";
import { bump, end, go, isTable, needRef, nm, no, ref, say, shuffle } from "../kit";

/** Carte: "0"–"12" numeri, "+2"…"+10" e "x2" bonus, "stop", "tris", "salva" azioni. */
type Hand = { nums: number[]; mods: string[]; save: boolean };
type State = "in" | "stay" | "stop" | "bust" | "seven";
type Task = { k: "draw"; p: string } | { k: "tris"; p: string; left: number; held: string[] } | { k: "action"; p: string; card: string };
type D = {
  goal: number; risk: boolean; deck: string[]; disc: string[]; hand: Record<string, Hand>; st: Record<string, State>; tot: Record<string, number>; got: Record<string, number>;
  first: number; turn: string; queue: Task[]; ask: { p: string; card: string; to: string[] } | null; news: { text: string; tone?: "ok" | "bad" | "warn" }[]; round: number;
};
const d = (g: G) => g.d as D;

export const deck57 = (): string[] => [
  "0", ...Array.from({ length: 12 }, (_, i) => Array<string>(i + 1).fill(String(i + 1))).flat(),
  "+2", "+4", "+6", "+8", "+10", "x2", ...["stop", "tris", "salva"].flatMap((x) => [x, x, x]),
];
export const points57 = (h: Hand) => h.nums.reduce((a, b) => a + b, 0) * (h.mods.includes("x2") ? 2 : 1)
  + h.mods.reduce((a, m) => a + (m === "x2" ? 0 : Number(m.slice(1))), 0) + (h.nums.length >= 7 ? 15 : 0);
const isNum = (c: string) => /^\d+$/.test(c);
const NAME: Record<string, string> = { stop: "Stop", tris: "Tre di fila", salva: "Salvagente" };
const pts = (n: number) => `${n} ${n === 1 ? "punto" : "punti"}`;
const inGame = (g: G) => g.players.filter((p) => d(g).st[p] === "in");
const tell = (g: G, text: string, tone?: "ok" | "bad" | "warn") => { d(g).news.push({ text, tone }); };

function take(g: G, ctx: Ctx): string {
  const D = d(g);
  if (!D.deck.length) { D.deck = shuffle(D.disc, ctx); D.disc = []; tell(g, "Mazzo finito: si rimescolano gli scarti."); }
  return D.deck.pop()!;
}

/** Mette una carta davanti a p. Restituisce l'azione da risolvere, se ce n'è una. */
function flip(g: G, p: string, ctx: Ctx): string | null {
  const D = d(g), h = D.hand[p], c = take(g, ctx), who = nm(g, p);
  if (isNum(c)) {
    const n = Number(c);
    if (!h.nums.includes(n)) {
      h.nums.push(n);
      if (h.nums.length === 7) { D.st[p] = "seven"; tell(g, `${who}: esce ${n}. Sette diverse! Il giro finisce qui.`, "ok"); }
      else tell(g, `${who}: esce ${n}.`);
    } else if (h.save) { h.save = false; D.disc.push(c, "salva"); tell(g, `${who}: un altro ${n}, ma il salvagente rimedia.`, "warn"); }
    else { h.nums.push(n); D.st[p] = "bust"; tell(g, `${who}: un altro ${n}. Fuori dal giro, zero punti.`, "bad"); }
    return null;
  }
  if (c === "stop" || c === "tris") { tell(g, `${who}: esce «${NAME[c]}».`, "warn"); return c; }
  if (c !== "salva") { h.mods.push(c); tell(g, `${who}: esce ${c === "x2" ? "×2" : c}.`, "ok"); return null; }
  if (!h.save) { h.save = true; tell(g, `${who}: esce un salvagente.`, "ok"); return null; }
  tell(g, `${who}: esce un altro salvagente.`);
  return c;
}

const targets = (g: G, card: string) => inGame(g).filter((p) => card !== "salva" || !d(g).hand[p].save);
const turnTime = (g: G, p: string, ctx: Ctx) => (g.one ? null : ctx.online(p) ? 45 : 8);

function apply(g: G, card: string, by: string, to: string) {
  const D = d(g), me = by === to;
  if (card === "tris") {
    tell(g, me ? `${nm(g, by)} si prende tre carte di fila.` : `${nm(g, by)} fa pescare tre carte di fila a ${nm(g, to)}.`, "warn");
    D.disc.push(card);
    D.queue.unshift({ k: "tris", p: to, left: 3, held: [] });
  } else if (card === "stop") {
    D.disc.push(card);
    D.st[to] = "stop";
    tell(g, `${me ? `${nm(g, by)} si ferma` : `${nm(g, by)} ferma ${nm(g, to)}`} con ${pts(points57(D.hand[to]))}.`, "warn");
  } else { D.hand[to].save = true; tell(g, `Il salvagente va a ${nm(g, to)}.`, "ok"); }
}

function closeRound(g: G, ctx: Ctx) {
  const D = d(g);
  for (const p of g.players) { D.got[p] = D.st[p] === "bust" ? 0 : points57(D.hand[p]); D.tot[p] += D.got[p]; }
  for (const t of D.queue) { if (t.k === "tris") D.disc.push(...t.held); if (t.k === "action") D.disc.push(t.card); }
  D.queue = []; D.ask = null;
  const max = Math.max(...g.players.map((p) => D.tot[p])), top = g.players.filter((p) => D.tot[p] === max);
  if (max >= D.goal && top.length === 1) return end(g, {
    title: `Vince ${nm(g, top[0])}`, reason: `Con ${pts(max)} in ${D.round} ${D.round === 1 ? "giro" : "giri"}.`, winners: top, points: { [top[0]]: 1 },
    reveal: rank(g).map((p) => ({ name: nm(g, p), note: String(D.tot[p]), tone: p === top[0] ? "ok" : undefined })),
  }, ctx);
  go(g, "ROUND", g.one ? null : 25, ctx);
}
const rank = (g: G) => [...g.players].sort((a, b) => d(g).tot[b] - d(g).tot[a]);

/** Svolge tutto ciò che non chiede una scelta, poi passa a chi tocca. */
function run(g: G, ctx: Ctx) {
  const D = d(g);
  while (D.queue.length) {
    if (g.players.some((p) => D.st[p] === "seven") || !inGame(g).length) break;
    const t = D.queue.shift()!;
    if (D.st[t.p] !== "in") { if (t.k === "tris") D.disc.push(...t.held); if (t.k === "action") D.disc.push(t.card); continue; }
    if (t.k === "draw") { const a = flip(g, t.p, ctx); if (a) D.queue.unshift({ k: "action", p: t.p, card: a }); }
    else if (t.k === "tris") {
      // Le azioni uscite durante le tre carte si giocano dopo, solo se si è ancora in gioco.
      const a = flip(g, t.p, ctx);
      if (a === "salva") D.queue.unshift({ k: "action", p: t.p, card: a }, { ...t, left: t.left - 1 });
      else { if (a) t.held.push(a); D.queue.unshift(...(t.left > 1 ? [{ ...t, left: t.left - 1 }] : t.held.map((card): Task => ({ k: "action", p: t.p, card })))); }
      if (t.left === 1 && a === "salva") D.queue = D.queue.flatMap((x): Task[] => (x.k === "tris" && x.left === 0 ? x.held.map((card) => ({ k: "action", p: x.p, card })) : [x]));
    } else {
      const to = targets(g, t.card);
      if (!to.length) { D.disc.push(t.card); tell(g, "Nessuno può prenderlo: si scarta."); continue; }
      if (to.length === 1) { apply(g, t.card, t.p, to[0]); continue; }
      D.ask = { p: t.p, card: t.card, to };
      return go(g, "PICK", turnTime(g, t.p, ctx), ctx);
    }
  }
  if (g.players.some((p) => D.st[p] === "seven") || !inGame(g).length) return closeRound(g, ctx);
  nextTurn(g, ctx);
}

function nextTurn(g: G, ctx: Ctx) {
  const D = d(g), from = g.players.indexOf(D.turn);
  for (let i = 1; i <= g.players.length; i++) { const p = g.players[(from + i) % g.players.length]; if (D.st[p] === "in") { D.turn = p; break; } }
  go(g, "TURN", turnTime(g, D.turn, ctx), ctx);
}

function deal(g: G, ctx: Ctx) {
  const D = d(g), n = g.players.length;
  D.round++;
  for (const h of Object.values(D.hand)) D.disc.push(...h.nums.map(String), ...h.mods, ...(h.save ? ["salva"] : []));
  D.hand = Object.fromEntries(g.players.map((p) => [p, { nums: [], mods: [], save: false }]));
  D.st = Object.fromEntries(g.players.map((p) => [p, "in" as State]));
  D.news = [];
  const order = g.players.map((_, i) => g.players[(D.first + i) % n]);
  D.first = (D.first + 1) % n;
  D.turn = order[n - 1];
  D.queue = order.map((p) => ({ k: "draw", p }));
  run(g, ctx);
}

function hit(g: G, ctx: Ctx) { const D = d(g); D.news = []; D.queue = [{ k: "draw", p: D.turn }]; run(g, ctx); }
function stay(g: G, ctx: Ctx) { const D = d(g); D.news = []; D.st[D.turn] = "stay"; tell(g, `${nm(g, D.turn)} si ferma con ${pts(points57(D.hand[D.turn]))}.`, "ok"); run(g, ctx); }
function give(g: G, to: string, ctx: Ctx) { const D = d(g), a = D.ask!; D.ask = null; D.news = []; apply(g, a.card, a.p, to); run(g, ctx); }
const canStay = (g: G) => { const h = d(g).hand[d(g).turn]; return h.nums.length + h.mods.length > 0; };

/** Probabilità di pescare un doppione, contando solo le carte ancora nel mazzo. */
export function risk57(g: G, p: string) {
  const D = d(g), left = D.deck.length ? D.deck : D.disc;
  return D.hand[p].save || !left.length ? 0 : left.filter((c) => isNum(c) && D.hand[p].nums.includes(Number(c))).length / left.length;
}

const NOTE: Record<State, string> = { in: "in gioco", stay: "al sicuro", stop: "in stop", bust: "fuori", seven: "sette diverse!" };
const hands = (g: G, w: Who): Block => {
  const D = d(g), i = Math.max(0, g.players.indexOf(w.id)), order = [...g.players.slice(i), ...g.players.slice(0, i)];
  return { t: "hands", rows: order.map((p) => {
    const h = D.hand[p], last = h.nums.length - 1;
    return { name: p === w.id && !g.one ? "Tu" : nm(g, p), note: D.st[p] === "bust" ? "fuori" : `${points57(h)} · ${NOTE[D.st[p]]}`, now: p === D.turn && D.st[p] === "in", off: D.st[p] === "bust",
      cards: [...h.nums.map((n, j) => ({ label: String(n), tone: (D.st[p] === "bust" && j === last ? "bad" : "num") as "bad" | "num" })), ...h.mods.map((m) => ({ label: m === "x2" ? "×2" : m, tone: "mod" as const })), ...(h.save ? [{ label: "Salva", tone: "save" as const }] : [])] };
  }) };
};

export const g57: Game = {
  id: "G57", modes: { one: true, many: true }, min: 3, max: 12,
  how: [
    "A turno pescate una carta o vi fermate. Con due numeri uguali siete fuori dal giro, a zero punti.",
    "Il 12 c'è dodici volte, l'11 undici, e così via: più il numero è alto, più è facile che torni.",
    "Chi si ferma mette al sicuro la somma. Sette numeri diversi valgono 15 punti in più e chiudono il giro.",
    "Vince chi ha più punti alla fine del giro in cui qualcuno arriva al traguardo.",
  ],
  options: [
    { id: "goal", label: "Si arriva a", choices: [{ v: "200", label: "200 punti" }, { v: "100", label: "100, più breve" }], def: "200" },
    { id: "risk", label: "Rischio", help: "Prima di pescare, mostra quanto è probabile un doppione.", choices: [{ v: "no", label: "A sensazione" }, { v: "si", label: "Mostra la percentuale" }], def: "no" },
  ],
  start(g, ctx) {
    g.d = { goal: Number(g.opts.goal), risk: g.opts.risk === "si", deck: shuffle(deck57(), ctx), disc: [], hand: {}, st: {}, got: {}, tot: Object.fromEntries(g.players.map((p) => [p, 0])), first: ctx.rnd(g.players.length), turn: "", queue: [], ask: null, news: [], round: 0 } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "TURN") {
      if (w.id !== D.turn && !isTable(w)) no("Non tocca a te");
      if (a.k === "hit") return hit(g, ctx);
      if (a.k === "stay" && canStay(g)) return stay(g, ctx);
      no();
    }
    if (g.phase === "PICK") {
      if (w.id !== D.ask!.p && !isTable(w)) no("Non tocca a te");
      if (a.k !== "give" || !D.ask!.to.includes(a.v!)) no("Scegli una persona ancora in gioco");
      return give(g, a.v!, ctx);
    }
    if (g.phase !== "ROUND" || a.k !== "next") no();
    needRef(w);
    deal(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (g.phase === "ROUND") return deal(g, ctx);
    if (g.phase === "TURN") return canStay(g) ? stay(g, ctx) : hit(g, ctx);
    if (g.phase === "PICK") {
      const other = D.ask!.to.filter((p) => p !== D.ask!.p);
      give(g, other[ctx.rnd(other.length)] ?? D.ask!.to[0], ctx);
    }
  },
  leave(g, id, ctx) {
    const D = d(g), was = D.turn === id, asked = D.ask?.p === id, i = g.players.indexOf(id), h = D.hand[id];
    if (was) D.turn = g.players[(i - 1 + g.players.length) % g.players.length];
    g.players = g.players.filter((p) => p !== id);
    D.first %= g.players.length;
    D.disc.push(...h.nums.map(String), ...h.mods, ...(h.save ? ["salva"] : []));
    delete D.hand[id]; delete D.st[id]; delete D.tot[id]; delete D.got[id];
    D.queue = D.queue.filter((t) => { if (t.p !== id) return true; if (t.k === "tris") D.disc.push(...t.held); if (t.k === "action") D.disc.push(t.card); return false; });
    if (g.phase === "ROUND") return;
    if (asked) { D.disc.push(D.ask!.card); D.ask = null; return run(g, ctx); }
    if (D.ask) {
      D.ask.to = D.ask.to.filter((p) => p !== id);
      if (D.ask.to.length === 1) return give(g, D.ask.to[0], ctx);
      return bump(g);
    }
    if (was || !inGame(g).length) run(g, ctx);
  },
  view(g, w) {
    const D = d(g), news: Block[] = D.news.slice(-6).map((x) => say(x.text, undefined, x.tone));
    if (g.phase === "ROUND") return { title: `Fine del giro ${D.round}`, blocks: [
      ...news.slice(-2),
      { t: "list", title: `Classifica, si arriva a ${D.goal}`, items: rank(g).map((p) => ({ name: nm(g, p), note: `${D.tot[p]} (+${D.got[p]})`, tone: D.got[p] ? undefined : "bad" })) },
      ...ref(w, "Prossimo giro"), hands(g, w)] };
    const asking = g.phase === "PICK", who = asking ? D.ask!.p : D.turn, mine = w.id === who || isTable(w), h = D.hand[D.turn];
    const head = say(isTable(w) ? `Tocca a ${nm(g, who)}` : mine ? "Tocca a te" : `Tocca a ${nm(g, who)}`, "xl");
    const card = D.ask?.card ?? "";
    return { title: `Giro ${D.round}`, blocks: [
      ...news, head,
      ...(asking && mine ? [{ t: "choose", k: "give", prompt: card === "stop" ? "Stop: chi si ferma con i punti che ha?" : card === "tris" ? "Tre di fila: chi pesca tre carte?" : "A chi dai il salvagente?", options: D.ask!.to.map((p) => ({ id: p, label: p === who && !g.one ? "Io" : nm(g, p) })), confirm: "Conferma" } as Block] : []),
      ...(asking && !mine ? [say(`Sta scegliendo a chi dare «${NAME[card]}».`)] : []),
      ...(!asking && mine ? [
        ...(D.risk ? [say(h.save ? "Hai il salvagente: il primo doppione non conta." : `Rischio di doppione: ${Math.round(risk57(g, D.turn) * 100)}%`)] : []),
        { t: "buttons", items: [{ label: "Pesca", act: { k: "hit" }, main: true }, ...(canStay(g) ? [{ label: `Mi fermo con ${points57(h)}`, act: { k: "stay" } }] : [])] } as Block] : []),
      hands(g, w),
      { t: "list", title: `Punti, si arriva a ${D.goal}`, items: rank(g).map((p) => ({ name: nm(g, p), note: String(D.tot[p]) })) },
    ] };
  },
};
