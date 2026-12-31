import type { Block, Ctx, G, Game } from "../types";
import { Err } from "../types";
import { end, go, needRef, nm, no, norm, pick, ref, say, shuffle } from "../kit";

type Word = { sound: string; mean: string; by: string };
type Item = { w: string; k: number };
type D = {
  dict: Word[]; todo: Record<string, (string | null)[]>; own: Record<string, boolean>;
  plan: number[]; turn: number; turns: number; order: string[]; era: number; fed: number;
  offer: Item[]; swapped: boolean; item: Item | null; sound: string; tokens: number;
  /** Parola di supporto: un suono che si può usare subito, con il significato ancora segreto. */
  sup: { mean: string; sound: string } | null; draft: string | null; adding: boolean;
  hints: { dito?: string; penna?: boolean; alfa?: string }; wait: "dito" | "alfa" | null;
  won: number[]; used: number[]; last: boolean; news: { text: string; tone: "ok" | "bad" } | null;
};
const d = (g: G) => g.d as D;
const MAX = 5;
/** Lezioni per era: breve, classica, esperta. */
export const PLAN58: Record<string, number[]> = { "1": [2, 2, 1], "2": [4, 2, 1], "3": [4, 5, 3, 2, 1] };
export const MUST58 = ["sì", "no", "io", "sapere"];
/** Le prime otto servono a mettere in relazione le altre: si propongono a tutti. */
export const POOL58 = ["persona", "cosa", "posto", "fare", "animale", "simile", "contrario", "parte", "tu", "noi", "molto", "poco", "grande", "piccolo", "buono", "cattivo", "sopra", "dentro", "andare", "vedere", "mangiare", "parlare", "dare", "acqua", "fuoco", "terra", "cielo", "corpo", "tempo", "nuovo", "morire", "forte", "veloce", "mano", "casa", "sentire"];
const TOOLS = 8;
export const KIND58 = ["Vita quotidiana", "Idea", "Guerra", "Scienza", "Meraviglia"];
const WONDER = 4;
const ERA = ["Età della pietra", "Antichità", "Età delle scoperte", "Età delle macchine", "Futuro"];
const PICS = ["☀️", "🌙", "⭐", "🌧️", "🔥", "💧", "⛰️", "🌳", "🪨", "🐟", "🐦", "🦌", "🐍", "👁️", "👄", "✋", "👣", "❤️", "💀", "👶", "👥", "🛖", "🏹", "🍖"];
const free = (era: number) => era < 2;
const RULE = (era: number) => (free(era) ? "Vale solo la lingua della tribù. Gesti ammessi." : "Vale solo la lingua della tribù. Niente gesti.");
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function invent(g: G, ctx: Ctx): string {
  for (let i = 0; i < 200; i++) {
    const s = Array.from({ length: 2 + (i > 60 ? 1 : 0) }, () => pick([..."bdfglmnprstvz"], ctx) + pick([..."aeiou"], ctx)).join("");
    if (!sounds(g).some((w) => norm(w.sound) === s)) return s;
  }
  return `uga${d(g).dict.length}`;
}
/** Un suono corto, pronunciabile e mai usato. */
export function parseSound(raw: unknown, dict: { sound: string }[]): string {
  const s = String(raw ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLocaleLowerCase("it-IT");
  if (!/^[\p{L}' -]{1,16}$/u.test(s) || !norm(s)) no("Scrivi un suono breve, solo lettere", "BAD_SOUND");
  if (dict.some((w) => norm(w.sound) === norm(s))) throw new Err("DUPLICATE_CLUE", "Questo suono vuol dire già qualcos'altro: cambialo");
  return s;
}
const mentor = (g: G) => d(g).order[d(g).turn % d(g).order.length];
/** Tutti i suoni già presi, anche quelli della lezione in corso. */
const sounds = (g: G) => { const D = d(g); return [...D.dict, ...(D.sound ? [{ sound: D.sound }] : []), ...(D.sup?.sound ? [D.sup] : [])]; };
const taken = (g: G) => { const D = d(g); return new Set([...D.dict.map((w) => w.mean), ...Object.values(D.todo).flat().filter((x) => x !== null), ...(D.sup ? [D.sup.mean] : []), ...(D.item ? [D.item.w] : [])].map((x) => norm(x as string))); };
function parseMean(raw: unknown, g: G): string {
  const s = String(raw ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLocaleLowerCase("it-IT");
  if (!/^[\p{L}' ]{1,24}$/u.test(s) || !norm(s)) no("Scrivi una parola italiana, solo lettere", "BAD_SOUND");
  if (taken(g).has(norm(s))) throw new Err("DUPLICATE_CLUE", "Questa parola c'è già: scegline un'altra");
  return s;
}
/** Le parole di relazione sono uguali per tutti, le altre cambiano da persona a persona. */
function ideas(g: G, id: string): string[] {
  const t = taken(g), n = g.players.length, me = g.players.indexOf(id), left = POOL58.filter((w) => !t.has(norm(w)));
  const tools = left.filter((w) => POOL58.indexOf(w) < TOOLS), rest = left.filter((w) => POOL58.indexOf(w) >= TOOLS);
  return [...tools, ...rest.filter((_, i) => i % n === me), ...rest.filter((_, i) => i % n !== me)].slice(0, 13);
}

function eraOf(plan: number[], turn: number) { let sum = 0; for (let e = 0; e < plan.length; e++) { sum += plan[e]; if (turn < sum) return e; } return plan.length - 1; }

function card(g: G, ctx: Ctx): Item[] {
  const t = taken(g);
  for (const x of d(g).offer) t.add(norm(x.w));
  for (let i = 0; i < 40; i++) {
    const list = (ctx.draw(`G58-${d(g).era + 1}`).words as string[]).map((w, k) => ({ w, k })).filter((x) => !t.has(norm(x.w)));
    if (list.length) return list;
  }
  return [];
}

function lesson(g: G, ctx: Ctx) {
  const D = d(g);
  if (D.turn >= D.turns) return finish(g, ctx);
  D.era = eraOf(D.plan, D.turn);
  // I segnalini avanzati restano. Se la lezione ricomincia perché il maestro è uscito, non se ne aggiungono altri.
  if (D.fed !== D.turn) { D.fed = D.turn; D.tokens = Math.min(MAX, D.tokens + MAX - D.era); }
  D.tokens = Math.max(1, D.tokens);
  Object.assign(D, { item: null, sound: "", sup: null, draft: null, adding: false, hints: {}, wait: null, offer: [] });
  D.offer = card(g, ctx);
  go(g, "CHOOSE", ctx.online(mentor(g)) ? 90 : 8, ctx);
}

const talk = (g: G, ctx: Ctx) => {
  const D = d(g), time = Number(g.opts.time);
  if (D.sup && !D.sup.sound) D.sup = null;
  D.adding = false;
  go(g, "TALK", ctx.online(mentor(g)) ? time || null : 8, ctx);
};

function closeLesson(g: G, ctx: Ctx, ok: boolean) {
  const D = d(g), { w, k } = D.item!, by = mentor(g);
  D.dict.push({ sound: D.sound, mean: w, by });
  if (D.sup) D.dict.push({ ...D.sup, by });
  if (ok) D.won[k]++;
  D.last = ok;
  const also = D.sup ? ` La parola di supporto «${D.sup.sound}» era ${D.sup.mean.toLowerCase()}.` : "";
  D.news = { text: (ok ? `Capito! «${cap(D.sound)}» vuol dire ${w.toLowerCase()}. Un segnalino ${KIND58[k]}.` : `Niente da fare: «${D.sound}» voleva dire ${w.toLowerCase()}. Entra lo stesso nel dizionario.`) + also, tone: ok ? "ok" : "bad" };
  Object.assign(D, { item: null, sound: "", sup: null, draft: null, wait: null });
  go(g, "LEARNED", 45, ctx);
}

/** Due segnalini uguali, o una Meraviglia, valgono una parola libera. */
const payable = (D: D) => { const left = D.won.map((n, i) => n - D.used[i]); const two = left.findIndex((n, i) => i !== WONDER && n >= 2); return two >= 0 ? two : left[WONDER] ? WONDER : -1; };

/** Un punto a segnalino, tre per le Meraviglie, quattro per ogni serie dei quattro tipi. La Meraviglia sostituisce un tipo mancante. */
export function score58(won: number[]): number {
  let wild = won[WONDER], pts = won.reduce((a, b) => a + b, 0) + wild * 2;
  for (const c = won.slice(0, WONDER); ;) {
    const need = c.filter((n) => n <= 0).length;
    if (need === WONDER || need > wild) return pts;
    c.forEach((n, i) => { if (n > 0) c[i]--; });
    wild -= need; pts += 4;
  }
}

function finish(g: G, ctx: Ctx) {
  const D = d(g), log = D.dict.map((w) => `${cap(w.sound)}: ${w.mean.toLowerCase()}`), n = D.won.reduce((a, b) => a + b, 0);
  const all = (win: boolean) => ({ winners: win ? [...g.players] : [], points: win ? Object.fromEntries(g.players.map((p) => [p, 1])) : {}, log });
  const got = `Parole capite: ${n} su ${D.turns}.`;
  if (g.opts.len === "3") {
    const pts = score58(D.won), title = pts >= 30 ? "Una civiltà" : pts >= 20 ? "Un popolo" : pts >= 10 ? "Una tribù" : "Un branco di versi";
    return end(g, { title, reason: `${pts} punti. ${got}`, ...all(pts >= 20) }, ctx);
  }
  end(g, { title: D.last ? "La vostra lingua funziona" : "La lingua si è persa", reason: `${D.last ? "Avete capito l'ultima parola: vincete tutti insieme." : "L'ultima parola non è passata: perdete tutti insieme."} ${got}`, ...all(D.last) }, ctx);
}

const book = (g: G): Block => ({ t: "list", two: true, title: "Dizionario della tribù", items: [...d(g).dict].sort((a, b) => a.sound.localeCompare(b.sound, "it")).map((w) => ({ name: cap(w.sound), note: w.mean.toLowerCase() })) });
const pending = (g: G) => g.players.filter((p) => d(g).todo[p].length);
const soundOf = (g: G, mean: string) => d(g).dict.find((w) => w.mean === mean)?.sound ?? mean;

/** Riempie da solo le parole che qualcuno non ha fatto in tempo a scegliere. */
function fill(g: G, id: string, todo: (string | null)[], ctx: Ctx) {
  for (const m of todo) { const mean = m ?? POOL58.find((w) => !taken(g).has(norm(w))); if (mean) d(g).dict.push({ sound: invent(g, ctx), mean, by: id }); }
}
function closeBase(g: G, ctx: Ctx) {
  for (const p of g.players) { const todo = d(g).todo[p]; d(g).todo[p] = todo.filter((x) => x !== null); fill(g, p, todo, ctx); d(g).todo[p] = []; }
  go(g, "STUDY", 180, ctx);
}

const HINTS = [
  { k: "dito", label: "Disegno", what: "il maestro indica un disegno" },
  { k: "penna", label: "Supporto", what: "si scopre la parola di supporto" },
  { k: "alfa", label: "Parola in più", what: "il maestro aggiunge una parola al dizionario" },
] as const;
const cost = (g: G, i: number) => (g.opts.len === "3" ? i + 1 : 1);
const askable = (g: G) => { const D = d(g); return D.wait ? [] : HINTS.map((h, i) => ({ ...h, cost: cost(g, i) })).filter((h) => !D.hints[h.k] && D.tokens - h.cost >= 1 && (h.k !== "penna" || D.sup)); };

const meanInput = (label: string, help: string): Block => ({ t: "input", k: "mean", label, confirm: "Avanti", max: 24, help });
const soundInput = (mean: string, confirm: string): Block => ({ t: "input", k: "sound", label: `Inventa un suono per «${mean}»`, confirm, max: 16, help: "Da una a quattro sillabe, facile da ripetere." });

export const g58: Game = {
  id: "G58", modes: { one: false, many: true }, min: 3, max: 8,
  how: [
    "Scegliete insieme le prime parole della lingua e date a ognuna un suono. Sì, no, io e sapere ci sono sempre.",
    "A turno uno fa da maestro: pesca una carta con cinque parole, ne sceglie una in segreto, le dà un suono e la spiega solo nella vostra lingua.",
    "Per provare dite «io sapere» nella vostra lingua e poi la risposta in italiano. Ogni prova e ogni aiuto costano un segnalino.",
    "Capita o no, la parola entra nel dizionario. Vincete tutti insieme se capite l'ultima.",
  ],
  options: [
    { id: "len", label: "Partita", choices: [{ v: "1", label: "Breve" }, { v: "2", label: "Classica" }, { v: "3", label: "Esperta" }], def: "2", help: "Breve: 12 parole di base e 5 lezioni. Classica: 18 e 7. Esperta: 18 e 15, con cinque ere, aiuti più cari e punteggio finale." },
    { id: "time", label: "Tempo per spiegare", choices: [{ v: "180", label: "3 minuti" }, { v: "360", label: "6 minuti" }, { v: "0", label: "Senza limite" }], def: "360" },
  ],
  start(g, ctx) {
    const n = g.players.length, plan = [...PLAN58[g.opts.len]], base = g.opts.len === "1" ? 12 : 18;
    // In tanti si aggiunge qualche lezione facile, così ognuno insegna almeno una volta.
    plan[0] += Math.max(0, n - plan.reduce((a, b) => a + b, 0));
    g.d = { dict: [], todo: Object.fromEntries(g.players.map((p) => [p, []])), own: {}, plan, turn: 0, turns: plan.reduce((a, b) => a + b, 0), order: shuffle(g.players, ctx), era: 0, fed: -1, offer: [], swapped: false, item: null, sound: "", tokens: 0, sup: null, draft: null, adding: false, hints: {}, wait: null, won: [0, 0, 0, 0, 0], used: [0, 0, 0, 0, 0], last: false, news: null } satisfies D;
    Array.from({ length: base }, (_, i) => MUST58[i] ?? null).forEach((m, i) => d(g).todo[d(g).order[i % n]].push(m));
    go(g, "BASE", 360, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), mine = w.id === mentor(g), only = () => mine || no("Tocca a chi fa da maestro");
    switch (g.phase) {
      case "BASE": {
        const todo = D.todo[w.id];
        if (!todo?.length) no("Hai finito le tue parole");
        if (todo[0] === null) {
          if (a.k === "back") { D.own[w.id] = false; return; }
          if (a.k !== "mean") no();
          if (a.v === "+") { D.own[w.id] = true; return; }
          todo[0] = parseMean(a.v, g); D.own[w.id] = false;
          return;
        }
        if (a.k !== "sound") no();
        D.dict.push({ sound: parseSound(a.v, D.dict), mean: todo.shift()!, by: w.id });
        if (!pending(g).length) closeBase(g, ctx);
        return;
      }
      case "STUDY": if (a.k !== "next") no(); needRef(w); return lesson(g, ctx);
      case "CHOOSE": {
        only();
        if (a.k === "redraw") { if (D.swapped) no("Avete già cambiato carta"); D.swapped = true; D.offer.push(...card(g, ctx)); return; }
        const it = D.offer.find((x) => x.w === a.v);
        if (a.k !== "word" || !it) no();
        D.item = it!;
        return go(g, "NAME", 90, ctx);
      }
      case "NAME":
        only(); if (a.k !== "sound") no();
        D.sound = parseSound(a.v, D.dict);
        return go(g, "HELP", 120, ctx);
      case "HELP":
        only();
        if (a.k === "start") return talk(g, ctx);
        if (a.k === "add" && !D.adding) { D.adding = true; return; }
        if (a.k === "mean" && D.adding && !D.sup) { D.sup = { mean: parseMean(a.v, g), sound: "" }; return; }
        if (a.k !== "sound" || !D.sup) no();
        D.sup!.sound = parseSound(a.v, sounds(g));
        return talk(g, ctx);
      case "TALK": {
        if (a.k === "hint") {
          if (mine || !g.players.includes(w.id)) no("Gli aiuti li chiede chi impara");
          const h = askable(g).find((x) => x.k === a.v);
          if (!h) no("Questo aiuto non si può chiedere adesso");
          D.tokens -= h!.cost;
          if (h!.k === "penna") D.hints.penna = true; else D.wait = h!.k;
          return;
        }
        only();
        if (a.k === "pic" && D.wait === "dito" && PICS[Number(a.v)]) { D.hints.dito = PICS[Number(a.v)]; D.wait = null; return; }
        if (a.k === "mean" && D.wait === "alfa" && !D.draft) { D.draft = parseMean(a.v, g); return; }
        if (a.k === "sound" && D.wait === "alfa" && D.draft) {
          const sound = parseSound(a.v, sounds(g));
          D.dict.push({ sound, mean: D.draft, by: w.id }); D.hints.alfa = sound; D.draft = D.wait = null;
          return;
        }
        if (a.k === "quit") return closeLesson(g, ctx, false);
        if (a.k !== "ok" && a.k !== "bad") no();
        D.tokens--;
        if (a.k === "ok") return closeLesson(g, ctx, true);
        // Il conto scende senza cambiare schermata: chi legge il dizionario non perde il segno.
        if (D.tokens <= 0) closeLesson(g, ctx, false);
        return;
      }
      case "LEARNED":
        if (a.k === "free") { only(); if (payable(D) < 0 || D.turn >= D.turns - 1) no("Non bastano i segnalini"); D.draft = null; return go(g, "FREE", 120, ctx); }
        if (a.k !== "next") no(); needRef(w); D.turn++; return lesson(g, ctx);
      case "FREE": {
        only();
        if (a.k === "mean" && !D.draft) { D.draft = parseMean(a.v, g); return; }
        if (a.k !== "sound" || !D.draft) no();
        const sound = parseSound(a.v, D.dict), k = payable(D);
        D.dict.push({ sound, mean: D.draft!, by: w.id }); D.used[k] += k === WONDER ? 1 : 2;
        D.news = { text: `Parola libera: «${cap(sound)}» vuol dire ${D.draft!}.`, tone: "ok" }; D.draft = null;
        return go(g, "LEARNED", 45, ctx);
      }
      default: no();
    }
  },
  expire(g, ctx) {
    const D = d(g);
    switch (g.phase) {
      case "BASE": return closeBase(g, ctx);
      case "STUDY": return lesson(g, ctx);
      case "CHOOSE": D.item = pick(D.offer, ctx); return go(g, "NAME", ctx.online(mentor(g)) ? 90 : 8, ctx);
      case "NAME": D.sound = invent(g, ctx); return go(g, "HELP", ctx.online(mentor(g)) ? 120 : 8, ctx);
      case "HELP": return talk(g, ctx);
      case "TALK": return closeLesson(g, ctx, false);
      case "LEARNED": D.turn++; return lesson(g, ctx);
      case "FREE": D.draft = null; return go(g, "LEARNED", 45, ctx);
    }
  },
  leave(g, id, ctx) {
    const D = d(g), lead = mentor(g) === id, left = D.todo[id];
    const at = D.turn % D.order.length, i = D.order.indexOf(id), rest = D.order.filter((p) => p !== id);
    // L'ordine riparte da chi toccherebbe adesso, così nessuno salta il turno.
    const from = i < at ? at - 1 : at;
    D.order = rest.map((_, j) => rest[(j + from - (D.turn % rest.length) + rest.length * 2) % rest.length]);
    g.players = g.players.filter((p) => p !== id);
    if (g.phase === "BASE") { D.todo[id] = left.filter((x) => x !== null); fill(g, id, left, ctx); }
    delete D.todo[id]; delete D.own[id];
    if (g.phase === "BASE") { if (!pending(g).length) closeBase(g, ctx); return; }
    if (lead && ["CHOOSE", "NAME", "HELP", "TALK"].includes(g.phase)) return lesson(g, ctx);
    if (lead && g.phase === "FREE") { D.draft = null; go(g, "LEARNED", 45, ctx); }
  },
  view(g, w) {
    const D = d(g), who = mentor(g), mine = w.id === who, seat = g.players.includes(w.id), left = D.turns - D.turn;
    if (g.phase === "BASE") {
      const todo = D.todo[w.id] ?? [], title = "Le prime parole", still = todo.length === 1 ? "Ti manca una parola." : `Ti mancano ${todo.length} parole.`;
      const list = D.dict.length ? [book(g)] : [];
      if (!todo.length) return { title, blocks: [say("Aspettiamo chi sta ancora inventando.", "lg"), { t: "list", title: "Mancano", items: pending(g).map((p) => ({ name: nm(g, p), note: String(D.todo[p].length) })) }, ...list] };
      if (todo[0] !== null) return { title, blocks: [say(`Come si dice «${todo[0]}»?`, "xl"), soundInput(todo[0], "Aggiungi al dizionario"), say(still, "sm"), ...list] };
      if (D.own[w.id]) return { title, blocks: [meanInput("Quale parola serve alla tribù?", "Una parola italiana. Il suono lo inventi subito dopo."), { t: "buttons", items: [{ label: "Torna alle proposte", act: { k: "back" } }] }, ...list] };
      return { title, blocks: [say("Decidetelo insieme, in italiano. Servono parole con cui spiegare le altre.", "sm"),
        { t: "choose", k: "mean", prompt: "Quale parola serve alla tribù?", options: [...ideas(g, w.id).map((x) => ({ id: x, label: cap(x) })), { id: "+", label: "La scrivo io" }], confirm: "Scelgo questa" }, say(still, "sm"), ...list] };
    }
    if (g.phase === "STUDY") return { title: "Impariamo la lingua", blocks: [say("Ditele tutti insieme ad alta voce, un paio di volte."), say(`Poi presentatevi a turno usando solo «${soundOf(g, "io")}» e «${soundOf(g, "sapere")}».`), ...ref(w, "La sappiamo"), book(g)] };
    const title = ERA[D.era], count = say(left > 1 ? `Lezione ${D.turn + 1} di ${D.turns}.` : "Ultima lezione.", "sm");
    if (g.phase === "LEARNED") {
      const won = KIND58.map((k, i) => ({ name: k, note: String(D.won[i] - D.used[i]) })).filter((_, i) => D.won[i] - D.used[i] > 0), more = left > 1 && payable(D) >= 0;
      return { title, blocks: [...(D.news ? [say(D.news.text, "lg", D.news.tone)] : []), ...ref(w, left > 1 ? "Prossima lezione" : "Com'è finita"),
        ...(more ? [say(mine ? "Con i segnalini potete aggiungere una parola libera: decidetela insieme." : `Con i segnalini potete aggiungere una parola libera: decidetela insieme, la scrive ${nm(g, who)}.`)] : []),
        ...(more && mine ? [{ t: "buttons", items: [{ label: "Aggiungi una parola libera", act: { k: "free" } }] } as Block] : []),
        ...(won.length ? [{ t: "list", title: "Segnalini della tribù", items: won } as Block] : []), count, book(g)] };
    }
    if (g.phase === "FREE") return { title: "Parola libera", blocks: [...(mine ? [D.draft ? soundInput(D.draft, "Aggiungi al dizionario") : meanInput("Quale parola serve alla tribù?", "Decidetela insieme, in italiano.")] : [say(`${nm(g, who)} scrive la parola nuova`, "xl"), say("Decidetela insieme, in italiano.")]), book(g)] };
    if (!mine && g.phase !== "TALK") return { title, blocks: [say(`${nm(g, who)} prepara la lezione`, "xl"), say("Intanto ripassate il dizionario."), count, book(g)] };
    if (g.phase === "CHOOSE") return { title, blocks: [say("Fai tu da maestro", "xl"),
      { t: "choose", k: "word", prompt: "Quale parola insegni?", options: D.offer.map((o) => ({ id: o.w, label: o.w, sub: KIND58[o.k] })), confirm: "Insegno questa" },
      ...(D.swapped ? [] : [{ t: "buttons", items: [{ label: "Pesca un'altra carta", act: { k: "redraw" }, ask: "Si può una volta sola in tutta la partita. Peschi?" }] } as Block]), count, book(g)] };
    if (g.phase === "NAME") return { title, blocks: [say(`Come si dice «${D.item!.w}»?`, "xl"), soundInput(D.item!.w, "Avanti"), book(g)] };
    if (g.phase === "HELP") {
      if (D.sup) return { title, blocks: [soundInput(D.sup.mean, "Comincia la lezione"), book(g)] };
      const start = { label: D.adding ? "Comincio senza" : "Comincia la lezione", act: { k: "start" }, main: !D.adding };
      return { title, blocks: D.adding
        ? [meanInput("Parola di supporto", "Una parola che ti manca per spiegare. Gli altri sentono il suono, non il significato."), { t: "buttons", items: [start] }, book(g)]
        : [{ t: "card", label: `Insegni «${D.sound}»`, title: D.item!.w }, say("Ti manca una parola per spiegarla? Puoi inventarne una di supporto."), { t: "buttons", items: [start, { label: "Aggiungi una parola di supporto", act: { k: "add" } }] }, book(g)] };
    }
    const tokens = say(D.tokens === 1 ? "Ultimo segnalino." : `Segnalini rimasti: ${D.tokens}.`, "lg");
    const shown: Block[] = [
      ...(D.sup ? [say(`Parola di supporto: «${D.sup.sound}»${mine || D.hints.penna ? `, cioè ${D.sup.mean}` : ""}.`)] : []),
      ...(D.hints.dito ? [say(`Il disegno: ${D.hints.dito}`, "lg")] : []),
      ...(D.hints.alfa ? [say(`Parola aggiunta: «${D.hints.alfa}», cioè ${D.dict.find((x) => x.sound === D.hints.alfa)?.mean ?? ""}.`)] : []),
    ];
    if (mine) return { title, blocks: [{ t: "card", label: `Spiega «${D.sound}»`, title: D.item!.w, body: RULE(D.era) },
      ...(D.wait === "dito" ? [say("Chiedono un disegno: tocca quello che indichi."), { t: "grid", words: PICS, k: "pic" } as Block] : []),
      ...(D.wait === "alfa" ? [D.draft ? soundInput(D.draft, "Aggiungi al dizionario") : meanInput("Chiedono una parola in più: quale aggiungi?", "La vedono tutti, con il significato.")] : []),
      { t: "buttons", items: [{ label: "Hanno capito", act: { k: "ok" }, main: true, ask: "Confermi?" }, { label: "Prova sbagliata", act: { k: "bad" } }, { label: "Rinuncio", act: { k: "quit" }, ask: "Svelare la parola?" }] },
      tokens, ...shown, say("Conta il significato: un sinonimo vale.", "sm"), book(g)] };
    const asks = seat ? askable(g) : [];
    return { title, blocks: [say(`Che cosa vuol dire «${D.sound}»?`, "xl"), say(RULE(D.era)), tokens,
      say(`Per provare dite «${soundOf(g, "io")} ${soundOf(g, "sapere")}», poi la risposta in italiano. Ogni prova costa un segnalino.`),
      ...shown, ...(D.wait ? [say(`${nm(g, who)} prepara l'aiuto.`, undefined, "warn")] : []),
      ...(asks.length ? [say("Aiuti, con il costo in segnalini:", "sm"), { t: "buttons", items: asks.map((h) => ({ label: `${h.label} (${h.cost})`, act: { k: "hint", v: h.k }, ask: `Tutti d'accordo? ${cap(h.what)}.` })) } as Block] : []),
      book(g)] };
  },
};
