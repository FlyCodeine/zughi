import type { Block, Ctx, G, Game } from "../types";
import { ack, deal, dealView, end, go, isTable, near, nm, no, pick, ref, say, shuffle, startVote, voteAct, voteClose, votePhase, voteView } from "../kit";

type Role = "civ" | "inf" | "blank";
type D = { civ: string; inf: string; alias: string[]; roles: Record<string, Role>; alive: string[]; order: string[]; turn: number; lap: number; stall: number; out: string; why: string; resume: boolean };
const d = (g: G) => g.d as D;
const NAME: Record<Role, string> = { civ: "Civile", inf: "Infiltrato", blank: "Uomo in bianco" };

function lap(g: G, ctx: Ctx) {
  const D = d(g), from = g.players.indexOf(pick(D.alive.filter((p) => D.roles[p] !== "blank"), ctx));
  D.order = g.players.map((_, i) => g.players[(from + i) % g.players.length]).filter((p) => D.alive.includes(p));
  D.turn = 0;
  D.lap++;
  go(g, "TURN", 15, ctx);
}

const advance = (g: G, ctx: Ctx) => (d(g).turn >= d(g).order.length ? go(g, "TALK", 60, ctx) : go(g, "TURN", 15, ctx));

function finish(g: G, win: Role[], title: string, reason: string, ctx: Ctx) {
  const D = d(g);
  const winners = g.players.filter((p) => win.includes(D.roles[p]) && (D.roles[p] !== "blank" || D.alive.includes(p) || win.length === 1));
  end(g, {
    title, reason: `${reason} Civili: «${D.civ}». Infiltrati: «${D.inf}».`, winners, points: Object.fromEntries(winners.map((p) => [p, win.includes("civ") ? 1 : 2])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: NAME[D.roles[p]] + (D.alive.includes(p) ? "" : ", fuori"), tone: D.roles[p] === "civ" ? undefined : "bad" })),
  }, ctx);
}

/** Conta le fazioni dopo un'uscita. */
function check(g: G, ctx: Ctx) {
  const D = d(g), civ = D.alive.filter((p) => D.roles[p] === "civ").length, bad = D.alive.length - civ;
  if (!bad) return finish(g, ["civ"], "Vincono i civili", "Non ci sono più avversari.", ctx);
  if (civ <= 1) return finish(g, ["inf", "blank"], "Vincono gli infiltrati", "I civili non bastano più.", ctx);
  go(g, "OUT", 7, ctx);
}

function remove(g: G, p: string, why: string, resume: boolean, ctx: Ctx) {
  const D = d(g);
  D.alive = D.alive.filter((x) => x !== p);
  Object.assign(D, { out: p, why, resume, stall: 0 });
  g.vote = undefined;
  if (D.roles[p] === "blank") return go(g, "GUESS", g.one ? null : 20, ctx);
  check(g, ctx);
}

export const g04: Game = {
  id: "G04", modes: { one: true, many: true }, min: 4, max: 12, options: [],
  how: [
    "Quasi tutti hanno la stessa parola. Gli infiltrati ne hanno una simile, e non sanno di esserlo.",
    "Da cinque persone c'è anche un uomo in bianco: lui sa di non avere nessuna parola.",
    "A turno descrivete la vostra parola in quindici secondi, poi un minuto di confronto e si vota.",
    "Chi pronuncia la propria parola esce subito. Di chi esce si scopre solo il ruolo.",
    "Se esce l'uomo in bianco, vince da solo se indovina la parola dei civili.",
  ],
  start(g, ctx) {
    const n = g.players.length, c = ctx.draw("G04"), flip = ctx.rnd(2);
    const inf = n < 7 ? 1 : n < 10 ? 2 : 3, p = shuffle(g.players, ctx);
    g.d = {
      civ: flip ? c.b : c.a, inf: flip ? c.a : c.b, alias: (flip ? c.bAlias : c.aAlias) ?? [],
      roles: Object.fromEntries(p.map((id, i) => [id, i < inf ? "inf" : i === inf && n > 4 ? "blank" : "civ"])),
      alive: [...g.players], order: [], turn: 0, lap: 0, stall: 0, out: "", why: "", resume: false,
    } satisfies D;
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteAct(g, w, a, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "DEAL") {
      if (a.k !== "ack") no();
      if (ack(g, w)) lap(g, ctx);
      return;
    }
    if (g.phase === "TURN") {
      const sp = D.order[D.turn];
      if (!w.ref && w.id !== sp) no("Non è il tuo turno");
      if (a.k === "said") {
        D.order = D.order.filter((x) => x !== sp);
        return remove(g, sp, "ha detto la propria parola", true, ctx);
      }
      if (a.k !== "next") no();
      D.turn++;
      return advance(g, ctx);
    }
    if (g.phase === "GUESS") {
      if (a.k !== "guess" || !(isTable(w) || w.id === D.out)) no("Tocca all'uomo in bianco");
      const s = String(a.v ?? "").trim();
      if (!s) no("Scrivi la parola");
      if ([D.civ, ...D.alias].some((x) => near(s, x))) {
        end(g, {
          title: "Vince l'uomo in bianco", reason: `${nm(g, D.out)} ha indovinato «${D.civ}» senza averla mai vista.`, winners: [D.out], points: { [D.out]: 3 },
          reveal: g.players.map((p) => ({ name: nm(g, p), note: NAME[D.roles[p]], tone: D.roles[p] === "civ" ? undefined : "bad" })),
        }, ctx);
        return;
      }
      D.why += " e non ha indovinato";
      return check(g, ctx);
    }
    if (a.k !== "next" || !w.ref || !["TALK", "OUT"].includes(g.phase)) no();
    this.expire(g, ctx);
  },
  voted(g, x, ctx) {
    if (x) return remove(g, x, "è fuori per votazione", false, ctx);
    if (++d(g).stall >= 2) return finish(g, [], "Pareggio", "Due votazioni di fila senza decidere.", ctx);
    g.vote = undefined;
    lap(g, ctx);
  },
  expire(g, ctx) {
    const D = d(g);
    if (votePhase(g)) return voteClose(g, ctx, (x) => this.voted!(g, x, ctx));
    if (g.phase === "TURN") { D.turn++; return advance(g, ctx); }
    if (g.phase === "TALK") return startVote(g, ctx, D.alive, D.alive, "Chi non ha la parola giusta?");
    if (g.phase === "GUESS") { D.why += " e non ha risposto"; return check(g, ctx); }
    if (g.phase === "OUT") return D.resume ? advance(g, ctx) : lap(g, ctx);
  },
  view(g, w) {
    const D = d(g), role = D.roles[w.id];
    const secret: Block[] = !role ? [] : role === "blank"
      ? [{ t: "card", title: "Uomo in bianco", body: "Non hai nessuna parola. Ascolta, fingi e scopri quella dei civili." }]
      : [{ t: "card", label: "La tua parola è", title: role === "civ" ? D.civ : D.inf, body: "Forse non è quella di tutti." }];
    if (g.phase === "DEAL") return dealView(g, w, secret);
    const cover = role && !g.one ? { label: "Rivedi la tua carta", blocks: secret, hold: true } : undefined;
    const alive: Block = { t: "list", title: "Ancora in gioco", items: D.alive.map((p) => ({ name: nm(g, p) })) };
    if (votePhase(g)) return { ...voteView(g, w), cover };
    if (g.phase === "TURN") {
      const sp = D.order[D.turn], mine = !g.one && w.id === sp;
      return {
        title: `Giro ${D.lap}`, cover,
        blocks: [
          say(mine ? "Tocca a te" : `Tocca a ${nm(g, sp)}`, "xl"), say("Descrivi la tua parola senza pronunciarla."),
          ...(mine || w.ref ? [{ t: "buttons", items: [{ label: mine ? "Ho finito" : "Prossimo", act: { k: "next" }, main: true }, { label: mine ? "Ho detto la mia parola" : "Ha detto la sua parola", act: { k: "said" }, ask: "Esce subito. Confermi?" }] } as Block] : []),
        ],
      };
    }
    if (g.phase === "TALK") return { title: "Discussione", cover, blocks: [say("Chi parla di un'altra cosa?", "xl"), ...ref(w, "Vai al voto"), alive] };
    if (g.phase === "GUESS") {
      const mine = g.one || w.id === D.out;
      return { title: "Ultima possibilità", blocks: [
        say(`${nm(g, D.out)} era l'uomo in bianco.`, "xl"),
        ...(mine ? [say(g.one ? "Scrivi la parola dei civili senza farla vedere." : "Se indovini la parola dei civili, vinci da solo."), { t: "input", k: "guess", label: "La parola dei civili", confirm: "Rispondi", max: 40 } as Block] : [say("Ha venti secondi per indovinare la parola dei civili.")]),
      ] };
    }
    return { title: "Fuori uno", cover, blocks: [say(`${nm(g, D.out)} ${D.why}.`, "xl"), say(`Era: ${NAME[D.roles[D.out]].toLowerCase()}.`, "lg"), ...ref(w, "Continuiamo"), alive] };
  },
};
