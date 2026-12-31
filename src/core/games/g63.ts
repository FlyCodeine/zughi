import type { Block, Ctx, G, Game } from "../types";
import { validDraw } from "../draw";
import { end, go, needRef, nm, no, pick, ref, say, shuffle } from "../kit";
import { allDone, line, waiting } from "../testi";

const PICS = 3, LINES = 4, WRITE = 3;
type Shirt = { pic: number; line: number; by: string };
type D = { turn: number; pics: { d: string; by: string }[]; lines: { t: string; by: string }[]; now: Record<string, boolean>; offer: Record<string, { p: number[]; l: number[] }>; half: Record<string, number>; shirts: Shirt[]; champ: number; at: number; votes: Record<string, string>; last: { win: number; lose: number; w: number; l: number } | null; run: number };
const d = (g: G) => g.d as D;
const wrote = (D: D, p: string) => D.lines.filter((x) => x.by === p).length;
const shirt = (D: D, i: number, extra?: string): Block => ({ t: "pic", d: D.pics[D.shirts[i].pic].d, caption: `${D.lines[D.shirts[i].line].t}${extra ?? ""}` });

/** Prima si offrono le cose degli altri; le proprie solo se non basta. */
function hand(list: { by: string }[], p: string, n: number, ctx: Ctx): number[] {
  const ids = list.map((_, i) => i), others = shuffle(ids.filter((i) => list[i].by !== p), ctx);
  return [...others, ...shuffle(ids.filter((i) => list[i].by === p), ctx)].slice(0, n);
}
function nextDraw(g: G, ctx: Ctx) { const D = d(g); D.now = {}; if (++D.turn <= 2) return go(g, "DRAW", Number(g.opts.time), ctx); go(g, "SLOGAN", 100, ctx); }
function make(g: G, ctx: Ctx) {
  const D = d(g);
  if (D.pics.length < 2) return end(g, { title: "Niente magliette", reason: "Servono almeno due disegni. Nessun punto.", winners: [], void: true }, ctx);
  while (D.lines.length < g.players.length + LINES) D.lines.push({ t: ctx.draw("G63").text, by: "" });
  D.offer = Object.fromEntries(g.players.map((p) => [p, { p: hand(D.pics, p, PICS, ctx), l: hand(D.lines, p, LINES, ctx) }]));
  go(g, "MAKE", 100, ctx);
}
function parade(g: G, ctx: Ctx) {
  const D = d(g);
  for (const p of g.players) if (!D.shirts.some((s) => s.by === p)) D.shirts.push({ pic: D.half[p] ?? pick(D.offer[p].p, ctx), line: pick(D.offer[p].l, ctx), by: p });
  D.shirts = shuffle(D.shirts, ctx);
  D.champ = 0; D.at = 0; D.run = 0;
  fight(g, ctx);
}
function fight(g: G, ctx: Ctx) {
  const D = d(g);
  D.votes = {};
  if (++D.at >= D.shirts.length) return finish(g, ctx);
  go(g, "VOTE", 40, ctx);
}
function judge(g: G, ctx: Ctx) {
  const D = d(g), n = (v: string) => Object.values(D.votes).filter((x) => x === v).length, a = n("0"), b = n("1");
  // In parità resta il campione in carica.
  D.last = b > a ? { win: D.at, lose: D.champ, w: b, l: a } : { win: D.champ, lose: D.at, w: a, l: b };
  D.run = b > a ? 1 : D.run + 1;
  D.champ = D.last.win;
  go(g, "SHOW", 20, ctx);
}
const credits = (g: G, i: number) => { const D = d(g), s = D.shirts[i], a = D.pics[s.pic].by, b = D.lines[s.line].by; return `Maglietta di ${nm(g, s.by)}. Disegno di ${nm(g, a)}, scritta ${b ? `di ${nm(g, b)}` : "del sito"}.`; };
function finish(g: G, ctx: Ctx) {
  const D = d(g), by = D.shirts[D.champ].by, here = g.players.includes(by);
  end(g, { title: `Vince la maglietta di ${nm(g, by)}`, reason: credits(g, D.champ), winners: here ? [by] : [], points: here ? { [by]: 1 } : {}, extra: [shirt(D, D.champ)] }, ctx);
}

export const g63: Game = {
  id: "G63", modes: { one: false, many: true }, min: 3, max: 10,
  how: [
    "Ognuno fa due disegni, quello che vuole.",
    "Poi ognuno scrive tre frasi da maglietta, senza sapere che disegni ci sono.",
    "Il sito mescola tutto: ricevete disegni e scritte degli altri e ne fate una maglietta.",
    "Le magliette si sfidano a due a due. Quella che resta in piedi vince.",
  ],
  options: [{ id: "time", label: "Tempo per ogni disegno", choices: [{ v: "60", label: "1 minuto" }, { v: "90", label: "1 e mezzo" }, { v: "150", label: "2 e mezzo" }], def: "90" }],
  start(g, ctx) {
    g.d = { turn: 0, pics: [], lines: [], now: {}, offer: {}, half: {}, shirts: [], champ: 0, at: 0, votes: {}, last: null, run: 0 } satisfies D;
    nextDraw(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), seat = g.players.includes(w.id);
    if (g.phase === "SHOW") { if (a.k !== "next") no(); needRef(w); return fight(g, ctx); }
    if (!seat) no();
    if (g.phase === "DRAW") {
      if (D.now[w.id]) no("Hai già consegnato", "ALREADY");
      if (a.k !== "draw" || !validDraw(a.v)) no("Il disegno non è arrivato bene: riprova", "BAD_DRAW");
      D.pics.push({ d: a.v!, by: w.id }); D.now[w.id] = true;
      if (allDone(g, (p) => D.now[p])) nextDraw(g, ctx);
    } else if (g.phase === "SLOGAN") {
      if (wrote(D, w.id) >= WRITE) no("Hai già finito", "ALREADY");
      if (a.k !== "line") no();
      D.lines.push({ t: line(a.v, 50), by: w.id });
      if (allDone(g, (p) => wrote(D, p) >= WRITE)) make(g, ctx);
    } else if (g.phase === "MAKE") {
      const o = D.offer[w.id], i = Number(a.v);
      if (D.shirts.some((s) => s.by === w.id)) no("Hai già finito", "ALREADY");
      if (a.k === "back") { delete D.half[w.id]; return; }
      if (a.k === "pic" && o.p.includes(i)) { D.half[w.id] = i; return; }
      if (a.k !== "line" || D.half[w.id] === undefined || !o.l.includes(i)) no();
      D.shirts.push({ pic: D.half[w.id], line: i, by: w.id });
      if (allDone(g, (p) => D.shirts.some((s) => s.by === p))) parade(g, ctx);
    } else {
      if (D.votes[w.id]) no("Hai già votato", "ALREADY");
      if (a.k !== "vote" || !["0", "1"].includes(a.v!)) no();
      D.votes[w.id] = a.v!;
      if (allDone(g, (p) => !!D.votes[p])) judge(g, ctx);
    }
  },
  expire(g, ctx) {
    switch (g.phase) {
      case "DRAW": return nextDraw(g, ctx);
      case "SLOGAN": return make(g, ctx);
      case "MAKE": return parade(g, ctx);
      case "VOTE": return judge(g, ctx);
      case "SHOW": return fight(g, ctx);
    }
  },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    if (g.phase === "DRAW" && allDone(g, (p) => D.now[p])) nextDraw(g, ctx);
    else if (g.phase === "SLOGAN" && allDone(g, (p) => wrote(D, p) >= WRITE)) make(g, ctx);
    else if (g.phase === "MAKE" && allDone(g, (p) => D.shirts.some((s) => s.by === p))) parade(g, ctx);
    else if (g.phase === "VOTE" && allDone(g, (p) => !!D.votes[p])) judge(g, ctx);
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id);
    const wait = (title: string, done: (p: string) => boolean) => ({ title, blocks: [say(seat ? "Fatto. Aspettiamo gli altri." : "Stanno lavorando.", "lg", seat ? "ok" : undefined), ...waiting(g, g.players.filter((p) => !done(p)))] });
    if (g.phase === "DRAW") {
      const title = `Disegno ${D.turn} di 2`;
      if (!seat || D.now[w.id]) return wait(title, (p) => D.now[p]);
      return { title, blocks: [say("Disegna quello che vuoi. Finirà su una maglietta."), { t: "draw", k: "draw", confirm: "Consegna" }] };
    }
    if (g.phase === "SLOGAN") {
      const n = wrote(D, w.id);
      if (!seat || n >= WRITE) return wait("Le scritte", (p) => wrote(D, p) >= WRITE);
      return { title: "Le scritte", blocks: [say("Scrivi una frase da maglietta", "xl"), { t: "input", k: "line", label: `Scritta ${n + 1} di ${WRITE}`, confirm: "Consegna", max: 50, help: "Uno slogan, un insulto, una confessione. La userà qualcun altro.", auto: true }] };
    }
    if (g.phase === "MAKE") {
      const done = (p: string) => D.shirts.some((s) => s.by === p), o = D.offer[w.id], half = D.half[w.id];
      if (!seat || done(w.id)) return wait("La tua maglietta", done);
      if (half === undefined) return { title: "La tua maglietta", blocks: [{ t: "choose", k: "pic", prompt: "Scegli il disegno", options: o.p.map((i, j) => ({ id: String(i), label: `Disegno ${j + 1}`, pic: D.pics[i].d })), confirm: "Uso questo" }] };
      return { title: "La tua maglietta", blocks: [{ t: "pic", d: D.pics[half].d }, { t: "choose", k: "line", wide: true, prompt: "Scegli la scritta", options: o.l.map((i) => ({ id: String(i), label: D.lines[i].t })), confirm: "Stampa la maglietta" }, { t: "buttons", items: [{ label: "Cambia disegno", act: { k: "back" } }] }] };
    }
    const title = `Sfida ${D.at} di ${D.shirts.length - 1}`;
    if (g.phase === "SHOW") {
      const l = D.last!, more = D.at < D.shirts.length - 1;
      return { title, blocks: [say(`${l.w} a ${l.l}. ${D.run > 1 ? `In piedi da ${D.run} sfide.` : "Abbiamo un nuovo campione."}`, "lg"), shirt(D, l.win), ...ref(w, more ? "Prossima sfida" : "Chi ha vinto?"), say(`Eliminata: «${D.lines[D.shirts[l.lose].line].t}». ${credits(g, l.lose)}`)] };
    }
    if (!seat || D.votes[w.id]) return { title, blocks: [say(seat ? "Voto registrato." : "Stanno votando.", "lg", seat ? "ok" : undefined), shirt(D, D.champ), shirt(D, D.at), ...waiting(g, g.players.filter((p) => !D.votes[p]))] };
    return { title, blocks: [{ t: "choose", k: "vote", prompt: "Quale indosseresti in tribunale?", options: [D.champ, D.at].map((i, j) => ({ id: String(j), label: D.lines[D.shirts[i].line].t, pic: D.pics[D.shirts[i].pic].d })), confirm: "Voto questa" }] };
  },
};
