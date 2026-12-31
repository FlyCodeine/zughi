import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, opts, ref, say, shuffle, tally } from "../kit";

type D = { on: string[]; sick: string[]; turn: number; q: number; code: Record<string, string>; seek: Record<string, string>; pair: Record<string, string>; met: string[]; tell: Record<string, string>; can: string[]; seen: Record<string, string>; votes: Record<string, string>; out: string[] };
const d = (g: G) => g.d as D;
const TURNS = 4, key = (a: string, b: string) => [a, b].sort().join("+");
export const quota = (n: number) => ({ sick: Math.max(1, Math.floor(n / 10 + 0.5)), q: Math.ceil(n / 10) });
/** Gli infetti vincono quando sono almeno metà di chi è in gioco, i sani quando non ne resta nessuno. */
export const verdict = (sick: number, on: number) => (sick === 0 ? "sani" : sick * 2 >= on ? "infetti" : null);

function finish(g: G, who: "sani" | "infetti", reason: string, ctx: Ctx) {
  const D = d(g), win = g.players.filter((p) => D.sick.includes(p) === (who === "infetti"));
  end(g, { title: who === "sani" ? "Vincono i sani" : "Vincono gli infetti", reason, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: g.players.map((p) => ({ name: nm(g, p), note: D.sick.includes(p) ? "Infetto" : "Sano", tone: D.sick.includes(p) ? "bad" : "ok" })) }, ctx);
}
function over(g: G, ctx: Ctx) {
  const D = d(g), on = D.on.length, s = D.on.filter((p) => D.sick.includes(p)).length, v = verdict(s, on);
  if (v) finish(g, v, v === "sani" ? "Tutti gli infetti sono in quarantena." : `Gli infetti sono ${s} su ${on}: il contagio non si ferma più.`, ctx);
  return !!v;
}
function meet(g: G, ctx: Ctx) {
  const D = d(g), codes = shuffle(Array.from({ length: 900 }, (_, i) => String(100 + i)), ctx);
  Object.assign(D, { turn: D.turn + 1, code: Object.fromEntries(D.on.map((p, i) => [p, codes[i]])), seek: {}, pair: {}, tell: {}, can: [], seen: {}, votes: {}, out: [] });
  go(g, "MEET", 180, ctx);
}
function spread(g: G, ctx: Ctx) {
  const D = d(g), was = [...D.sick];
  for (const p of D.on) {
    const o = D.pair[p], a = was.includes(p), b = o && was.includes(o);
    D.tell[p] = !o ? "Non hai incontrato nessuno." : a && b ? `Anche ${nm(g, o)} è fra gli infetti.` : a ? `Hai contagiato ${nm(g, o)}: adesso è dei vostri.` : b ? `Ti ha contagiato ${nm(g, o)}. Adesso giochi con gli infetti.` : `${nm(g, o)} non era infetto.`;
    if (!a && b) D.sick.push(p);
  }
  if (over(g, ctx)) return;
  D.can = shuffle(D.on, ctx).slice(0, D.q);
  go(g, "CHECK", 35, ctx);
}
function expel(g: G, ctx: Ctx) {
  const D = d(g), c = tally(Object.values(D.votes).filter((x) => D.on.includes(x)));
  D.out = shuffle(Object.keys(c), ctx).sort((a, b) => c[b] - c[a]).slice(0, Math.min(D.q, D.on.length - 1));
  D.on = D.on.filter((p) => !D.out.includes(p));
  go(g, "SHOW", null, ctx);
}

export const g38: Game = {
  id: "G38", modes: { one: false, many: true }, min: 10, max: 99, options: [],
  start(g, ctx) {
    const { sick, q } = quota(g.players.length);
    g.d = { on: [...g.players], sick: shuffle(g.players, ctx).slice(0, sick), turn: 0, q, code: {}, seek: {}, pair: {}, met: [], tell: {}, can: [], seen: {}, votes: {}, out: [] } satisfies D;
    go(g, "INTRO", null, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), me = w.id, live = D.on.includes(me);
    if (a.k === "next") {
      needRef(w);
      if (g.phase === "INTRO") return meet(g, ctx);
      if (g.phase === "MEET") return spread(g, ctx);
      if (g.phase === "TALK") return go(g, "VOTE", 40, ctx);
      if (g.phase !== "SHOW") no();
      if (over(g, ctx)) return;
      return D.turn < TURNS ? meet(g, ctx) : finish(g, "sani", "Dopo quattro giri il contagio non ha preso il sopravvento.", ctx);
    }
    if (!live) no("Sei in quarantena");
    if (g.phase === "MEET" && a.k === "meet") {
      const o = D.on.find((p) => D.code[p] === String(a.v ?? "").trim());
      if (D.pair[me]) no("Hai già incontrato una persona", "ALREADY");
      if (!o || o === me) no("Questo numero non c'è", "BAD_CODE");
      if (D.pair[o!]) no("Ha già incontrato un'altra persona", "BAD_CODE");
      if (D.met.includes(key(me, o!))) no("Vi siete già incontrati: cerca un'altra persona", "BAD_CODE");
      D.seek[me] = o!;
      if (D.seek[o!] !== me) return;
      D.pair[me] = o!; D.pair[o!] = me; D.met.push(key(me, o!));
      if (D.on.filter((p) => !D.pair[p]).length < 2) spread(g, ctx);
      return;
    }
    if (g.phase === "CHECK" && a.k === "test") {
      if (!D.can.includes(me) || D.seen[me] || a.v === me || !D.on.includes(a.v!)) no();
      D.seen[me] = `${nm(g, a.v!)} è ${D.sick.includes(a.v!) ? "infetto" : "sano"}.`;
      return;
    }
    if (g.phase !== "VOTE" || a.k !== "vote" || a.v === me || (a.v !== "none" && !D.on.includes(a.v!))) no();
    if (D.votes[me]) no("Hai già votato", "ALREADY");
    D.votes[me] = a.v!;
    if (D.on.every((p) => D.votes[p])) expel(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "MEET") return spread(g, ctx); if (g.phase === "CHECK") return go(g, "TALK", 120, ctx); if (g.phase === "TALK") return go(g, "VOTE", 40, ctx); if (g.phase === "VOTE") expel(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g), o = D.pair[id];
    g.players = g.players.filter((p) => p !== id);
    for (const k of ["on", "sick", "can", "out"] as const) D[k] = D[k].filter((p) => p !== id);
    for (const m of [D.pair, D.seek, D.votes, D.code]) delete m[id];
    for (const p of g.players) { if (D.seek[p] === id) delete D.seek[p]; if (D.votes[p] === id) delete D.votes[p]; }
    if (g.phase === "MEET" && o) delete D.pair[o];
    if (over(g, ctx)) return;
    if (g.phase === "VOTE" && D.on.every((p) => D.votes[p])) expel(g, ctx);
  },
  view(g, w) {
    const D = d(g), me = w.id, seat = g.players.includes(me), live = D.on.includes(me), sick = D.sick.includes(me), title = g.phase === "INTRO" ? "Contagio" : `Giro ${D.turn} di ${TURNS}`;
    if (!seat) return { title, blocks: [say(`In gioco: ${D.on.length} persone.`, "lg")] };
    const card: Block = { t: "card", label: "Il tuo stato", title: sick ? "Infetto" : "Sano", body: sick ? "Incontra i sani: chi ti incontra passa con voi." : "Evita gli infetti e scoprite chi sono." };
    const tell = D.tell[me] && g.phase !== "MEET" ? [say(D.tell[me])] : [], cover = (extra: Block[] = [], hold = true) => ({ label: "Il tuo stato", blocks: [card, ...tell, ...extra], hold });
    if (g.phase === "SHOW") return { title, cover: live ? cover() : undefined, blocks: [say(D.out.length ? "In quarantena" : "Nessuno in quarantena", "xl"), { t: "list", items: D.out.map((p) => ({ name: nm(g, p), note: D.sick.includes(p) ? "Era fra gli infetti" : "Era fra i sani", tone: D.sick.includes(p) ? "ok" : "bad" })) }, ...ref(w, "Avanti"), say(`Restano in ${D.on.length}.`)] };
    if (!live) return { title, blocks: [say("Sei in quarantena", "xl"), say(`Tifa in silenzio. Vinci se vincono ${sick ? "gli infetti" : "i sani"}.`), ...ref(w, g.phase === "MEET" ? "Chiudi gli incontri" : "Avanti").filter(() => g.phase === "MEET" || g.phase === "TALK")] };
    switch (g.phase) {
      case "INTRO": return { title, cover: { ...cover(), first: true }, blocks: [say(D.sick.length > 1 ? `Fra voi ci sono ${D.sick.length} infetti, e non si conoscono fra loro.` : "Fra voi c'è un infetto. Per ora.", "lg"), say("Guarda il tuo stato di nascosto, poi alzatevi."), ...ref(w, "Tutti pronti")] };
      case "MEET": {
        const o = D.pair[me], s = D.seek[me];
        return { title, cover: cover(), blocks: o ? [say(`Hai incontrato ${nm(g, o)}`, "xl"), say("Fra poco scoprirai com'è andata."), ...ref(w, "Chiudi gli incontri")] : [say(`Il tuo numero: ${D.code[me]}`, "xl"), say("Trova una persona e scambiatevi i numeri: ognuno scrive quello dell'altra. Un incontro per giro, mai due volte con la stessa persona."), ...(s ? [say(`Hai scritto il numero di ${nm(g, s)}. Ora deve scrivere il tuo.`, undefined, "ok")] : []), { t: "input", k: "meet", label: "Il numero di chi incontri", confirm: "Ci incontriamo", max: 3, num: true }, ...ref(w, "Chiudi gli incontri")] };
      }
      case "CHECK": {
        const pick: Block[] = !D.can.includes(me) ? [say("Questa volta non hai un controllo.")] : D.seen[me] ? [say(D.seen[me], "lg")] : [{ t: "choose", k: "test", prompt: "Puoi controllare una persona", options: opts(g, D.on.filter((p) => p !== me)), confirm: "Controlla" }];
        return { title, cover: cover(pick, false), blocks: [say("Guarda di nascosto com'è andata", "xl"), say(`${D.q > 1 ? `${D.q} persone possono` : "Una persona può"} anche controllare qualcuno.`)] };
      }
      case "TALK": return { title, cover: cover(D.seen[me] ? [say(D.seen[me], "lg")] : []), blocks: [say("Chi è infetto?", "xl"), say(`Tutti insieme, due minuti. Poi va in quarantena ${D.q > 1 ? `chi prende più voti, fino a ${D.q} persone` : "la persona più votata"}.`), ...ref(w, "Si vota")] };
    }
    return { title, cover: cover(), blocks: D.votes[me] ? [say("Voto registrato.", "lg", "ok"), say(((n) => (n > 1 ? `Mancano ${n} voti.` : "Manca un voto."))(D.on.filter((p) => !D.votes[p]).length))] : [{ t: "choose", k: "vote", prompt: "Chi mandi in quarantena?", options: opts(g, D.on.filter((p) => p !== me)), confirm: "Vota", pass: "none" }] };
  },
};
