import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, ref, say, shuffle } from "../kit";
import { allDone, waiting } from "../testi";

const TRUE = 3, FALSE = 5;
type Side = "acc" | "dif";
type D = { cause: number; charge: string; imp: string; acc: string; dif: string; jobs: Record<string, number>; words: Record<Side, string[]>; pool: Record<Side, string[]>; votes: Record<string, string>; hunch: Record<string, Partial<Record<Side, string>>>; said: Record<Side, boolean[]>; pts: Record<string, number>; guilty: boolean; gain: Record<string, number>; log: string[] };
const d = (g: G) => g.d as D;
const SIDES: Side[] = ["acc", "dif"], LAWYER = { acc: "l'accusa", dif: "la difesa" };
const jury = (g: G) => g.players.filter((p) => ![d(g).imp, d(g).acc, d(g).dif].includes(p));
/** Condanna solo con la maggioranza assoluta della giuria. */
export const convict = (yes: number, jurors: number) => yes * 2 > jurors;
/** Una parola è smascherata se l'ha indicata almeno metà della giuria. */
export const caught = (hits: number, jurors: number) => hits > 0 && hits * 2 >= jurors;
const hits = (g: G, s: Side, x: string) => jury(g).filter((p) => d(g).hunch[p]?.[s] === x).length;
const SPEECH: Record<string, { sec: number; next: string }> = { CASE: { sec: 0, next: "ACC" }, ACC: { sec: 75, next: "DIF" }, DIF: { sec: 75, next: "IMP" }, IMP: { sec: 40, next: "ASK" }, ASK: { sec: 90, next: "JURY" }, JURY: { sec: 90, next: "CHECK" }, CHECK: { sec: 0, next: "SHOW" } };

function open(g: G, ctx: Ctx) {
  const D = d(g), order = shuffle(g.players, ctx).sort((a, b) => D.jobs[a] - D.jobs[b]), w = Array.from({ length: 2 * (TRUE + FALSE) }, () => ctx.draw("G39-2").text);
  [D.imp, D.acc, D.dif] = shuffle(order.slice(0, 3), ctx);
  [D.imp, D.acc, D.dif].forEach((p) => D.jobs[p]++);
  const half = { acc: w.slice(0, TRUE + FALSE), dif: w.slice(TRUE + FALSE) };
  Object.assign(D, { cause: D.cause + 1, charge: ctx.draw("G39-1").text, words: { acc: half.acc.slice(0, TRUE), dif: half.dif.slice(0, TRUE) }, pool: { acc: shuffle(half.acc, ctx), dif: shuffle(half.dif, ctx) }, votes: {}, hunch: {}, said: { acc: Array(TRUE).fill(true), dif: Array(TRUE).fill(true) }, gain: {} });
  go(g, "CASE", null, ctx);
}
function step(g: G, ctx: Ctx) { const n = SPEECH[g.phase].next; if (n === "SHOW") return judge(g, ctx); go(g, n, SPEECH[n].sec || null, ctx); }
const add = (D: D, p: string, n: number) => { if (n && p in D.pts) { D.pts[p] += n; D.gain[p] = (D.gain[p] ?? 0) + n; } };
function judge(g: G, ctx: Ctx) {
  const D = d(g), J = jury(g);
  D.guilty = convict(J.filter((p) => D.votes[p] === "si").length, J.length);
  add(D, D.guilty ? D.acc : D.dif, 3);
  if (!D.guilty) add(D, D.imp, 1);
  for (const s of SIDES) D.words[s].forEach((x, i) => { if (D.said[s][i] && !caught(hits(g, s, x), J.length)) add(D, D[s], 1); });
  for (const p of J) for (const s of SIDES) if (D.words[s].includes(D.hunch[p]?.[s] ?? "")) add(D, p, 1);
  D.log.push(`${nm(g, D.imp)} ${D.charge}: ${D.guilty ? "colpevole" : "assolto"}`);
  go(g, "SHOW", null, ctx);
}
function finish(g: G, ctx: Ctx) {
  const D = d(g), top = Math.max(...g.players.map((p) => D.pts[p])), win = top ? g.players.filter((p) => D.pts[p] === top) : [];
  end(g, { title: win.length ? `${win.length > 1 ? "Vincono" : "Vince"} ${win.map((p) => nm(g, p)).join(", ")}` : "Il tribunale chiude", reason: `La giustizia ha fatto il suo corso, più o meno.${top ? ` Punti: ${top}.` : ""}`, winners: win, points: Object.fromEntries(win.map((p) => [p, 1])), reveal: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: String(D.pts[p]) })), log: D.log }, ctx);
}
const onward = (g: G, ctx: Ctx) => (d(g).cause < Number(g.opts.n) ? open(g, ctx) : finish(g, ctx));
const complete = (g: G, p: string) => !!d(g).votes[p] && SIDES.every((s) => d(g).hunch[p]?.[s]);

export const g39: Game = {
  id: "G39", modes: { one: false, many: true }, min: 4, max: 20,
  how: [
    "Uno di voi è accusato di qualcosa di ridicolo. Altri due fanno gli avvocati, il resto è la giuria.",
    "Accusa e difesa parlano poco più di un minuto a testa. Poi l'imputato si difende e la giuria fa due domande.",
    "Ogni avvocato ha tre parole segrete da infilare nell'arringa senza farsi scoprire.",
    "La giuria vota e prova a indovinare le parole. Poi i ruoli cambiano.",
  ],
  options: [
    { id: "n", label: "Cause", choices: [{ v: "1", label: "Una" }, { v: "3", label: "Tre" }, { v: "5", label: "Cinque" }], def: "3" },
    { id: "voce", label: "Usciere", choices: [{ v: "tel", label: "Parla il telefono" }, { v: "noi", label: "In silenzio" }], def: "tel", help: "Il telefono di chi conduce legge l'accusa e dà la parola." },
  ],
  start(g, ctx) {
    const all = <T>(v: T) => Object.fromEntries(g.players.map((p) => [p, v]));
    g.d = { cause: 0, charge: "", imp: "", acc: "", dif: "", jobs: all(0), words: { acc: [], dif: [] }, pool: { acc: [], dif: [] }, votes: {}, hunch: {}, said: { acc: [], dif: [] }, pts: all(0), guilty: false, gain: {}, log: [] } satisfies D;
    open(g, ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), J = jury(g);
    if (g.phase === "JURY") {
      if (!J.includes(w.id)) no("Decide la giuria");
      if (a.k === "verdict" && !D.votes[w.id] && ["si", "no"].includes(a.v!)) D.votes[w.id] = a.v!;
      else {
        const s = SIDES.find((x) => a.k === x), h = (D.hunch[w.id] ??= {});
        if (!D.votes[w.id] || !s || h[s] || !D.pool[s].includes(a.v!)) no("Hai già risposto", "ALREADY");
        h[s!] = a.v!;
      }
      if (J.every((p) => complete(g, p))) step(g, ctx);
      return;
    }
    if (g.phase === "CHECK" && a.k === "flip") {
      if (!w.ref && !J.includes(w.id)) no("Decide la giuria");
      const [s, i] = (a.v ?? "").split("-") as [Side, string];
      if (!SIDES.includes(s) || D.said[s][Number(i)] === undefined) no();
      D.said[s][Number(i)] = !D.said[s][Number(i)];
      return;
    }
    if (a.k !== "next") no();
    needRef(w);
    if (g.phase === "SHOW") return onward(g, ctx);
    step(g, ctx);
  },
  expire(g, ctx) { if (SPEECH[g.phase]) step(g, ctx); },
  leave(g, id, ctx) {
    const D = d(g), role = [D.imp, D.acc, D.dif].includes(id);
    g.players = g.players.filter((p) => p !== id);
    delete D.pts[id]; delete D.jobs[id];
    if (g.phase === "SHOW") return;
    // Senza uno dei tre protagonisti la causa ricomincia con altri.
    if (role || !jury(g).length) { D.cause--; return open(g, ctx); }
    if (g.phase === "JURY" && allDone(g, (p) => !jury(g).includes(p) || complete(g, p))) step(g, ctx);
  },
  voice(g) {
    const D = d(g);
    if (g.opts.voce !== "tel") return;
    switch (g.phase) {
      case "CASE": return `Entra la corte. ${nm(g, D.imp)} ${D.charge}.`;
      case "ACC": return `Parola all'accusa: ${nm(g, D.acc)}.`;
      case "DIF": return `Parola alla difesa: ${nm(g, D.dif)}.`;
      case "IMP": return `Imputato, ha qualcosa da dire?`;
      case "ASK": return "La giuria può fare due domande.";
      case "JURY": return "La giuria si ritira.";
      case "SHOW": return D.guilty ? "Colpevole!" : "Assolto!";
    }
  },
  view(g, w) {
    const D = d(g), J = jury(g), title = Number(g.opts.n) > 1 ? `Causa ${D.cause} di ${g.opts.n}` : "Il tribunale", side = SIDES.find((s) => D[s] === w.id);
    const cover = side && ["CASE", "ACC", "DIF"].includes(g.phase) ? { label: "Le tue tre parole", hold: true, blocks: [{ t: "card", label: "Infilale nell'arringa", title: D.words[side].join(", "), body: "Nascondile bene: la giuria proverà a indovinarle." } as Block] } : undefined;
    const charge = say(`${nm(g, D.imp)} ${D.charge}.`, "lg");
    switch (g.phase) {
      case "CASE": return { title, cover, blocks: [say(`${nm(g, D.imp)} ${D.charge}`, "xl"), ...(w.id === D.imp ? [say("Sei tu l'imputato. Preparati una faccia innocente.")] : side ? [say(`Tu sei ${LAWYER[side]}. Guarda le tue parole e prepara l'arringa.`)] : [say("Sei nella giuria. Ascolta bene.")]), { t: "list", items: [{ name: nm(g, D.imp), note: "Imputato" }, { name: nm(g, D.acc), note: "Accusa" }, { name: nm(g, D.dif), note: "Difesa" }, { name: J.map((p) => nm(g, p)).join(", "), note: "Giuria" }] }, ...ref(w, "Entra la corte")] };
      case "ACC": case "DIF": {
        const s: Side = g.phase === "ACC" ? "acc" : "dif";
        return { title, cover: side === s ? cover : undefined, blocks: [say(D[s] === w.id ? "Parola a te" : `Parla ${LAWYER[s]}: ${nm(g, D[s])}`, "xl"), charge, ...(side === s ? [say("Inventa prove, testimoni, precedenti. E infila le tue parole.")] : J.includes(w.id) ? [say("Fai caso alle parole fuori posto.")] : []), ...ref(w, "Ha finito")] };
      }
      case "IMP": return { title, blocks: [say(D.imp === w.id ? "Difenditi" : `Parla l'imputato: ${nm(g, D.imp)}`, "xl"), charge, ...ref(w, "Ha finito")] };
      case "ASK": return { title, blocks: [say("Due domande della giuria", "xl"), charge, say("La giuria può chiedere all'imputato o agli avvocati."), ...ref(w, "La giuria si ritira")] };
      case "JURY": {
        const wait = waiting(g, J.filter((p) => !complete(g, p)));
        if (!J.includes(w.id) || complete(g, w.id)) return { title, blocks: [say(J.includes(w.id) ? "Hai deciso." : "La giuria sta decidendo", "xl"), ...wait] };
        if (!D.votes[w.id]) return { title, blocks: [charge, { t: "choose", k: "verdict", prompt: "Il tuo verdetto", options: [{ id: "si", label: "Colpevole" }, { id: "no", label: "Innocente" }], confirm: "Ho deciso" }] };
        const s = SIDES.find((x) => !D.hunch[w.id]?.[x])!;
        return { title, blocks: [{ t: "choose", k: s, prompt: `Quale parola doveva dire ${LAWYER[s]}, ${nm(g, D[s])}?`, options: D.pool[s].map((x) => ({ id: x, label: x })), confirm: "Questa" }] };
      }
      case "CHECK": {
        const can = w.ref || J.includes(w.id);
        return { title, blocks: [say("Le parole segrete", "xl"), say(can ? "Un avvocato ne ha dimenticata una? Toccala per segnarla come non detta." : "La giuria controlla se le avete dette davvero."),
          ...SIDES.flatMap((s) => [say(`${nm(g, D[s])}, ${LAWYER[s]}`, "lg"), can ? { t: "buttons", items: D.words[s].map((x, i) => ({ label: `${x}: ${D.said[s][i] ? "detta" : "NON detta"}`, act: { k: "flip", v: `${s}-${i}` } })) } as Block : { t: "list", items: D.words[s].map((x, i) => ({ name: x, note: D.said[s][i] ? "detta" : "non detta" })) } as Block]), ...ref(w, "Sentiamo il verdetto")] };
      }
    }
    const yes = J.filter((p) => D.votes[p] === "si").length;
    return { title, blocks: [say(D.guilty ? "Colpevole" : "Assolto", "xl"), charge, say(`${yes} per la condanna su ${J.length}.`), ...ref(w, D.cause < Number(g.opts.n) ? "Prossima causa" : "Chi ha vinto?"),
      ...SIDES.map((s) => ({ t: "list", title: `${nm(g, D[s])}, ${LAWYER[s]}`, items: D.words[s].map((x, i) => { const c = caught(hits(g, s, x), J.length); return { name: x, note: !D.said[s][i] ? "non detta" : c ? "smascherata" : "+1", tone: !D.said[s][i] || c ? "bad" : undefined }; }) }) as Block),
      { t: "list", title: "Punti", items: [...g.players].sort((a, b) => D.pts[b] - D.pts[a]).map((p) => ({ name: nm(g, p), note: `${D.pts[p]}${D.gain[p] ? ` (+${D.gain[p]})` : ""}` })) }] };
  },
};
