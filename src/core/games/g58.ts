import type { Block, Ctx, G, Game } from "../types";
import { Err } from "../types";
import { end, go, needRef, nm, no, norm, pick, ref, say, shuffle } from "../kit";

type Word = { sound: string; mean: string; by: string };
type Quiz = { sound: string; mean: string; options: string[] };
type D = {
  dict: Word[]; todo: Record<string, string[]>; turn: number; turns: number; order: string[]; era: number;
  offer: string[]; word: string; sound: string; tries: number; points: number; news: { text: string; tone: "ok" | "bad" } | null; log: string[];
  quiz: Quiz[]; q: number; ans: Record<string, string>; right: Record<string, number>;
};
const d = (g: G) => g.d as D;
const TRIES = 5;
export const BASE58 = ["sì", "no", "io", "tu", "tanto", "poco", "acqua", "fuoco", "animale", "persona", "mangiare", "andare", "casa", "buono", "cattivo", "sopra", "dentro", "vedere"];
const ERA = ["Prima era: le cose", "Seconda era: la vita", "Terza era: le idee"];
const RULE = [
  "Vale solo la lingua della tribù. Gesti e versi sono ammessi.",
  "Vale solo la lingua della tribù. Puoi indicare le cose, ma niente mimo.",
  "Solo la lingua della tribù. Mani ferme.",
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function invent(g: G, ctx: Ctx): string {
  for (let i = 0; i < 200; i++) {
    const s = Array.from({ length: 2 + (i > 60 ? 1 : 0) }, () => pick([..."bdfglmnprstvz"], ctx) + pick([..."aeiou"], ctx)).join("");
    if (!d(g).dict.some((w) => norm(w.sound) === s)) return s;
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

function lesson(g: G, ctx: Ctx) {
  const D = d(g);
  if (D.turn >= D.turns) return exam(g, ctx);
  D.era = Math.min(2, Math.floor((D.turn * 3) / D.turns));
  D.word = D.sound = "";
  D.tries = TRIES;
  const known = new Set(D.dict.map((w) => norm(w.mean)));
  D.offer = [];
  for (let i = 0; D.offer.length < 3 && i < 60; i++) {
    const w = ctx.draw(`G58-${D.era + 1}`).word as string;
    if (!known.has(norm(w)) && !D.offer.includes(w)) D.offer.push(w);
  }
  go(g, "CHOOSE", ctx.online(mentor(g)) ? 60 : 8, ctx);
}

function closeLesson(g: G, ctx: Ctx, ok: boolean) {
  const D = d(g), gain = ok ? D.era + 1 : 0;
  D.points += gain;
  D.dict.push({ sound: D.sound, mean: D.word, by: mentor(g) });
  D.news = { text: ok ? `Capito! «${cap(D.sound)}» vuol dire ${D.word.toLowerCase()}. Tribù: +${gain}.` : `Niente da fare: «${D.sound}» voleva dire ${D.word.toLowerCase()}. Entra lo stesso nel dizionario.`, tone: ok ? "ok" : "bad" };
  D.log.push(`${cap(D.sound)}: ${D.word.toLowerCase()} (${nm(g, mentor(g))}, ${ok ? "capita" : "non capita"})`);
  go(g, "LEARNED", 20, ctx);
}

function exam(g: G, ctx: Ctx) {
  const D = d(g);
  D.quiz = shuffle(D.dict, ctx).slice(0, 5).map((w) => ({ sound: w.sound, mean: w.mean, options: shuffle([w.mean, ...shuffle(D.dict.filter((x) => x !== w), ctx).slice(0, 3).map((x) => x.mean)], ctx) }));
  D.q = 0;
  D.ans = {};
  go(g, "EXAM", 20, ctx);
}

function closeQuiz(g: G, ctx: Ctx) {
  const D = d(g), z = D.quiz[D.q], ok = g.players.filter((p) => D.ans[p] === z.mean);
  ok.forEach((p) => D.right[p]++);
  if (ok.length * 2 >= g.players.length) D.points++;
  go(g, "ANSWER", 8, ctx);
}

export const most58 = (turns: number) => Array.from({ length: turns }, (_, t) => Math.min(2, Math.floor((t * 3) / turns)) + 1).reduce((a, b) => a + b, 5);
function finish(g: G, ctx: Ctx) {
  const D = d(g), share = D.points / most58(D.turns), best = Math.max(...g.players.map((p) => D.right[p]));
  const winners = best ? g.players.filter((p) => D.right[p] === best) : [];
  end(g, {
    title: share >= 0.8 ? "Una civiltà" : share >= 0.55 ? "Un popolo" : share >= 0.3 ? "Una tribù" : "Un branco di versi",
    reason: `${D.points} punti su ${most58(D.turns)}. ${winners.length ? `Chi parla meglio la lingua: ${winners.map((p) => nm(g, p)).join(", ")}.` : "La lingua non la parla ancora nessuno."}`,
    winners, points: Object.fromEntries(winners.map((p) => [p, 1])),
    reveal: [...g.players].sort((a, b) => D.right[b] - D.right[a]).map((p) => ({ name: nm(g, p), note: `${D.right[p]} su 5 all'esame` })),
    log: D.dict.map((w) => `${cap(w.sound)}: ${w.mean.toLowerCase()}`),
  }, ctx);
}

const book = (g: G): Block => ({ t: "list", two: true, title: "Dizionario della tribù", items: [...d(g).dict].sort((a, b) => a.sound.localeCompare(b.sound, "it")).map((w) => ({ name: cap(w.sound), note: w.mean.toLowerCase() })) });
const pending = (g: G) => g.players.filter((p) => d(g).todo[p].length);

function closeBase(g: G, ctx: Ctx) {
  const D = d(g);
  for (const p of g.players) { for (const mean of D.todo[p]) D.dict.push({ sound: invent(g, ctx), mean, by: p }); D.todo[p] = []; }
  go(g, "STUDY", 120, ctx);
}

export const g58: Game = {
  id: "G58", modes: { one: false, many: true }, min: 3, max: 8,
  how: [
    "Inventate insieme le prime parole di una lingua: un suono per ogni significato.",
    "A turno uno fa da maestro: sceglie un concetto, gli dà un suono e lo spiega parlando solo quella lingua.",
    "Gli altri provano a indovinare a voce. Avete cinque tentativi in tutto.",
    "Ogni parola nuova entra nel dizionario e serve per spiegare le successive. Alla fine c'è l'esame.",
  ],
  options: [
    { id: "len", label: "Durata", choices: [{ v: "1", label: "Breve" }, { v: "2", label: "Completa" }], def: "1", help: "Breve: circa sei lezioni. Completa: circa dodici." },
    { id: "time", label: "Tempo per spiegare", choices: [{ v: "120", label: "2 minuti" }, { v: "240", label: "4 minuti" }], def: "120" },
  ],
  start(g, ctx) {
    const n = g.players.length, per = Number(g.opts.len) * 6, base = n < 4 ? 12 : Math.min(18, n * 3);
    // Lo stesso numero di lezioni per tutti, quando possibile.
    g.d = { dict: [], todo: Object.fromEntries(g.players.map((p) => [p, []])), turn: 0, turns: Math.max(n, Math.round(per / n) * n), order: shuffle(g.players, ctx), era: 0, offer: [], word: "", sound: "", tries: TRIES, points: 0, news: null, log: [], quiz: [], q: 0, ans: {}, right: Object.fromEntries(g.players.map((p) => [p, 0])) } satisfies D;
    shuffle(BASE58.slice(0, base), ctx).forEach((m, i) => d(g).todo[g.players[i % n]].push(m));
    go(g, "BASE", 150, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), mine = w.id === mentor(g);
    switch (g.phase) {
      case "BASE": {
        if (a.k !== "sound" || !D.todo[w.id]?.length) no("Hai finito le tue parole");
        const sound = parseSound(a.v, D.dict);
        D.dict.push({ sound, mean: D.todo[w.id].shift()!, by: w.id });
        if (!pending(g).length) closeBase(g, ctx);
        return;
      }
      case "STUDY": if (a.k !== "next") no(); needRef(w); return lesson(g, ctx);
      case "CHOOSE":
        if (!mine || a.k !== "word" || !D.offer.includes(a.v!)) no("Sceglie chi fa da maestro");
        D.word = a.v!;
        return go(g, "NAME", 60, ctx);
      case "NAME":
        if (!mine || a.k !== "sound") no("Sceglie chi fa da maestro");
        D.sound = parseSound(a.v, D.dict);
        return go(g, "TALK", Number(g.opts.time), ctx);
      case "TALK":
        if (!mine) no("Lo segna chi fa da maestro");
        if (a.k === "ok") return closeLesson(g, ctx, true);
        if (a.k === "quit") return closeLesson(g, ctx, false);
        if (a.k !== "bad") no();
        // Il conto scende senza cambiare schermata: chi legge il dizionario non perde il segno.
        if (--D.tries <= 0) closeLesson(g, ctx, false);
        return;
      case "LEARNED": if (a.k !== "next") no(); needRef(w); D.turn++; return lesson(g, ctx);
      case "EXAM":
        if (a.k !== "ans" || !g.players.includes(w.id) || !D.quiz[D.q].options.includes(a.v!)) no();
        if (D.ans[w.id]) no("Hai già risposto", "ALREADY");
        D.ans[w.id] = a.v!;
        if (g.players.every((p) => D.ans[p] || !ctx.online(p))) closeQuiz(g, ctx);
        return;
      case "ANSWER": if (a.k !== "next") no(); needRef(w); return after(g, ctx);
      default: no();
    }
  },
  expire(g, ctx) {
    const D = d(g);
    switch (g.phase) {
      case "BASE": return closeBase(g, ctx);
      case "STUDY": return lesson(g, ctx);
      case "CHOOSE": D.word = pick(D.offer, ctx); return go(g, "NAME", ctx.online(mentor(g)) ? 60 : 8, ctx);
      case "NAME": D.sound = invent(g, ctx); return go(g, "TALK", ctx.online(mentor(g)) ? Number(g.opts.time) : 8, ctx);
      case "TALK": return closeLesson(g, ctx, false);
      case "LEARNED": D.turn++; return lesson(g, ctx);
      case "EXAM": return closeQuiz(g, ctx);
      case "ANSWER": return after(g, ctx);
    }
  },
  leave(g, id, ctx) {
    const D = d(g), was = mentor(g) === id && ["CHOOSE", "NAME", "TALK"].includes(g.phase), left = D.todo[id];
    const at = D.turn % D.order.length, i = D.order.indexOf(id), rest = D.order.filter((p) => p !== id);
    // L'ordine riparte da chi toccherebbe adesso, così nessuno salta il turno.
    const from = i < at ? at - 1 : at;
    D.order = rest.map((_, j) => rest[(j + from - (D.turn % rest.length) + rest.length * 2) % rest.length]);
    g.players = g.players.filter((p) => p !== id);
    delete D.todo[id]; delete D.right[id]; delete D.ans[id];
    if (g.phase === "BASE") { left.forEach((mean) => D.dict.push({ sound: invent(g, ctx), mean, by: id })); if (!pending(g).length) closeBase(g, ctx); return; }
    if (was) return lesson(g, ctx);
    if (g.phase === "EXAM" && g.players.every((p) => D.ans[p])) closeQuiz(g, ctx);
  },
  view(g, w) {
    const D = d(g), who = mentor(g), mine = w.id === who, seat = g.players.includes(w.id), left = D.turns - D.turn;
    if (g.phase === "BASE") {
      const todo = D.todo[w.id] ?? [], mineSoFar = D.dict.filter((x) => x.by === w.id);
      if (todo.length) return { title: "Le prime parole", blocks: [
        say(`Come si dice «${todo[0]}»?`, "xl"),
        { t: "input", k: "sound", label: `Inventa un suono per «${todo[0]}»`, confirm: "Aggiungi al dizionario", max: 16, help: `Breve e facile da ripetere. Te ne ${todo.length === 1 ? "manca una" : `mancano ${todo.length}`}.` },
        ...(mineSoFar.length ? [{ t: "list", title: "Le tue parole", items: mineSoFar.map((x) => ({ name: cap(x.mean), note: x.sound })) } as Block] : [])] };
      return { title: "Le prime parole", blocks: [say("Aspettiamo chi sta ancora inventando.", "lg"), { t: "list", title: "Mancano", items: pending(g).map((p) => ({ name: nm(g, p), note: String(D.todo[p].length) })) }] };
    }
    if (g.phase === "STUDY") return { title: "Impariamo la lingua", blocks: [say("Ditele tutti insieme ad alta voce, un paio di volte."), ...ref(w, "La sappiamo"), book(g)] };
    if (g.phase === "EXAM" || g.phase === "ANSWER") {
      const z = D.quiz[D.q], title = `Esame, ${D.q + 1} di ${D.quiz.length}`;
      if (g.phase === "ANSWER") { const ok = g.players.filter((p) => D.ans[p] === z.mean); return { title, blocks: [say(`«${cap(z.sound)}» vuol dire ${z.mean.toLowerCase()}`, "xl"), say(ok.length ? `Lo sapeva: ${ok.map((p) => nm(g, p)).join(", ")}.` : "Non lo sapeva nessuno.", undefined, ok.length ? "ok" : "bad"), ...ref(w, "Avanti")] }; }
      if (!seat || D.ans[w.id]) return { title, blocks: [say(`«${cap(z.sound)}»`, "xl"), say("Aspettiamo le altre risposte.")] };
      return { title, blocks: [say(`«${cap(z.sound)}»`, "xl"), { t: "choose", k: "ans", prompt: "Che cosa vuol dire?", options: z.options.map((o) => ({ id: o, label: cap(o) })), confirm: "Rispondi" }] };
    }
    const title = ERA[D.era], count = say(left > 1 ? `Lezioni rimaste: ${left}. Punti della tribù: ${D.points}.` : `Ultima lezione. Punti della tribù: ${D.points}.`, "sm");
    if (g.phase === "LEARNED") return { title, blocks: [...(D.news ? [say(D.news.text, "lg", D.news.tone)] : []), say(`Ripetetela insieme: «${D.sound}».`), ...ref(w, left > 1 ? "Prossima lezione" : "Andiamo all'esame"), count, book(g)] };
    if (g.phase === "CHOOSE") return { title, blocks: mine
      ? [say("Fai tu da maestro", "xl"), { t: "choose", k: "word", prompt: "Quale concetto insegni?", options: D.offer.map((o) => ({ id: o, label: o })), confirm: "Insegno questo" }, book(g)]
      : [say(`${nm(g, who)} prepara la lezione`, "xl"), say("Intanto ripassate il dizionario."), count, book(g)] };
    if (g.phase === "NAME") return { title, blocks: mine
      ? [say(`Come si dice «${D.word}»?`, "xl"), { t: "input", k: "sound", label: "Inventa il suono", confirm: "Comincia la lezione", max: 16, help: "Può assomigliare a parole che la tribù conosce già." }, book(g)]
      : [say(`${nm(g, who)} prepara la lezione`, "xl"), say("Intanto ripassate il dizionario."), count, book(g)] };
    return { title, blocks: mine
      ? [{ t: "card", label: `Spiega «${D.sound}»`, title: D.word, body: RULE[D.era] },
        { t: "buttons", items: [{ label: "Hanno capito", act: { k: "ok" }, main: true, ask: "Confermi?" }, { label: `Sbagliato (${D.tries})`, act: { k: "bad" } }, { label: "Rinuncio", act: { k: "quit" }, ask: "Svelare la parola?" }] },
        say("Sinonimi e parole della stessa famiglia vanno bene."), book(g)]
      : [say(`Che cosa vuol dire «${D.sound}»?`, "xl"), say(RULE[D.era]), say(D.tries === 1 ? "Ultimo tentativo." : `Tentativi rimasti: ${D.tries}. Parlate a turno, a voce.`, "lg"), book(g)] };
  },
};

function after(g: G, ctx: Ctx) {
  const D = d(g);
  if (D.q >= D.quiz.length - 1) return finish(g, ctx);
  D.q++;
  D.ans = {};
  go(g, "EXAM", 20, ctx);
}
