import type { Block, Ctx, G, Game } from "../types";
import { end, go, near, needRef, nm, no, norm, ref, say, shuffle } from "../kit";
import { line, waiting } from "../testi";

type Clue = { by: string; text: string; off: boolean };
type D = { order: string[]; at: number; left: number; total: number; word: string; clues: Clue[]; pts: number; said: string; res: "ok" | "no" | "pass" };
const d = (g: G) => g.d as D;
const guesser = (g: G) => d(g).order[d(g).at % d(g).order.length];
const helpers = (g: G) => g.players.filter((p) => p !== guesser(g));
/** In tre ogni persona dà due indizi, altrimenti sarebbero troppo pochi. */
const need = (g: G) => (g.players.length === 3 ? 2 : 1);
const missing = (g: G) => helpers(g).filter((p) => d(g).clues.filter((c) => c.by === p).length < need(g));
/** Gli indizi uguali si cancellano tutti, non solo i doppioni in più. */
export const cancel = (texts: string[]) => texts.map((t, i) => texts.some((x, j) => j !== i && near(x, t)));
const related = (a: string, b: string) => { const x = norm(a), y = norm(b); return near(a, b) || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))); };

function card(g: G, ctx: Ctx) { Object.assign(d(g), { word: ctx.draw("G17").text, clues: [], said: "" }); go(g, "CLUE", 60, ctx); }
function check(g: G, ctx: Ctx) {
  const D = d(g), off = cancel(D.clues.map((c) => c.text));
  D.clues = shuffle(D.clues.map((c, i) => ({ ...c, off: off[i] })), ctx);
  go(g, "CHECK", 30, ctx);
}
function result(g: G, res: D["res"], ctx: Ctx) { Object.assign(d(g), { res }); go(g, "SHOW", null, ctx); }
const GRADE: [number, string][] = [[1, "Tutte. Impossibile, avete barato."], [.8, "Vi leggete nel pensiero."], [.6, "Bella intesa."], [.4, "Si può fare di meglio."], [0, "Vi conoscete da stamattina?"]];

export const g17: Game = {
  id: "G17", modes: { one: false, many: true }, min: 3, max: 8,
  options: [{ id: "n", label: "Carte", choices: [{ v: "7", label: "7, veloce" }, { v: "13", label: "13" }], def: "7" }],
  start(g, ctx) {
    g.d = { order: shuffle(g.players, ctx), at: 0, left: Number(g.opts.n), total: Number(g.opts.n), word: "", clues: [], pts: 0, said: "", res: "no" } satisfies D;
    card(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), helps = helpers(g).includes(w.id);
    if (g.phase === "CLUE") {
      if (a.k !== "clue" || !helps) no("Gli indizi li danno gli altri");
      if (!missing(g).includes(w.id)) no("Hai già dato l'indizio", "ALREADY");
      const s = line(a.v, 24);
      if (/\s/.test(s)) no("Una parola sola", "BAD_CLUE");
      if (related(s, D.word)) no("Troppo simile alla parola da indovinare", "DUPLICATE_CLUE");
      if (D.clues.some((c) => c.by === w.id && near(c.text, s))) no("Questo indizio l'hai già dato", "DUPLICATE_CLUE");
      D.clues.push({ by: w.id, text: s, off: false });
      if (!missing(g).length) check(g, ctx);
      return;
    }
    if (g.phase === "CHECK") {
      if (!helps) no("Non guardare!");
      if (a.k === "fine") return go(g, "GUESS", 60, ctx);
      const c = D.clues[Number(a.v)];
      if (a.k !== "flip" || !c) no();
      c.off = !c.off;
      return;
    }
    if (g.phase === "GUESS") {
      if (helps || w.id !== guesser(g)) no("Zitti: indovina un'altra persona");
      if (a.k === "pass") return result(g, "pass", ctx);
      if (a.k !== "say") no();
      D.said = line(a.v, 40);
      if (near(D.said, D.word)) D.pts++;
      return result(g, near(D.said, D.word) ? "ok" : "no", ctx);
    }
    if (a.k === "accept" && helps && D.res === "no") { D.res = "ok"; D.pts++; return; }
    if (a.k !== "next") no();
    needRef(w);
    // Chi sbaglia brucia anche la carta dopo.
    D.left -= D.res === "no" ? 2 : 1;
    D.at++;
    if (D.left > 0) return card(g, ctx);
    end(g, { title: `${D.pts} su ${D.total}`, reason: GRADE.find(([m]) => D.pts / D.total >= m)![1], winners: D.pts / D.total >= .6 ? [...g.players] : [], points: {} }, ctx);
  },
  expire(g, ctx) { if (g.phase === "CLUE") return check(g, ctx); if (g.phase === "CHECK") return go(g, "GUESS", 60, ctx); if (g.phase === "GUESS") result(g, "pass", ctx); },
  leave(g, id, ctx) {
    const D = d(g), was = guesser(g) === id, at = D.order.indexOf(id), cur = D.at % D.order.length;
    g.players = g.players.filter((p) => p !== id);
    D.order = D.order.filter((p) => p !== id);
    D.at = at < cur ? cur - 1 : cur;
    if (g.phase === "SHOW") { if (was) D.at--; if (D.at < 0) D.at += D.order.length; return; }
    if (was) return card(g, ctx);
    if (g.phase === "CLUE" && !missing(g).length) check(g, ctx);
  },
  view(g, w) {
    const D = d(g), who = guesser(g), me = w.id === who, helps = helpers(g).includes(w.id), title = `Carte rimaste: ${D.left}`, score = say(`Indovinate finora: ${D.pts}.`, "sm");
    const good = D.clues.filter((c) => !c.off), list = (l: Clue[]): Block => ({ t: "list", items: l.map((c) => ({ name: c.text, note: c.off ? "cancellato" : "", tone: c.off ? "bad" : undefined })) });
    if (g.phase === "CLUE") {
      if (!helps) return { title, blocks: [say(me ? "Tocca a te indovinare" : `Indovina ${nm(g, who)}`, "xl"), say("Gli altri stanno scrivendo un indizio a testa."), ...waiting(g, missing(g)), score] };
      const n = D.clues.filter((c) => c.by === w.id).length;
      return { title, blocks: [say(D.word, "xl"), ...(n >= need(g) ? [say("Fatto. Non dirlo a nessuno.", undefined, "ok"), ...waiting(g, missing(g))] : [{ t: "input", k: "clue", label: `${n ? "Un altro indizio" : "Un indizio"} per ${nm(g, who)}`, confirm: "Invia", max: 24, help: "Una parola sola. Se un'altra persona scrive la stessa, si cancellano tutte e due.", auto: true } as Block]), score] };
    }
    if (g.phase === "CHECK") return !helps ? { title, blocks: [say(me ? "Non guardare!" : "Controllo degli indizi", "xl"), say("Gli altri controllano i doppioni.")] } : { title, blocks: [say(D.word, "xl"), say("Gli indizi uguali sono già cancellati. Ce ne sono altri troppo simili? Toccali."), ...(D.clues.length ? [{ t: "buttons", items: D.clues.map((c, i) => ({ label: `${c.text}: ${c.off ? "CANCELLATO" : "vale"}`, act: { k: "flip", v: String(i) } })) } as Block] : [say("Nessun indizio. Auguri.", undefined, "warn")]), { t: "buttons", items: [{ label: "Vanno bene così", act: { k: "fine" }, main: true }] }] };
    if (g.phase === "GUESS") return { title, blocks: [say(me ? "Che parola è?" : `${nm(g, who)} indovina`, "xl"), ...(good.length ? [{ t: "card", title: good.map((c) => c.text).join(", "), label: "Gli indizi rimasti" } as Block] : [say("Si sono cancellati tutti gli indizi.", "lg", "warn")]), ...(me ? [{ t: "input", k: "say", label: "Hai un tentativo solo", confirm: "È questa", max: 40, help: "Se sbagli bruci anche la carta dopo. Se passi, solo questa.", auto: true } as Block, { t: "buttons", items: [{ label: "Passo", act: { k: "pass" } }] } as Block] : [say("Niente smorfie.")])] };
    return { title, blocks: [say(D.word, "xl"), say(D.res === "ok" ? "Indovinata!" : D.res === "pass" ? "Passata." : `Ha detto «${D.said}». Si brucia anche la carta dopo.`, "lg", D.res === "ok" ? "ok" : "bad"), ...ref(w, "Avanti"), ...(D.res === "no" && helps ? [{ t: "buttons", items: [{ label: "Dai, valeva lo stesso", act: { k: "accept" } }] } as Block] : []), ...(D.clues.length ? [list(D.clues)] : []), score] };
  },
};
