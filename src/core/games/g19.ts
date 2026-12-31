import type { Block, Ctx, G, Game } from "../types";
import { validDraw } from "../draw";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { allDone, favourite, line, waiting } from "../testi";

type Item = { t: "text" | "draw"; v: string; by: string };
type D = { seats: string[]; steps: number; step: number; books: (Item | null)[][]; ideas: Record<string, string>; now: Record<string, string>; pages: [number, number][]; at: number; votes: Record<string, string> };
const d = (g: G) => g.d as D;
const drawing = (D: D) => D.step % 2 === 1;
/** L'album che ognuno ha in mano adesso. */
const bookOf = (D: D, p: string) => { const n = D.seats.length; return (D.seats.indexOf(p) - D.step + n * D.steps) % n; };
const lastOf = (b: (Item | null)[], t?: Item["t"]) => [...b].reverse().find((x): x is Item => !!x && (!t || x.t === t));

function ask(g: G, ctx: Ctx) {
  const D = d(g);
  D.now = {};
  go(g, drawing(D) ? "DRAW" : "WRITE", drawing(D) ? Number(g.opts.time) : D.step ? 45 : 75, ctx);
}
function turn(g: G, ctx: Ctx) {
  const D = d(g), t = drawing(D) ? "draw" : "text";
  D.books.forEach((b, i) => {
    const by = D.seats.find((p) => bookOf(D, p) === i)!, v = D.now[by];
    // Senza una prima frase l'album non avrebbe senso: la mette il sito.
    b.push(v ? { t, v, by } : D.step === 0 ? { t: "text", v: D.ideas[by], by: "" } : null);
  });
  if (++D.step < D.steps) return ask(g, ctx);
  D.pages = D.books.flatMap((b, i) => b.flatMap((x, j) => (x ? [[i, j] as [number, number]] : [])));
  D.at = 0;
  go(g, "SHOW", null, ctx);
}
const author = (g: G, x: Item) => (x.by ? nm(g, x.by) : "Il sito");
const page = (g: G, x: Item): Block[] => (x.t === "draw" ? [say(`${author(g, x)} ha disegnato:`), { t: "pic", d: x.v }] : [say(`${author(g, x)} ha scritto:`), say(`«${x.v}»`, "xl")]);
const first = (D: D, i: number) => D.books[i][0]!.v;

function finish(g: G, ctx: Ctx) {
  const D = d(g), best = favourite(D.votes, ctx);
  end(g, {
    title: best >= 0 ? "L'album della serata" : "Fine degli album", reason: best >= 0 ? `Cominciava così: «${first(D, best)}».` : "Nessuno ha votato: restano capolavori incompresi.", winners: [],
    extra: best >= 0 ? D.books[best].flatMap((x) => (x ? page(g, x) : [])) : [],
    log: D.books.map((b) => { const a = b[0]!, z = lastOf(b, "text")!; return a === z ? `«${a.v}»` : `Da «${a.v}» a «${z.v}»`; }),
  }, ctx);
}

export const g19: Game = {
  id: "G19", modes: { one: false, many: true }, min: 3, max: 12,
  how: [
    "Ognuno scrive una frase assurda. Poi gli album girano.",
    "Chi riceve una frase la disegna. Chi riceve un disegno scrive che cosa vede. Vedi solo la pagina prima della tua.",
    "Quando il giro è finito aprite gli album, una pagina alla volta, e scoprite com'è andata a finire.",
    "Alla fine votate l'album più bello.",
  ],
  options: [
    { id: "mode", label: "Disegno", choices: [{ v: "normale", label: "Normale" }, { v: "buio", label: "Al buio" }], def: "normale", help: "Al buio: mentre disegni il foglio resta bianco. Il risultato lo vedono solo gli altri." },
    { id: "time", label: "Tempo per disegnare", choices: [{ v: "60", label: "1 minuto" }, { v: "90", label: "1 e mezzo" }, { v: "150", label: "2 e mezzo" }], def: "90" },
  ],
  start(g, ctx) {
    const n = g.players.length;
    // Al massimo sette passaggi, e sempre una frase alla fine quando si può.
    const steps = n <= 4 ? n : Math.min(7, n % 2 ? n : n - 1);
    g.d = { seats: shuffle(g.players, ctx), steps, step: 0, books: g.players.map(() => []), ideas: Object.fromEntries(g.players.map((p) => [p, ctx.draw("G19").text])), now: {}, pages: [], at: 0, votes: {} } satisfies D;
    ask(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), seat = g.players.includes(w.id);
    if (g.phase === "WRITE" || g.phase === "DRAW") {
      if (!seat) no();
      if (D.now[w.id]) no("Hai già consegnato", "ALREADY");
      if (g.phase === "DRAW") { if (a.k !== "draw" || !validDraw(a.v)) no("Il disegno non è arrivato bene: riprova", "BAD_DRAW"); D.now[w.id] = a.v!; }
      else if (a.k === "idea" && !D.step) D.now[w.id] = D.ideas[w.id];
      else { if (a.k !== "text") no(); D.now[w.id] = line(a.v, 90); }
      if (allDone(g, (p) => !!D.now[p])) turn(g, ctx);
      return;
    }
    if (g.phase === "SHOW") {
      if (a.k !== "next") no(); needRef(w);
      if (++D.at < D.pages.length) return go(g, "SHOW", null, ctx);
      return go(g, "PICK", 60, ctx);
    }
    if (g.phase !== "PICK" || a.k !== "fav" || !seat || !D.books[Number(a.v)]) no();
    if (D.votes[w.id]) no("Hai già votato", "ALREADY");
    D.votes[w.id] = String(Number(a.v));
    if (allDone(g, (p) => !!D.votes[p])) finish(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "WRITE" || g.phase === "DRAW") return turn(g, ctx); if (g.phase === "PICK") return finish(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    if ((g.phase === "WRITE" || g.phase === "DRAW") && allDone(g, (p) => !!D.now[p])) turn(g, ctx);
    else if (g.phase === "PICK" && allDone(g, (p) => !!D.votes[p])) finish(g, ctx);
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id);
    if (g.phase === "WRITE" || g.phase === "DRAW") {
      const title = `Pagina ${D.step + 1} di ${D.steps}`;
      if (!seat || D.now[w.id]) return { title, blocks: [say(seat ? "Consegnato." : "Stanno lavorando.", "lg", seat ? "ok" : undefined), ...waiting(g, g.players.filter((p) => !D.now[p]))] };
      if (!D.step) return { title, blocks: [say("Scrivi una frase da far disegnare", "xl"), { t: "input", k: "text", label: "Più è assurda, meglio è", confirm: "Passa l'album", max: 90, auto: true, long: true }, say(`Non ti viene niente? Prova con: «${D.ideas[w.id]}».`), { t: "buttons", items: [{ label: "Uso questa", act: { k: "idea" } }] }] };
      const book = D.books[bookOf(D, w.id)];
      if (g.phase === "DRAW") return { title, blocks: [say(`Disegna: «${lastOf(book, "text")!.v}»`, "lg"), ...(g.opts.mode === "buio" ? [say("Sei al buio: disegna anche se non vedi niente.", "sm")] : []), { t: "draw", k: "draw", confirm: "Consegna", blind: g.opts.mode === "buio" }] };
      const prev = book[D.step - 1];
      return { title, blocks: prev ? [{ t: "pic", d: prev.v }, { t: "input", k: "text", label: "Che cosa vedi?", confirm: "Passa l'album", max: 90, auto: true, long: true }]
        : [say("Il disegno è andato perso", "xl"), say(`La frase era «${lastOf(book, "text")!.v}».`), { t: "input", k: "text", label: "Riscrivila peggio", confirm: "Passa l'album", max: 90, auto: true, long: true }] };
    }
    if (g.phase === "SHOW") {
      const [i, j] = D.pages[D.at], x = D.books[i][j]!, end = D.at === D.pages.length - 1, turnBook = !end && D.pages[D.at + 1][0] !== i;
      const prev = D.books[i].slice(0, j).reverse().find(Boolean);
      return { title: `Album ${i + 1} di ${D.books.length}`, blocks: [...page(g, x), ...ref(w, end ? "Votiamo" : turnBook ? "Apri il prossimo album" : "Gira pagina"), ...(prev ? [say("La pagina prima:", "sm"), prev.t === "draw" ? { t: "pic", d: prev.v } as Block : say(`«${prev.v}»`)] : [])] };
    }
    if (!seat || D.votes[w.id]) return { title: "Il più bello", blocks: [say(seat ? "Voto registrato." : "Stanno votando.", "lg", seat ? "ok" : undefined), ...waiting(g, g.players.filter((p) => !D.votes[p]))] };
    return { title: "Il più bello", blocks: [{ t: "choose", k: "fav", prompt: "Quale album vi ha fatto più ridere?", options: D.books.map((b, i) => ({ id: String(i), label: first(D, i), pic: lastOf(b, "draw")?.v })), confirm: "Voto questo" }] };
  },
};
