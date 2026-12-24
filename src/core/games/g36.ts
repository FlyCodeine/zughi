import type { Block, Ctx, G, Game } from "../types";
import { end, go, needRef, nm, no, opts, pick, say } from "../kit";

type Mission = { text: string; at: number | null; wit: string | null; ok: boolean | null };
/** ask: in attesa del bersaglio. denied: il bersaglio nega, decide l'accusatore. open: serve un arbitro. */
type Claim = { id: number; by: string; to: string; text: string; at: number; st: "ask" | "denied" | "open" | "yes" | "no" | "void"; m: number; arb: string };
type D = { mis: Record<string, Mission[]>; acc: Claim[]; ui: Record<string, string>; seq: number };
const d = (g: G) => g.d as D;
const LV = ["facile", "medio", "difficile"], MAX = 3, GRACE = 60_000;

const give = (ctx: Ctx): Mission[] => [1, 2, 3].map((l) => ({ text: ctx.draw(`G36-${l}`).text, at: null, wit: null, ok: null }));
const used = (g: G, p: string) => d(g).acc.filter((c) => c.by === p && c.st !== "void").length;

/** Vale solo l'accusa arrivata durante l'esecuzione o entro un minuto dalla dichiarazione. */
const inTime = (c: Claim, m: Mission) => m.at === null || c.at <= m.at + GRACE;

function settle(g: G, c: Claim, m: number | null) {
  if (m === null) c.st = "no";
  else if (!inTime(c, d(g).mis[c.to][m])) c.st = "void";
  else { c.st = "yes"; c.m = m; }
}

/** Punteggio finale. Per ogni incarico conta solo la prima accusa corretta. */
export function tallyMissions(players: string[], mis: Record<string, Mission[]>, acc: Claim[]) {
  const pts: Record<string, number> = Object.fromEntries(players.map((p) => [p, 0])), caught: Record<string, string> = {};
  for (const c of [...acc].sort((a, b) => a.at - b.at || a.id - b.id)) {
    if (c.st === "no") pts[c.by]--;
    if (c.st !== "yes" || caught[`${c.to}.${c.m}`]) continue;
    caught[`${c.to}.${c.m}`] = c.by;
    pts[c.by]++;
  }
  for (const p of players) mis[p].forEach((m, i) => { if (m.at !== null && m.ok && !caught[`${p}.${i}`]) pts[p] += i + 1; });
  return { pts, caught };
}

function finish(g: G, ctx: Ctx) {
  const D = d(g), { pts, caught } = tallyMissions(g.players, D.mis, D.acc), max = Math.max(...Object.values(pts));
  const winners = g.players.filter((p) => pts[p] === max), rank = [...g.players].sort((a, b) => pts[b] - pts[a]);
  end(g, {
    title: `${winners.length > 1 ? "Vincono" : "Vince"} ${winners.map((p) => nm(g, p)).join(", ")}`, reason: `Con ${max} ${Math.abs(max) === 1 ? "punto" : "punti"}.`, winners, points: pts,
    reveal: rank.map((p) => ({ name: nm(g, p), note: String(pts[p]) })),
    log: rank.flatMap((p) => D.mis[p].map((m, i) => `${nm(g, p)}, ${LV[i]}: ${m.text} ${caught[`${p}.${i}`] ? `Scoperto da ${nm(g, caught[`${p}.${i}`])}.` : m.at !== null && m.ok ? "Riuscito." : m.at !== null ? "Non confermato." : "Non fatto."}`)),
  }, ctx);
}

function closing(g: G, ctx: Ctx) {
  d(g).ui = {};
  go(g, "CONFIRM", 120, ctx);
  afterConfirm(g, ctx);
}

const waiting = (g: G) => g.players.some((p) => d(g).mis[p].some((m) => m.at !== null && m.ok === null && m.wit !== null)) || d(g).acc.some((c) => c.st === "ask" || c.st === "denied");

function afterConfirm(g: G, ctx: Ctx, force = false) {
  const D = d(g);
  if (!force && waiting(g)) return;
  for (const c of D.acc) {
    if (c.st !== "ask" && c.st !== "denied" && c.st !== "open") continue;
    c.st = "open";
    const wits = D.mis[c.to].map((m) => m.wit), free = g.players.filter((p) => p !== c.by && p !== c.to && !wits.includes(p)), any = g.players.filter((p) => p !== c.by && p !== c.to);
    const pool = [free.filter(ctx.online), any.filter(ctx.online), any].find((l) => l.length)!;
    c.arb = pick(pool, ctx);
  }
  if (D.acc.some((c) => c.st === "open")) return go(g, "ARBITER", 120, ctx);
  finish(g, ctx);
}

export const g36: Game = {
  id: "G36", modes: { one: false, many: true }, min: 4, max: 99,
  how: [
    "Ognuno riceve tre incarichi segreti, da 1, 2 e 3 punti. Portateli a termine durante la serata senza farvi notare.",
    "Quando ne completi uno, segnalo e scegli un testimone: confermerà alla fine.",
    "Se sospetti qualcuno, descrivi cosa ha fatto. Se hai ragione prendi un punto e il suo incarico salta, se sbagli ne perdi uno.",
    "Il telefono può stare in tasca. Chi arriva tardi al tavolo gioca lo stesso.",
  ],
  options: [{ id: "h", label: "Durata", choices: [{ v: "1", label: "1 ora" }, { v: "2", label: "2 ore" }, { v: "3", label: "3 ore" }, { v: "4", label: "4 ore" }], def: "2" }],
  start(g, ctx) {
    g.d = { mis: Object.fromEntries(g.players.map((p) => [p, give(ctx)])), acc: [], ui: {}, seq: 0 } satisfies D;
    go(g, "RUN", Number(g.opts.h) * 3600, ctx);
  },
  join(g, id, ctx) {
    if (g.phase !== "RUN") return;
    g.players.push(id);
    d(g).mis[id] = give(ctx);
  },
  act(g, w, a, ctx) {
    const D = d(g), p = w.id, v = String(a.v ?? "");
    if (a.k === "close" && g.phase === "RUN") { needRef(w); return closing(g, ctx); }
    if (!g.players.includes(p)) no();
    const claim = () => D.acc.find((c) => String(c.id) === v.split(":")[0]) ?? no();
    const which = () => { const x = v.split(":")[1]; if (x !== "no" && !["0", "1", "2"].includes(x)) no(); return x === "no" ? null : Number(x); };
    if (g.phase === "ARBITER") {
      const c = claim() as Claim;
      if (a.k !== "judge" || c.st !== "open" || c.arb !== p) no();
      settle(g, c, which());
      if (!D.acc.some((x) => x.st === "open")) finish(g, ctx);
      return;
    }
    // Risposte alle accuse: valgono durante la serata e nella conferma finale.
    if (a.k === "admit") {
      const c = claim() as Claim, m = which();
      if (c.to !== p || c.st !== "ask") no();
      if (m === null) c.st = "denied"; else settle(g, c, m);
    } else if (a.k === "accept" || a.k === "contest") {
      const c = claim() as Claim;
      if (c.by !== p || c.st !== "denied") no();
      c.st = a.k === "accept" ? "no" : "open";
    } else if (g.phase === "CONFIRM") {
      const [who, i, yes] = v.split(":"), m = D.mis[who]?.[Number(i)];
      if (a.k !== "wit" || !m || m.wit !== p || m.at === null || m.ok !== null) return no();
      m.ok = yes === "si";
    } else {
      switch (a.k) {
        case "ui": if (v === "" || v === "acc" || (/^[012]$/.test(v) && D.mis[p][Number(v)].at === null)) D.ui[p] = v; else no(); return;
        case "done": {
          const m = /^[012]$/.test(D.ui[p] ?? "") ? D.mis[p][Number(D.ui[p])] : null;
          if (!m || m.at !== null || v === p || !g.players.includes(v)) return no("Scegli un testimone");
          Object.assign(m, { at: ctx.now, wit: v });
          D.ui[p] = "";
          return;
        }
        case "who": if (v === p || !g.players.includes(v) || used(g, p) >= MAX) no(); D.ui[p] = `acc:${v}`; return;
        case "sus": {
          const to = (D.ui[p] ?? "").split(":")[1], text = v.replace(/\s+/g, " ").trim().slice(0, 120);
          if (!to || !g.players.includes(to) || used(g, p) >= MAX) no("Hai finito le accuse");
          if (!text) no("Descrivi cosa ha fatto");
          D.acc.push({ id: ++D.seq, by: p, to, text, at: ctx.now, st: "ask", m: -1, arb: "" });
          D.ui[p] = "";
          return;
        }
        default: no();
      }
    }
    if (g.phase === "CONFIRM") afterConfirm(g, ctx);
  },
  expire(g, ctx) {
    if (g.phase === "RUN") return closing(g, ctx);
    if (g.phase === "CONFIRM") return afterConfirm(g, ctx, true);
    if (g.phase === "ARBITER") { for (const c of d(g).acc) if (c.st === "open") c.st = "void"; finish(g, ctx); }
  },
  leave(g, id, ctx) {
    const D = d(g);
    g.players = g.players.filter((p) => p !== id);
    delete D.mis[id];
    delete D.ui[id];
    D.acc = D.acc.filter((c) => c.by !== id && c.to !== id);
    for (const c of D.acc) if (c.arb === id && c.st === "open") c.st = "void";
    for (const p of g.players) {
      if (D.ui[p] === `acc:${id}`) D.ui[p] = "";
      for (const m of D.mis[p]) if (m.wit === id && m.ok === null) m.wit = null;
    }
    if (g.phase === "CONFIRM") afterConfirm(g, ctx);
    if (g.phase === "ARBITER" && !D.acc.some((c) => c.st === "open")) finish(g, ctx);
  },
  view(g, w, ctx) {
    const D = d(g), p = w.id, seat = g.players.includes(p), rest = true;
    if (!seat) return { title: "Missioni segrete", rest, blocks: [say(g.phase === "RUN" ? "Partita in corso." : "Stanno chiudendo i conti.", "lg")] };
    const mis = D.mis[p], ui = D.ui[p] ?? "";
    const cover = { label: "I tuoi incarichi", hold: true, blocks: [{ t: "list", items: mis.map((m, i) => ({ name: m.text, note: `${i + 1} ${i ? "punti" : "punto"}${m.at !== null ? ", fatto" : ""}` })) } as Block] };
    const asked: Block[] = g.phase === "ARBITER" ? [] : D.acc.filter((c) => c.to === p && c.st === "ask").slice(0, 1).flatMap((c) => [
      say(`Qualcuno ti ha scoperto? «${c.text}»`, "lg", "warn"), say("Se è uno dei tuoi incarichi, ammettilo."),
      { t: "buttons", items: [...mis.map((_, i) => ({ label: `Sì, quello ${LV[i]}`, act: { k: "admit", v: `${c.id}:${i}` } })), { label: "No, non c'entra", act: { k: "admit", v: `${c.id}:no` } }] } as Block]);
    const denied: Block[] = g.phase === "ARBITER" ? [] : D.acc.filter((c) => c.by === p && c.st === "denied").slice(0, 1).flatMap((c) => [
      say(`${nm(g, c.to)} dice che «${c.text}» non era un incarico.`, "lg", "warn"),
      { t: "buttons", items: [{ label: "Mi fido, perdo un punto", act: { k: "accept", v: String(c.id) } }, { label: "Chiedo un arbitro alla fine", act: { k: "contest", v: String(c.id) } }] } as Block]);
    if (g.phase === "CONFIRM") {
      const todo = g.players.flatMap((x) => D.mis[x].map((m, i) => ({ x, m, i }))).filter((t) => t.m.wit === p && t.m.at !== null && t.m.ok === null).slice(0, 1);
      const conf = todo.flatMap(({ x, m, i }) => [say(`${nm(g, x)} dice: «${m.text}»`, "xl"), say("Sei testimone. L'hai visto succedere?"),
        { t: "buttons", items: [{ label: "Sì, confermo", act: { k: "wit", v: `${x}:${i}:si` }, main: true }, { label: "No", act: { k: "wit", v: `${x}:${i}:no` } }] } as Block]);
      const all = [...conf, ...asked, ...denied];
      return { title: "Ultime conferme", rest, cover, blocks: all.length ? all : [say("Per te è tutto. Aspettiamo gli altri.", "lg", "ok")] };
    }
    if (g.phase === "ARBITER") {
      const c = D.acc.find((x) => x.st === "open" && x.arb === p);
      return { title: "Arbitraggio", rest, blocks: !c ? [say("Gli arbitri stanno decidendo le accuse contestate.", "lg")] : [
        say(`Accusa a ${nm(g, c.to)}: «${c.text}»`, "xl"), say("A quale incarico corrisponde?"),
        { t: "choose", k: "judge", prompt: "Decidi tu, senza parlarne", options: [...D.mis[c.to].map((m, i) => ({ id: `${c.id}:${i}`, label: m.text })), { id: `${c.id}:no`, label: "A nessuno" }], confirm: "Decidi" }] };
    }
    const others = opts(g, g.players.filter((x) => x !== p)), backBtn: Block = { t: "buttons", items: [{ label: "Indietro", act: { k: "ui", v: "" } }] };
    if (/^[012]$/.test(ui)) return { title: "Incarico fatto", rest, blocks: [{ t: "choose", k: "done", prompt: `Chi ha visto quello ${LV[Number(ui)]}?`, options: others, confirm: "È il mio testimone" }, backBtn] };
    if (ui === "acc") return { title: "Accusa", rest, blocks: [{ t: "choose", k: "who", prompt: "Chi stai tenendo d'occhio?", options: others, confirm: "Avanti" }, backBtn] };
    if (ui.startsWith("acc:")) return { title: "Accusa", rest, blocks: [{ t: "input", k: "sus", label: `Cosa ha fatto ${nm(g, ui.slice(4))}?`, confirm: "Manda l'accusa", max: 120, help: "Descrivi il comportamento che ti è sembrato un incarico." }, backBtn] };
    const left = MAX - used(g, p), open = mis.flatMap((m, i) => (m.at === null && !D.acc.some((c) => c.to === p && c.st === "yes" && c.m === i) ? [i] : []));
    const right = D.acc.filter((c) => c.by === p && c.st === "yes").length, lost = mis.flatMap((_, i) => (D.acc.some((c) => c.to === p && c.st === "yes" && c.m === i) ? [LV[i]] : []));
    return { title: "Missioni segrete", rest, cover, blocks: [
      ...asked, ...denied,
      say(`Si gioca fino alle ${new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }).format(g.deadline ?? ctx.now)}.`, "lg"),
      say("Puoi mettere il telefono in tasca: riaprilo quando completi un incarico o sospetti qualcuno."),
      ...(lost.length ? [say(`Ti hanno scoperto: incarico ${lost.join(" e ")}.`, undefined, "bad")] : []),
      ...(right ? [say(`Accuse giuste: ${right}.`, undefined, "ok")] : []),
      ...(open.length ? [{ t: "buttons", items: open.map((i) => ({ label: `Fatto quello ${LV[i]}`, act: { k: "ui", v: String(i) }, main: true })) } as Block] : []),
      ...(left > 0 ? [{ t: "buttons", items: [{ label: `Accusa qualcuno, ancora ${left}`, act: { k: "ui", v: "acc" } }] } as Block] : []),
      ...(w.ref ? [{ t: "buttons", items: [{ label: "Chiudi la partita", act: { k: "close" }, ask: "Passare alle conferme finali?" }] } as Block] : [])] };
  },
};
