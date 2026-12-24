import type { Block, Ctx, G, Game } from "../types";
import { ack, deal, dealView, end, go, needRef, nm, no, opts, pick, ref, say, shuffle, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";

type D = { place: string; places: string[]; jobs: Record<string, string>; spy: string; first: string; used: string[]; left: number; by: string; who: string; yes: string[]; news: string };
const d = (g: G) => g.d as D;

function finish(g: G, spyWins: boolean, reason: string, ctx: Ctx) {
  const D = d(g), winners = spyWins ? [D.spy] : g.players.filter((p) => p !== D.spy);
  end(g, {
    title: spyWins ? "Vince la spia" : "Spia scoperta", reason: `${reason} Eravate qui: ${D.place}.`, winners,
    points: Object.fromEntries(winners.map((p) => [p, spyWins ? 2 : 1])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: p === D.spy ? "Spia" : D.jobs[p], tone: p === D.spy ? "bad" : undefined })),
  }, ctx);
}

const freeze = (g: G, ctx: Ctx) => { d(g).left = Math.max(1, g.deadline! - ctx.now) / 1000; };
function back(g: G, news: string, ctx: Ctx) { Object.assign(d(g), { news, yes: [], by: "", who: "" }); go(g, "TALK", d(g).left, ctx); }
const guess = (g: G, place: string, ctx: Ctx) => finish(g, place === d(g).place, `${nm(g, d(g).spy)} era la spia e ha detto: ${place}.`, ctx);

export const g05: Game = {
  id: "G05", modes: { one: true, many: true }, min: 4, max: 8, options: [],
  how: [
    "Siete tutti nello stesso posto, ognuno con un mestiere. Solo la spia non sa dove si trova.",
    "Uno fa una domanda a un altro. Chi risponde fa la domanda successiva, ma non a chi gliel'ha appena fatta.",
    "Ognuno può fermare il tempo una volta e accusare. Serve l'accordo di tutti, tranne l'accusato.",
    "La spia può dichiarare il luogo in ogni momento, una sola volta. Se è giusto vince.",
  ],
  start(g, ctx) {
    const c = ctx.draw("G05"), jobs = shuffle(c.jobs as string[], ctx), spy = pick(g.players, ctx);
    const others = shuffle((c.all as string[]).filter((x) => x !== c.place), ctx).slice(0, 15);
    g.d = {
      place: c.place, places: [c.place, ...others].sort((a, b) => a.localeCompare(b, "it")), spy, first: pick(g.players, ctx),
      jobs: Object.fromEntries(g.players.filter((p) => p !== spy).map((p, i) => [p, jobs[i]])), used: [], left: 0, by: "", who: "", yes: [], news: "",
    } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => this.voted!(g, x, ctx));
    switch (g.phase) {
      case "DEAL":
        if (a.k !== "ack") no();
        if (ack(g, w)) go(g, "TALK", g.players.length === 4 ? 360 : 480, ctx);
        return;
      case "TALK":
        if (g.one) {
          if (a.k === "halt") { freeze(g, ctx); return go(g, "HALT", null, ctx); }
          return no();
        }
        if (a.k === "place") {
          if (w.id !== D.spy || !D.places.includes(a.v!)) no();
          return guess(g, a.v!, ctx);
        }
        if (a.k !== "accuse" || !g.players.includes(w.id) || D.used.includes(w.id)) no("Hai già usato la tua accusa");
        if (!g.players.includes(a.v!) || a.v === w.id) no("Persona non accusabile");
        freeze(g, ctx);
        Object.assign(D, { by: w.id, who: a.v, yes: [w.id] });
        D.used.push(w.id);
        return go(g, "ACCUSE", 20, ctx);
      case "HALT":
        if (a.k === "back") return back(g, "", ctx);
        if (a.k === "spy") return go(g, "PLACE", null, ctx);
        if (a.k !== "by" || !g.players.includes(a.v!) || D.used.includes(a.v!)) no();
        D.by = a.v!;
        return go(g, "WHO", null, ctx);
      case "PLACE":
        if (a.k !== "place" || !D.places.includes(a.v!)) no();
        return guess(g, a.v!, ctx);
      case "WHO":
        if (a.k !== "who" || !g.players.includes(a.v!) || a.v === D.by) no();
        D.who = a.v!;
        D.used.push(D.by);
        return go(g, "ACCUSE", null, ctx);
      case "ACCUSE": {
        if (a.k !== "ok" || !["si", "no"].includes(a.v!)) no();
        if (!g.one && (!g.players.includes(w.id) || w.id === D.who || D.yes.includes(w.id))) no();
        if (a.v === "no") return back(g, `Non tutti d'accordo su ${nm(g, D.who)}. Si riprende.`, ctx);
        if (!g.one) { D.yes.push(w.id); if (D.yes.length < g.players.length - 1) return; }
        return this.voted!(g, D.who, ctx);
      }
      case "LAST":
        if (a.k !== "next") no();
        needRef(w);
        return this.expire(g, ctx);
      default: no();
    }
  },
  voted(g, x, ctx) {
    const D = d(g);
    if (!x) return finish(g, true, `${nm(g, D.spy)} era la spia e nessuno l'ha trovata.`, ctx);
    finish(g, x !== D.spy, x === D.spy ? `${nm(g, x)} era la spia.` : `${nm(g, x)} era innocente. La spia era ${nm(g, D.spy)}.`, ctx);
  },
  expire(g, ctx) {
    if (votePhase(g)) return voteClose(g, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "TALK") return go(g, "LAST", 60, ctx);
    if (g.phase === "ACCUSE") return back(g, `Non tutti hanno risposto su ${nm(g, d(g).who)}. Si riprende.`, ctx);
    if (g.phase === "LAST") return startVote(g, ctx, g.players, g.players, "Chi è la spia?");
  },
  view(g, w) {
    const D = d(g), seat = g.players.includes(w.id), spy = w.id === D.spy;
    const secret: Block[] = !seat ? [] : spy
      ? [{ t: "card", title: "Sei la spia", body: "Non sai dove siete. Ascolta, fingi e scoprilo." }]
      : [{ t: "card", label: "Siete qui", title: D.place, body: `Il tuo mestiere: ${D.jobs[w.id]}.` }];
    if (g.phase === "DEAL") return dealView(g, w, secret);
    const cover = seat && !g.one ? { label: "Rivedi la tua carta", blocks: secret, hold: true } : undefined;
    const places: Block[] = [say("I luoghi possibili", "sm"), { t: "grid", words: D.places }];
    const list = (prompt: string): Block => ({ t: "choose", k: "place", prompt, options: D.places.map((x) => ({ id: x, label: x })), confirm: "Dichiaro questo luogo" });
    if (votePhase(g)) return { ...voteView(g, w), cover };
    switch (g.phase) {
      case "TALK": return {
        title: "Domande",
        blocks: [
          ...(D.news ? [say(D.news, undefined, "warn")] : [say(`Comincia ${nm(g, D.first)}.`, "xl")]),
          say("Chi risponde fa la domanda successiva, ma non a chi gliel'ha appena fatta."),
          ...(g.one ? [{ t: "buttons", items: [{ label: "Ferma il tempo", act: { k: "halt" }, main: true }] } as Block] : []),
          ...places,
          ...(seat && !g.one && !D.used.includes(w.id) ? [{ t: "choose", k: "accuse", prompt: "Hai una sola accusa. Ferma il tempo per tutti.", options: opts(g, g.players.filter((p) => p !== w.id)), confirm: "Accusa" } as Block] : []),
        ],
        // Stesso pannello per tutti: da fuori non si distingue chi è la spia.
        cover: cover && { label: "Apri la tua carta", hold: false, blocks: spy ? [...secret, list("Sai dove siete? Hai un solo tentativo.")] : secret },
      };
      case "HALT": return { title: "Tempo fermo", blocks: [
        ...(D.used.length < g.players.length ? [{ t: "choose", k: "by", prompt: "Chi vuole accusare?", options: opts(g, g.players.filter((p) => !D.used.includes(p))), confirm: "Avanti" } as Block] : []),
        { t: "buttons", items: [{ label: "La spia dichiara il luogo", act: { k: "spy" }, ask: "La spia si scopre. Confermi?" }, { label: "Riprendiamo", act: { k: "back" } }] },
      ] };
      case "PLACE": return { title: "La spia parla", blocks: [list("Spia, dove siete?")] };
      case "WHO": return { title: "Accusa", blocks: [{ t: "choose", k: "who", prompt: `${nm(g, D.by)}, chi accusi?`, options: opts(g, g.players.filter((p) => p !== D.by)), confirm: "Accusa" }] };
      case "ACCUSE": {
        const can = g.one || (seat && w.id !== D.who && !D.yes.includes(w.id));
        return { title: "Accusa", cover, blocks: [
          say(`${nm(g, D.by)} accusa ${nm(g, D.who)}.`, "xl"), say("Serve il sì di tutti, tranne l'accusato."),
          ...(can ? [{ t: "buttons", items: [{ label: g.one ? "Tutti d'accordo" : "Sì, è la spia", act: { k: "ok", v: "si" }, main: true }, { label: "No", act: { k: "ok", v: "no" } }] } as Block] : [say(w.id === D.who ? "Difenditi." : "Hai detto sì. Aspettiamo gli altri.")]),
        ] };
      }
      default: return { title: "Tempo finito", cover, blocks: [say("Un minuto per decidere, poi si vota.", "xl"), say("La spia non può più dichiarare il luogo."), ...ref(w, "Vai al voto")] };
    }
  },
};
