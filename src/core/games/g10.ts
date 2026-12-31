import type { Block, Ctx, G, Game } from "../types";
import { ack, deal, dealView, end, go, needRef, nm, no, opts, pick, ref, say, shuffle } from "../kit";

type Role = "bomba" | "presidente" | "rosso" | "blu" | "scommettitore";
type D = { role: Record<string, Role>; room: Record<string, number>; boss: string[]; round: number; want: Record<string, string>; send: (string[] | null)[]; bet: string; moved: string[] };
const d = (g: G) => g.d as D;
const ROOM = ["Sole", "Luna"];
/** Minuti e ostaggi per lato nei tre giri. */
export const plan = (n: number) => (n <= 10 ? { min: [3, 2, 1], out: [1, 1, 1] } : n <= 20 ? { min: [4, 3, 2], out: [2, 1, 1] } : { min: [5, 3, 2], out: [3, 2, 1] });
const inside = (g: G, r: number) => g.players.filter((p) => d(g).room[p] === r);
/** Gli ostaggi sono sempre tanti quanti dall'altra parte, e chi comanda non parte. */
const hostages = (g: G) => Math.min(plan(g.players.length).out[d(g).round], inside(g, 0).length - 1, inside(g, 1).length - 1);
const TEXT: Record<Role, [string, string]> = {
  bomba: ["Bombarolo", "Squadra rossa. Alla fine devi essere nella stessa stanza del Presidente."],
  presidente: ["Presidente", "Squadra blu. Alla fine devi essere lontano dal Bombarolo."],
  rosso: ["Rosso", "Fai finire il Bombarolo nella stanza del Presidente."],
  blu: ["Blu", "Tieni il Presidente lontano dal Bombarolo."],
  scommettitore: ["Scommettitore", "Non hai squadra. Prima dell'ultimo scambio devi scommettere su chi vince."],
};
const isRed = (r: Role) => r === "bomba" || r === "rosso", isBlue = (r: Role) => r === "presidente" || r === "blu";

function talk(g: G, ctx: Ctx) { const D = d(g); Object.assign(D, { want: {}, send: [null, null], moved: [] }); go(g, "TALK", plan(g.players.length).min[D.round] * 60, ctx); }
function choose(g: G, ctx: Ctx) { if (hostages(g) < 1) return after(g, ctx); go(g, "SEND", 45, ctx); }
function swap(g: G, ctx: Ctx) {
  const D = d(g), n = hostages(g);
  D.moved = [0, 1].flatMap((r) => { const can = inside(g, r).filter((p) => p !== D.boss[r]), got = (D.send[r] ?? []).filter((p) => can.includes(p)).slice(0, n); return [...got, ...shuffle(can.filter((p) => !got.includes(p)), ctx).slice(0, n - got.length)]; });
  for (const p of D.moved) D.room[p] = 1 - D.room[p];
  go(g, "MOVE", null, ctx);
}
function after(g: G, ctx: Ctx) {
  const D = d(g);
  if (++D.round < 3) return talk(g, ctx);
  const at = (r: Role) => g.players.find((p) => D.role[p] === r)!, red = D.room[at("bomba")] === D.room[at("presidente")];
  const win = g.players.filter((p) => (red ? isRed : isBlue)(D.role[p]) || (D.role[p] === "scommettitore" && D.bet === (red ? "rossi" : "blu")));
  end(g, { title: red ? "Boom! Vincono i rossi" : "Presidente salvo: vincono i blu", reason: `${nm(g, at("bomba"))} era il Bombarolo, ${nm(g, at("presidente"))} il Presidente. ${red ? "Erano nella stessa stanza." : "Erano in stanze diverse."}`, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: `${TEXT[D.role[p]][0]}, stanza ${ROOM[D.room[p]]}${D.role[p] === "scommettitore" ? `, ha detto ${D.bet || "niente"}` : ""}`, tone: win.includes(p) ? "ok" : undefined })) }, ctx);
}

export const g10: Game = {
  id: "G10", modes: { one: false, many: true }, min: 6, max: 30, options: [],
  start(g, ctx) {
    const p = shuffle(g.players, ctx), half = Math.floor(p.length / 2), role: Record<string, Role> = {}, room: Record<string, number> = {};
    p.forEach((x, i) => { role[x] = i === 0 ? "bomba" : i === half ? "presidente" : i < half ? "rosso" : i < half * 2 ? "blu" : "scommettitore"; });
    shuffle(p, ctx).forEach((x, i) => { room[x] = i % 2; });
    g.d = { role, room, boss: ["", ""], round: 0, want: {}, send: [null, null], bet: "", moved: [] } satisfies D;
    d(g).boss = [0, 1].map((r) => pick(inside(g, r), ctx));
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), me = w.id, r = D.room[me];
    if (g.phase === "DEAL") { if (a.k !== "ack") no(); if (ack(g, w)) go(g, "ROOMS", null, ctx); return; }
    if (a.k === "next" && ["ROOMS", "MOVE"].includes(g.phase)) { needRef(w); return g.phase === "ROOMS" ? talk(g, ctx) : after(g, ctx); }
    if (!g.players.includes(me)) no();
    if (g.phase === "TALK") {
      if (a.k === "bet") { if (D.role[me] !== "scommettitore" || !["rossi", "blu"].includes(a.v!)) no(); D.bet = a.v!; return; }
      if (a.k !== "boss" || !inside(g, r).includes(a.v!) || a.v === D.boss[r]) no("Scegli una persona della tua stanza");
      D.want[me] = a.v!;
      const here = inside(g, r);
      if (here.filter((p) => D.want[p] === a.v).length * 2 > here.length) { D.boss[r] = a.v!; here.forEach((p) => delete D.want[p]); }
      return;
    }
    if (g.phase !== "SEND" || a.k !== "send" || D.boss[r] !== me) no("Sceglie chi comanda la stanza");
    const ids = [...new Set(String(a.v ?? "").split(","))];
    if (D.send[r]) no("Hai già scelto", "ALREADY");
    if (ids.length !== hostages(g) || ids.some((x) => x === me || D.room[x] !== r || !g.players.includes(x))) no(`Servono ${hostages(g)} persone della tua stanza`);
    D.send[r] = ids;
    if (D.send.every(Boolean)) swap(g, ctx);
  },
  expire(g, ctx) { if (g.phase === "TALK") return choose(g, ctx); if (g.phase === "SEND") swap(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g), key = D.role[id] === "bomba" || D.role[id] === "presidente", r = D.room[id];
    g.players = g.players.filter((p) => p !== id);
    g.acks = g.acks.filter((p) => p !== id);
    if (key || !inside(g, r).length) return end(g, { title: "Partita interrotta", reason: key ? "È uscita una delle due figure chiave." : "Una stanza è rimasta vuota.", winners: [], void: true }, ctx);
    if (D.boss[r] === id) { D.boss[r] = pick(inside(g, r), ctx); D.send[r] = null; }
    D.moved = D.moved.filter((p) => p !== id);
    delete D.want[id];
    for (const p of g.players) if (D.want[p] === id) delete D.want[p];
    if (g.phase === "DEAL" && g.acks.length === g.players.length) return go(g, "ROOMS", null, ctx);
    if (g.phase === "SEND") { if (hostages(g) < 1) return after(g, ctx); D.send = D.send.map((l) => (l && l.length === hostages(g) && !l.includes(id) ? l : null)); }
  },
  view(g, w) {
    const D = d(g), me = w.id, seat = g.players.includes(me), role = D.role[me], r = D.room[me] ?? 0, boss = D.boss[r];
    const card: Block[] = seat ? [{ t: "card", label: "La tua carta", title: TEXT[role][0], body: TEXT[role][1] }] : [];
    if (g.phase === "DEAL") return dealView(g, w, card);
    const title = `Giro ${Math.min(3, D.round + 1)} di 3`, home = say(`Stanza ${ROOM[r]}`, "xl"), cover = seat ? { label: "La tua carta", blocks: card, hold: true } : undefined;
    if (!seat) return { title, blocks: [say("Le due stanze stanno trattando.", "lg")] };
    if (g.phase === "ROOMS") return { title: "Dividetevi", cover, blocks: [home, say("Mettetevi in due stanze, o agli angoli opposti della casa. Da adesso niente messaggi fra una stanza e l'altra."), ...ref(w, "Siamo tutti al posto"), { t: "list", items: [0, 1].map((x) => ({ name: `Stanza ${ROOM[x]}`, sub: inside(g, x).map((p) => nm(g, p)).join(", ") })) }] };
    if (g.phase === "TALK") {
      const bet: Block[] = role === "scommettitore" ? [...card, { t: "choose", k: "bet", prompt: D.bet ? `Hai detto: vincono i ${D.bet}. Puoi cambiare idea.` : "Chi vince?", options: [{ id: "rossi", label: "Rossi" }, { id: "blu", label: "Blu" }], confirm: "Scommetto" }] : card;
      const mine = D.want[me], left = Math.floor(inside(g, r).length / 2) + 1;
      return { title, cover: { label: "La tua carta", blocks: bet, hold: false }, blocks: [home, say(boss === me ? "Comandi tu. Alla fine del tempo scegli chi parte." : `Comanda ${nm(g, boss)}.`, "lg"), say("Parlate, mentite, fate vedere la carta a chi vi pare. A voce potete dire il falso, la carta no."), say(`Alla fine partono in ${hostages(g)} per stanza.`),
        { t: "choose", k: "boss", prompt: mine ? `Vuoi far comandare ${nm(g, mine)}. Servono ${left} voti.` : `Volete cambiare chi comanda? Servono ${left} voti uguali.`, options: opts(g, inside(g, r).filter((p) => p !== boss)), confirm: "Voto per questa persona" }] };
    }
    if (g.phase === "SEND") return { title, cover, blocks: boss === me && !D.send[r] ? [say("Chi mandi via?", "xl"), { t: "many", k: "send", prompt: `Scegli ${hostages(g)}. Tu resti.`, options: opts(g, inside(g, r).filter((p) => p !== me)), n: hostages(g), confirm: "Partono loro" }] : [home, say(boss === me ? "Hai scelto. Aspettiamo l'altra stanza." : `${nm(g, boss)} sceglie chi parte.`, "lg")] };
    return { title, cover, blocks: [say(D.moved.includes(me) ? `Vai nella stanza ${ROOM[r]}` : `Resti nella stanza ${ROOM[r]}`, "xl"), { t: "list", title: "Cambiano stanza", items: D.moved.map((p) => ({ name: nm(g, p), note: `va in ${ROOM[D.room[p]]}` })) }, ...ref(w, D.round === 2 ? "Scoprite le carte" : "Ci siamo tutti")] };
  },
};
