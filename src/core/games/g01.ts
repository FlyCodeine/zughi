import type { G, Game, Who, Ctx } from "../types";
import { ack, deal, dealView, end, go, isTable, needRef, nm, no, opts, ref, say, shuffle } from "../kit";

const ROLE = {
  killer: { title: "Killer", body: "Elimina i cittadini facendo l'occhiolino. Se il complice te lo ricambia, da quel momento può colpire anche lui." },
  complice: { title: "Complice", body: "Se il killer ti fa l'occhiolino non muori: ricambialo e da lì puoi colpire anche tu. Se il detective accusa te, vincete voi." },
  detective: { title: "Detective", body: "L'occhiolino non ti elimina. Quando sei sicuro interrompi tutti e accusa. Attento: se accusi il complice, vince il killer." },
  cittadino: { title: "Cittadino", body: "Se ricevi un occhiolino conta fino a cinque, di' che sei fuori e poi resta in silenzio." },
} as const;
type Role = keyof typeof ROLE;

const finish = (g: G, village: boolean, reason: string, ctx: Ctx) => {
  const win = (r: Role) => (village ? r === "detective" || r === "cittadino" : r === "killer" || r === "complice");
  const winners = g.players.filter((p) => win(g.d.roles[p]));
  end(g, {
    title: village ? "Vince il villaggio" : g.players.length > 4 ? "Vincono killer e complice" : "Vince il killer",
    reason, winners,
    points: Object.fromEntries(winners.map((p) => [p, 1])),
    reveal: g.players.map((p) => ({ name: nm(g, p), note: ROLE[g.d.roles[p] as Role].title, tone: ["killer", "complice"].includes(g.d.roles[p]) ? "bad" : undefined })),
  }, ctx);
};

export const g01: Game = {
  id: "G01", modes: { one: true, many: true }, min: 4, max: 20,
  how: [
    "Sedetevi in cerchio e guardatevi in faccia. Dopo le carte i telefoni spariscono.",
    "Il killer elimina facendo l'occhiolino. Chi lo riceve aspetta cinque secondi, dice che è fuori e tace.",
    "Se il killer lo fa al complice, il complice ricambia e da lì colpisce anche lui.",
    "Il detective accusa quando vuole. Killer trovato: vince il villaggio. Complice accusato: vince il killer.",
    "In quattro si gioca senza complice. Prima di iniziare scegliete un altro segno se qualcuno non riesce a fare l'occhiolino.",
  ],
  options: [{ id: "pub", label: "Detective dichiarato", help: "Tutti sanno chi è. Comodo alla prima partita.", choices: [{ v: "no", label: "No" }, { v: "si", label: "Sì" }], def: "no" }],
  start(g, ctx) {
    const p = shuffle(g.players, ctx);
    const deck: Role[] = ["killer", "detective", ...(p.length > 4 ? (["complice"] as Role[]) : [])];
    g.d = { roles: Object.fromEntries(p.map((id, i) => [id, deck[i] ?? "cittadino"])), tries: p.length >= 10 ? 2 : 1, out: [] };
    deal(g, ctx);
  },
  act(g, w, a, ctx) {
    if (g.phase === "DEAL") {
      if (a.k !== "ack") no();
      if (ack(g, w)) go(g, "CIRCLE", 900, ctx);
      return;
    }
    if (g.phase !== "CIRCLE" && g.phase !== "LAST") no();
    needRef(w);
    if (a.k === "wiped") return finish(g, false, "Tutti i cittadini sono fuori.", ctx);
    if (a.k !== "accuse" || !g.players.includes(a.v!) || g.d.out.includes(a.v)) no();
    const role: Role = g.d.roles[a.v!];
    if (role === "detective") no("Il detective non può accusare sé stesso", "SELF");
    if (role === "killer") return finish(g, true, `Il killer era ${nm(g, a.v!)}.`, ctx);
    if (role === "complice") return finish(g, false, `${nm(g, a.v!)} era il complice: la trappola ha funzionato.`, ctx);
    g.d.tries--;
    g.d.out.push(a.v);
    if (g.d.tries <= 0 || g.phase === "LAST") return finish(g, false, `${nm(g, a.v!)} era un cittadino e il detective ha finito i tentativi.`, ctx);
    if (g.players.every((p) => g.d.roles[p] !== "cittadino" || g.d.out.includes(p))) return finish(g, false, "Non ci sono più cittadini.", ctx);
    g.d.note = `${nm(g, a.v!)} era un cittadino ed esce. Resta un tentativo.`;
    const left = g.deadline;
    go(g, "CIRCLE", null, ctx);
    g.deadline = left;
  },
  expire(g, ctx) {
    if (g.phase === "CIRCLE") return go(g, "LAST", 30, ctx);
    if (g.phase === "LAST") finish(g, false, "Il detective non ha fatto l'ultima accusa in tempo.", ctx);
  },
  view(g, w: Who) {
    const role = g.d.roles[w.id] as Role | undefined;
    const secret = role ? [{ t: "card" as const, title: ROLE[role].title, body: ROLE[role].body }] : [];
    const det = g.players.find((p) => g.d.roles[p] === "detective")!;
    const pub = g.opts.pub === "si" ? [say(`Il detective è ${nm(g, det)}.`)] : [];
    if (g.phase === "DEAL") return dealView(g, w, secret, pub);
    return {
      title: g.phase === "LAST" ? "Ultima accusa" : "Il cerchio",
      blocks: [
        say(g.phase === "LAST" ? "Detective, trenta secondi: chi è il killer?" : "Via i telefoni. Guardatevi negli occhi.", "xl"),
        ...(g.d.note ? [say(g.d.note, undefined, "warn")] : []),
        ...pub,
        ...(w.ref || isTable(w)
          ? [
              say("Quando il detective accusa ad alta voce, segna qui chi ha accusato."),
              { t: "choose" as const, k: "accuse", prompt: "Il detective accusa", options: opts(g, g.players.filter((p) => !g.d.out.includes(p) && !(g.opts.pub === "si" && p === det))), confirm: "Rivela la carta" },
              ...ref(w, "Tutti i cittadini sono fuori", "wiped"),
            ]
          : [say("Chi conduce segna l'accusa quando il detective parla.")]),
      ],
      cover: role && !g.one ? { label: "Rivedi la tua carta", blocks: secret, hold: true } : undefined,
    };
  },
};
