import type { Block, Ctx, G, Game } from "../types";
import { bump, end, go, needRef, nm, no, norm, ref, say, shuffle } from "../kit";
import { line } from "../testi";

type Tone = "red" | "blue" | "none" | "dead";
type D = { teams: string[][]; words: string[]; key: Tone[]; open: boolean[]; t: number; first: number; turns: number; clue: string; n: number; picks: number; news: string; tone: "ok" | "bad" | "warn" };
const d = (g: G) => g.d as D;
const TONE: Tone[] = ["red", "blue"], NAME = ["Rossi", "Blu"], MAX_TURNS = 20;
const boss = (D: D, t = D.t) => D.teams[t][0];
export const remaining = (D: Pick<D, "key" | "open">, t: number) => D.key.filter((k, i) => k === TONE[t] && !D.open[i]).length;
/** Un indizio non può essere una parola coperta, contenerla o cambiarne solo la finale (gatto, gatti). */
export const clash = (clue: string, words: string[]) => { const c = norm(clue); return words.find((w) => { const x = norm(w); return c === x || (Math.min(c.length, x.length) >= 4 && (c.includes(x) || x.includes(c) || c.slice(0, -1) === x.slice(0, -1))); }); };

function finish(g: G, t: number, reason: string, ctx: Ctx) {
  const D = d(g), win = t < 0 ? [] : D.teams[t];
  end(g, { title: t < 0 ? "Pareggio" : `Vincono i ${NAME[t]}`, reason, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), extra: [{ t: "board", cells: D.words.map((w, i) => ({ w, c: D.key[i], open: D.open[i] })) }], reveal: D.teams.flatMap((l, i) => l.map((p, j) => ({ name: nm(g, p), note: `${NAME[i]}${j ? "" : ", capitano"}` }))) }, ctx);
}
function turn(g: G, ctx: Ctx) { Object.assign(d(g), { clue: "", n: 0, picks: 0 }); d(g).turns++; go(g, "CLUE", 100, ctx); }
function pass(g: G, news: string, tone: D["tone"], ctx: Ctx) {
  const D = d(g);
  if (D.turns >= MAX_TURNS) { const [a, b] = [remaining(D, 0), remaining(D, 1)]; return finish(g, a === b ? -1 : a < b ? 0 : 1, `Dopo ${MAX_TURNS} turni mancavano ${a} parole ai Rossi e ${b} ai Blu.`, ctx); }
  Object.assign(D, { news, tone, t: 1 - D.t });
  turn(g, ctx);
}

export const g16: Game = {
  id: "G16", modes: { one: false, many: true }, min: 4, max: 16, options: [],
  start(g, ctx) {
    const p = shuffle(g.players, ctx), first = ctx.rnd(2), words: string[] = [];
    while (words.length < 25) words.push(ctx.draw("G16", (c) => !words.includes(c.text)).text);
    const key = shuffle<Tone>([...Array(9).fill(TONE[first]), ...Array(8).fill(TONE[1 - first]), ...Array(7).fill("none"), "dead"], ctx);
    g.d = { teams: [p.filter((_, i) => i % 2 === 0), p.filter((_, i) => i % 2)], words, key, open: Array(25).fill(false), t: first, first, turns: 0, clue: "", n: 0, picks: 0, news: "", tone: "ok" } satisfies D;
    go(g, "TEAMS", null, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (g.phase === "TEAMS") { if (a.k !== "next") no(); needRef(w); return turn(g, ctx); }
    if (g.phase === "CLUE") {
      if (w.id !== boss(D)) no("L'indizio lo dà il capitano");
      if (a.k === "clue" && !D.clue) {
        const s = line(a.v, 24), hit = clash(s, D.words.filter((_, i) => !D.open[i]));
        if (/\s/.test(s)) no("Una parola sola", "BAD_CLUE");
        if (hit) no(`Troppo simile a «${hit}», che è sul tabellone`, "DUPLICATE_CLUE");
        D.clue = s;
        return;
      }
      const n = Number(a.v);
      if (a.k !== "num" || !D.clue || !Number.isInteger(n) || n < 1 || n > remaining(D, D.t)) no();
      Object.assign(D, { n, news: "" });
      return go(g, "PICK", 150, ctx);
    }
    if (g.phase !== "PICK" || !D.teams[D.t].includes(w.id) || w.id === boss(D)) no("Tocca ai compagni del capitano");
    if (a.k === "halt") { if (!D.picks) no("Toccate almeno una parola"); return pass(g, `I ${NAME[D.t]} si sono fermati.`, "ok", ctx); }
    const i = Number(a.v);
    if (a.k !== "word" || !Number.isInteger(i) || D.open[i] !== false) no();
    D.open[i] = true; D.picks++;
    const k = D.key[i], word = D.words[i];
    if (k === "dead") return finish(g, 1 - D.t, `I ${NAME[D.t]} hanno toccato «${word}», la parola fatale.`, ctx);
    for (const t of [D.t, 1 - D.t]) if (!remaining(D, t)) return finish(g, t, t === D.t ? "Hanno trovato tutte le loro parole." : `L'ultima l'hanno scoperta gli avversari: «${word}».`, ctx);
    if (k !== TONE[D.t]) return pass(g, `«${word}» ${k === "none" ? "non era di nessuno" : `era dei ${NAME[1 - D.t]}`}.`, "bad", ctx);
    if (D.picks > D.n) return pass(g, `«${word}» era giusta. Tentativi finiti.`, "ok", ctx);
    Object.assign(D, { news: `«${word}» era giusta!`, tone: "ok" });
    bump(g);
  },
  expire(g, ctx) { const D = d(g); if (g.phase === "CLUE") return pass(g, `Il capitano dei ${NAME[D.t]} non ha dato l'indizio.`, "warn", ctx); if (g.phase === "PICK") pass(g, `Tempo scaduto per i ${NAME[D.t]}.`, "warn", ctx); },
  leave(g, id, ctx) {
    const D = d(g), was = g.phase === "CLUE" && boss(D) === id;
    g.players = g.players.filter((p) => p !== id);
    D.teams = D.teams.map((t) => t.filter((p) => p !== id));
    if (D.teams.some((t) => t.length < 2)) return end(g, { title: "Partita interrotta", reason: "Una squadra è rimasta senza abbastanza persone.", winners: [], void: true }, ctx);
    if (was) { D.turns--; turn(g, ctx); }
  },
  view(g, w) {
    const D = d(g), me = w.id, side = D.teams.findIndex((t) => t.includes(me)), cap = D.teams.some((t) => t[0] === me), mine = side === D.t, title = `Turno dei ${NAME[D.t]}`;
    if (g.phase === "TEAMS") return { title: "Le squadre", blocks: [say(side < 0 ? "Due squadre" : cap ? `Sei il capitano dei ${NAME[side]}` : `Sei nei ${NAME[side]}`, "xl"), say("Sedetevi vicini ai vostri. I due capitani stanno dove nessuno vede il loro schermo."), ...ref(w, "Cominciamo"), ...D.teams.map((t, i) => ({ t: "list", title: `${NAME[i]}${i === D.first ? ", cominciano" : ""}`, items: t.map((p, j) => ({ name: nm(g, p), note: j ? "" : "Capitano" })) }) as Block)] };
    const board = (k?: string): Block => ({ t: "board", k, cells: D.words.map((x, i) => ({ w: x, open: D.open[i], c: D.open[i] || cap ? D.key[i] : undefined })) });
    const score = say(`Mancano: Rossi ${remaining(D, 0)}, Blu ${remaining(D, 1)}.`, "sm"), news = D.news ? [say(D.news, undefined, D.tone)] : [];
    if (g.phase === "CLUE") {
      if (me === boss(D)) return { title, blocks: [...news, D.clue ? { t: "choose", k: "num", prompt: `«${D.clue}»: a quante parole si riferisce?`, options: Array.from({ length: remaining(D, D.t) }, (_, i) => ({ id: String(i + 1), label: String(i + 1) })), confirm: "Do l'indizio" } : { t: "input", k: "clue", label: `Una parola che unisce le vostre, i ${NAME[D.t]}`, confirm: "Avanti", max: 24, help: "Evita quella nera: fa perdere subito." }, board(), score] };
      return { title, blocks: [...news, say(`${nm(g, boss(D))} pensa all'indizio`, "lg"), board(), score] };
    }
    const can = mine && !cap;
    return { title, blocks: [say(`${D.clue}, ${D.n}`, "xl"), ...news, say(can ? `Decidete insieme, poi uno tocca la parola. Tentativi rimasti: ${D.n + 1 - D.picks}.` : mine ? "Faccia di pietra: non aiutarli." : `Giocano i ${NAME[D.t]}.`), board(can ? "word" : undefined), ...(can && D.picks ? [{ t: "buttons", items: [{ label: "Ci fermiamo qui", act: { k: "halt" } }] } as Block] : []), score] };
  },
};
