import type { Block, Ctx, G, Game } from "../types";
import { bump, endTeams, go, makeTeams, nm, no, say, scoreList, TEAM, teamList } from "../kit";

type D = { teams: string[][]; pts: number[]; queue: number[]; at: number; count: number[]; extra: boolean; giver: string; judge: string; card: any; skips: number; log: { w: string; v: number; cut?: boolean }[]; left: number; back: string };
const d = (g: G) => g.d as D;
const team = (g: G) => d(g).queue[d(g).at];

function setup(g: G, ctx: Ctx) {
  const teams = makeTeams(g, ctx), max = Math.max(...teams.map((t) => t.length)), turns = g.opts.short === "si" ? max : max * 2;
  g.d = { teams, pts: teams.map(() => 0), queue: Array.from({ length: turns * teams.length }, (_, i) => i % teams.length), at: 0, count: teams.map(() => 0), extra: false, giver: "", judge: "", card: null, skips: 3, log: [], left: 0, back: "" } satisfies D;
  go(g, "TEAMS", null, ctx);
}

function ready(g: G, ctx: Ctx) {
  const D = d(g);
  if (D.at >= D.queue.length) {
    const max = Math.max(...D.pts), top = D.pts.flatMap((n, i) => (n === max ? [i] : []));
    if (top.length === 1 || D.extra) return endTeams(g, D.teams, D.pts, ctx);
    D.extra = true;
    D.queue.push(...top);
  }
  const t = team(g), rival = D.teams[(t + 1) % D.teams.length];
  D.giver = D.teams[t][D.count[t] % D.teams[t].length];
  D.judge = rival[D.count[t] % rival.length];
  D.count[t]++;
  Object.assign(D, { skips: 3, log: [] });
  go(g, "READY", null, ctx);
}

function score(g: G, v: number) {
  const D = d(g);
  D.log.push({ w: D.card.word, v });
  D.pts[team(g)] += v;
}

const canCut = (g: G) => { const l = d(g).log.at(-1); return !!l && !l.cut && l.v !== 0; };

export const g13: Game = {
  id: "G13", modes: { one: true, many: false }, min: 4, max: 16,
  how: [
    "A squadre. Uno suggerisce, i compagni indovinano, un avversario controlla lo schermo con lui.",
    "In sessanta secondi fate indovinare più parole possibile, senza usare le cinque vietate.",
    "Vietati anche gesti, versi, rime, traduzioni e pezzi della parola. Indovinata vale 1, violazione toglie 1.",
    "Tre passi gratuiti a turno. Se non siete d'accordo su un punto, fermate il tempo e decidete a maggioranza.",
  ],
  options: [{ id: "short", label: "Durata", choices: [{ v: "no", label: "Completa" }, { v: "si", label: "Breve" }], def: "no" }],
  start: setup,
  act(g, _w, a, ctx) {
    const D = d(g);
    if (a.k === "cut" && (g.phase === "PLAY" || g.phase === "SUM") && canCut(g)) {
      D.back = g.phase;
      D.left = g.deadline ? (g.deadline - ctx.now) / 1000 : 0;
      return go(g, "DISPUTE", null, ctx);
    }
    switch (g.phase) {
      case "TEAMS":
        if (a.k === "mix") return setup(g, ctx);
        if (a.k !== "next") no();
        return ready(g, ctx);
      case "READY":
        if (a.k !== "next") no();
        D.card = ctx.draw("G13");
        return go(g, "PLAY", 60, ctx);
      case "PLAY":
        if (a.k === "ok") score(g, 1);
        else if (a.k === "bad") score(g, -1);
        else if (a.k === "pass" && D.skips > 0) { D.skips--; D.log.push({ w: D.card.word, v: 0 }); }
        else no("Passi finiti");
        D.card = ctx.draw("G13");
        return bump(g);
      case "LAST":
        if (a.k === "ok") score(g, 1);
        else if (a.k !== "none") no();
        return go(g, "SUM", null, ctx);
      case "DISPUTE": {
        const l = D.log.at(-1)!;
        if (!["undo", "keep"].includes(a.k)) no();
        l.cut = true;
        if (a.k === "undo") { D.pts[team(g)] -= l.v; l.v = 0; }
        return go(g, D.back, D.back === "PLAY" ? D.left : null, ctx);
      }
      case "SUM":
        if (a.k !== "next") no();
        D.at++;
        return ready(g, ctx);
      default: no();
    }
  },
  expire(g, ctx) { if (g.phase === "PLAY") go(g, "LAST", null, ctx); },
  view(g) {
    const D = d(g), name = TEAM[team(g)];
    const cut: Block[] = canCut(g) ? [{ t: "buttons", items: [{ label: `Contesta «${D.log.at(-1)!.w}»`, act: { k: "cut" } }] }] : [];
    const sign = (v: number) => (v > 0 ? "+1" : v < 0 ? "−1" : "0");
    switch (g.phase) {
      case "TEAMS": return { title: "Squadre", blocks: [teamList(g, D.teams), { t: "buttons", items: [{ label: "Cominciamo", act: { k: "next" }, main: true }, { label: "Rimescola", act: { k: "mix" } }] }] };
      case "READY": return { title: `Squadra ${name}`, blocks: [
        ...(D.extra ? [say("Parità: un turno di spareggio.", undefined, "warn")] : []),
        say(`Il telefono a ${nm(g, D.giver)}`, "xl"), say(`${nm(g, D.judge)} controlla lo schermo dalle sue spalle. I compagni non devono vederlo.`),
        { t: "buttons", items: [{ label: "Via", act: { k: "next" }, main: true }] }, scoreList(D.pts)] };
      case "PLAY": return { title: name, blocks: [
        { t: "card", title: D.card.word, body: "Non puoi dire:", list: D.card.no },
        { t: "buttons", items: [{ label: "Indovinata", act: { k: "ok" }, main: true }, { label: "Vietata", act: { k: "bad" } }, ...(D.skips ? [{ label: `Passo, ancora ${D.skips}`, act: { k: "pass" } }] : [])] }, ...cut] };
      case "LAST": return { title: "Tempo", blocks: [say(`«${D.card.word}»`, "xl"), say("La risposta giusta era già cominciata quando è scaduto il tempo?"), { t: "buttons", items: [{ label: "Sì, vale", act: { k: "ok" } }, { label: "No", act: { k: "none" }, main: true }] }] };
      case "DISPUTE": return { title: "Tempo fermo", blocks: [say(`«${D.log.at(-1)!.w}» vale ${sign(D.log.at(-1)!.v)}?`, "xl"), say("Decide la maggioranza dei presenti. In parità resta com'è."), { t: "buttons", items: [{ label: "Resta valido", act: { k: "keep" }, main: true }, { label: "Si annulla", act: { k: "undo" } }] }] };
      default: return { title: `Turno di ${name}`, blocks: [
        say(`Punti del turno: ${D.log.reduce((s, x) => s + x.v, 0)}`, "xl"), { t: "buttons", items: [{ label: "Avanti", act: { k: "next" }, main: true }] }, ...cut,
        ...(D.log.length ? [{ t: "list", title: "Le parole", items: D.log.map((x) => ({ name: x.w, note: sign(x.v), tone: x.v > 0 ? "ok" : x.v < 0 ? "bad" : undefined })) } as Block] : []), scoreList(D.pts)] };
    }
  },
};
