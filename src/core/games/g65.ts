import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { line, waiting } from "../testi";

// Dalla modalità cooperativa del gioco in scatola: tre livelli, tre vite, una carta in più a ogni livello.
const LEVELS = 3, LIVES = 3;
type Card = { n: number; clue: string | null; st: "hand" | "ok" | "bad" };
type Theme = { text: string; a: string; b: string };
type D = { level: number; lives: number; hand: Record<string, Card[]>; pile: { n: number; p: string; clue: string | null }[]; themes: Theme[]; theme: Theme | null; lost: { n: number; p: string }[]; last: { n: number; p: string } | null };
const d = (g: G) => g.d as D;
const left = (g: G) => g.players.flatMap((p) => d(g).hand[p].map((c, i) => ({ c, p, i })).filter(({ c }) => c.st === "hand"));
const tag = (D: D, i: number) => (D.level === 1 ? "la mia carta" : `la carta ${"ABC"[i]}`);

function themes(g: G, ctx: Ctx) { d(g).themes = [ctx.draw("G65"), ctx.draw("G65")].map(({ text, a, b }) => ({ text, a, b })); go(g, "THEME", null, ctx); }
function level(g: G, ctx: Ctx) {
  const D = d(g), deck = shuffle(Array.from({ length: 100 }, (_, i) => i + 1), ctx);
  D.level++;
  D.hand = Object.fromEntries(g.players.map((p) => [p, deck.splice(0, D.level).map((n) => ({ n, clue: null, st: "hand" }) as Card)]));
  Object.assign(D, { pile: [], theme: null, lost: [], last: null });
  themes(g, ctx);
}
function flow(g: G, ctx: Ctx) {
  const D = d(g);
  if (left(g).length) return go(g, "PLAY", null, ctx);
  if (D.level >= LEVELS) return finish(g, true, ctx);
  D.lives = Math.min(LIVES, D.lives + 1);
  go(g, "CLEAR", null, ctx);
}
function finish(g: G, win: boolean, ctx: Ctx) {
  const D = d(g);
  end(g, { title: win ? "Avete vinto tutti" : "Avete perso tutti", reason: win ? `Tre livelli superati, con ${D.lives} ${D.lives === 1 ? "vita" : "vite"}.` : `Vite finite al livello ${D.level}. Il tema era «${D.theme!.text}».`, winners: win ? [...g.players] : [], points: win ? Object.fromEntries(g.players.map((p) => [p, 1])) : {}, extra: [table(g, true)] }, ctx);
}
/** Le carte in tavola in ordine. A fine livello anche quelle saltate. */
function table(g: G, all = false): Block {
  const D = d(g), l = all ? g.players.flatMap((p) => D.hand[p].map((c) => ({ ...c, p }))).sort((a, b) => a.n - b.n) : [];
  return all ? { t: "list", title: "Le carte", items: l.map((c) => ({ name: c.clue ?? nm(g, c.p), sub: c.clue ? nm(g, c.p) : undefined, note: String(c.n), tone: c.st === "bad" ? "bad" : undefined })) }
    : { t: "list", title: D.pile.length ? "In tavola" : "In tavola non c'è ancora niente", items: D.pile.map((c) => ({ name: c.clue ?? nm(g, c.p), sub: c.clue ? nm(g, c.p) : undefined, note: String(c.n) })) };
}
const done = (g: G, p: string) => d(g).hand[p].every((c) => c.clue !== null);

export const g65: Game = {
  id: "G65", modes: { one: false, many: true }, min: 3, max: 10, options: [],
  how: [
    "Ognuno riceve in segreto un numero da 1 a 100. È vietato dirlo.",
    "Esce un tema, per esempio «Modi di morire, dal più noioso al più spettacolare». Ognuno dice una cosa che vale quanto il suo numero.",
    "Discutete e giocate le carte dalla più bassa alla più alta, senza turni.",
    "Se una carta salta fuori troppo tardi perdete una vita. Tre livelli, tre vite, e si vince o si perde tutti insieme.",
  ],
  start(g, ctx) {
    g.d = { level: 0, lives: LIVES, hand: {}, pile: [], themes: [], theme: null, lost: [], last: null } satisfies D;
    level(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "THEME") {
      needRef(w);
      if (a.k === "other") return themes(g, ctx);
      const t = D.themes[Number(a.v)];
      if (a.k !== "theme" || !t) no();
      D.theme = t;
      return go(g, "SAY", 60 + 45 * D.level, ctx);
    }
    if (g.phase === "STOP" || g.phase === "CLEAR") { if (a.k !== "next") no(); needRef(w); return g.phase === "STOP" ? flow(g, ctx) : level(g, ctx); }
    if (!g.players.includes(w.id)) no();
    if (g.phase === "SAY") {
      const c = D.hand[w.id].find((x) => x.clue === null);
      if (!c) no("Hai già finito", "ALREADY");
      if (a.k === "aloud") c!.clue = "";
      else {
        if (a.k !== "clue") no();
        const s = line(a.v, 60);
        if (/\d/.test(s)) no("Niente numeri: è vietato", "BAD_CLUE");
        c!.clue = s;
      }
      if (g.players.every((p) => done(g, p))) play(g, ctx);
      return;
    }
    const i = Number(a.v), c = D.hand[w.id][i];
    if (g.phase !== "PLAY" || a.k !== "play" || !c || c.st !== "hand") no();
    c.st = "ok";
    D.pile.push({ n: c.n, p: w.id, clue: c.clue });
    D.last = { n: c.n, p: w.id };
    // Le carte più basse ancora in mano non si possono più giocare: una vita ciascuna.
    const miss = left(g).filter((x) => x.c.n < c.n);
    miss.forEach((x) => (x.c.st = "bad"));
    D.lost = miss.map((x) => ({ n: x.c.n, p: x.p })).sort((x, y) => x.n - y.n);
    D.lives = Math.max(0, D.lives - miss.length);
    if (!D.lives) return finish(g, false, ctx);
    if (miss.length) return go(g, "STOP", null, ctx);
    flow(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "SAY") play(g, ctx); },
  leave(g, id, ctx) {
    g.players = g.players.filter((p) => p !== id);
    delete d(g).hand[id];
    if (g.phase === "SAY" && g.players.every((p) => done(g, p))) play(g, ctx);
    else if (g.phase === "PLAY" && !left(g).length) flow(g, ctx);
  },
  view(g, w) {
    const D = d(g), mine = D.hand[w.id], title = `Livello ${D.level} di ${LEVELS}`, lives = say(`Vite: ${"♥".repeat(D.lives)}${"♡".repeat(LIVES - D.lives)}`, "lg");
    const cover = mine?.some((c) => c.st === "hand") ? { label: D.level === 1 ? "Il tuo numero" : "I tuoi numeri", hold: true, blocks: [{ t: "card", label: "Non dirlo a nessuno", title: mine.flatMap((c, i) => (c.st === "hand" ? [D.level === 1 ? String(c.n) : `${"ABC"[i]}: ${c.n}`] : [])).join(", ") } as Block] } : undefined;
    if (g.phase === "THEME") return { title, blocks: w.ref ? [lives, say("Scegliete un tema insieme", "xl"), { t: "choose", k: "theme", wide: true, options: D.themes.map((t, i) => ({ id: String(i), label: t.text, sub: `1: ${t.a}. 100: ${t.b}.` })), confirm: "Giochiamo questo" }, { t: "buttons", items: [{ label: "Altri due temi", act: { k: "other" } }] }]
      : [lives, say("Scegliete un tema insieme", "xl"), { t: "list", items: D.themes.map((t) => ({ name: t.text, sub: `1: ${t.a}. 100: ${t.b}.` })) }, say("Lo segna chi conduce.")], cover };
    const theme: Block[] = D.theme ? [say(D.theme.text, "xl"), { t: "list", items: [{ name: "1", note: D.theme.a }, { name: "100", note: D.theme.b }] }] : [];
    if (g.phase === "SAY") {
      const i = mine?.findIndex((c) => c.clue === null) ?? -1;
      if (i < 0) return { title, cover, blocks: [...theme, say("Fatto. Tieni a mente il tuo numero.", undefined, "ok"), ...waiting(g, g.players.filter((p) => !done(g, p)))] };
      return { title, cover, blocks: [...theme, { t: "input", k: "clue", label: D.level === 1 ? "Che cosa vale quanto il tuo numero?" : `Che cosa vale quanto la carta ${"ABC"[i]}?`, confirm: "Scrivo questo", max: 60, help: "Una cosa a tema, senza numeri. Lo vedranno tutti.", auto: true }, { t: "buttons", items: [{ label: "La dico a voce", act: { k: "aloud" } }] }] };
    }
    if (g.phase === "STOP") return { title, blocks: [say(D.lost.length === 1 ? "Stop! Una carta è rimasta indietro" : `Stop! ${D.lost.length} carte sono rimaste indietro`, "xl", "bad"), say(`${nm(g, D.last!.p)} ha giocato ${D.last!.n}, ma c'era ancora:`), { t: "list", items: D.lost.map((x) => ({ name: nm(g, x.p), note: String(x.n), tone: "bad" })) }, lives, ...ref(w, "Avanti")] };
    if (g.phase === "CLEAR") return { title, blocks: [say(`Livello ${D.level} superato`, "xl", "ok"), say(`Al prossimo avete ${D.level + 1} carte a testa.`), lives, ...ref(w, "Avanti"), table(g, true)] };
    const own = (mine ?? []).flatMap((c, i) => (c.st === "hand" ? [{ label: `Gioco ${tag(D, i)}${c.clue && D.level > 1 ? `: ${c.clue}` : ""}`, act: { k: "play", v: String(i) }, main: true, ask: "Siete tutti d'accordo? Tocca ancora" }] : []));
    return { title, cover, blocks: [lives, say(D.theme!.text, "lg"), say(`1: ${D.theme!.a}. 100: ${D.theme!.b}.`, "sm"),
      { t: "list", title: "Da mettere in ordine", items: left(g).map(({ c, p, i }) => ({ name: c.clue || `${nm(g, p)}, a voce${D.level > 1 ? ` (carta ${"ABC"[i]})` : ""}`, note: c.clue ? nm(g, p) : undefined })) },
      ...(own.length ? [{ t: "buttons", items: own } as Block] : [say("Hai finito le carte. Aiuta gli altri.")]), table(g)] };
  },
};
function play(g: G, ctx: Ctx) { for (const p of g.players) for (const c of d(g).hand[p]) c.clue ||= null; go(g, "PLAY", null, ctx); }
