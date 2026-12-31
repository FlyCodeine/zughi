import { GAMES } from "../src/core/games";
import * as T from "../src/core/table";
import type { Act, Block, View } from "../src/core/types";

export function seeded(seed: number) {
  let s = seed >>> 0;
  return (max: number) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % max;
  };
}

export function table(n: number, one = false) {
  const t = T.newTable("LUNA", one);
  for (let i = 0; i < n; i++) T.addSeat(t, `Gio${i + 1}`, i);
  return t;
}

/** Tutte le mosse che l'interfaccia offre a chi vede questa vista. */
export function moves(v: View, rnd: (n: number) => number): Act[] {
  const out: Act[] = [];
  const scan = (b: Block) => {
    if (b.t === "choose" && !b.decoy) { b.options.forEach((o) => out.push({ k: b.k, v: o.id })); if (b.pass) out.push({ k: b.k, v: b.pass }); }
    if (b.t === "buttons") b.items.forEach((i) => !["again", "lobby", "test-sound", "optout", "skip", "swap", "stop", "retry"].includes(i.act.k) && out.push(i.act));
    if (b.t === "grid" && b.k) b.words.forEach((_, i) => out.push({ k: b.k!, v: String(i) }));
    if (b.t === "draw" && b.ink !== undefined) { out.push({ k: b.k, v: "000A9V0A" }); return; }
    if (b.t === "dial" && b.k) out.push({ k: b.k, v: String(rnd(101)) });
    if (b.t === "bid") b.min.forEach((q, f) => { if (q) for (let i = 0; i < 3; i++) out.push({ k: b.k, v: `${Math.min(b.max, q + (i && rnd(3)))},${f}` }); });
    if (b.t === "draw") out.push({ k: b.k, v: `0${rnd(3)}` + Array.from({ length: 2 + rnd(30) }, () => "0A9").join(".00").replace(/\.00/g, "") });
    if (b.t === "compose") out.push({ k: b.k, v: [...new Set(Array.from({ length: 1 + rnd(8) }, () => rnd(b.words.length)))].join() });
    if (b.t === "many") { const l = b.options.map((o) => o.id); out.push({ k: b.k, v: Array.from({ length: b.n }, () => l.splice(rnd(l.length), 1)[0]).join() }); }
    if (b.t === "board" && b.k) b.cells.forEach((c, i) => c.open || out.push({ k: b.k!, v: String(i) }));
    if (b.t === "input" && b.num) out.push({ k: b.k, v: String(100 + rnd(900)) });
    else if (b.t === "input" && b.k === "ice") out.push({ k: b.k, v: Array.from({ length: 6 }, () => "parola" + "abcdefghilmnopqrstuvz"[rnd(20)]).join(" ") });
    else if (b.t === "input") out.push({ k: b.k, v: "parola" + "abcdefghilmnopqrstuvz"[rnd(20)] + "abcdefghilmnopqrstuvz"[rnd(20)] });
  };
  v.blocks.forEach(scan);
  v.cover?.blocks.forEach(scan);
  return out;
}

export type Watch = (t: T.Table, now: number) => void;

/** Gioca a caso fino alla fine. `lazy` è la probabilità su 10 che qualcuno non risponda. */
export function play(t: T.Table, gid: string, opts: Record<string, string>, seed: number, lazy = 1, watch?: Watch) {
  const rnd = seeded(seed);
  let now = 1_000_000;
  const ctx = () => T.makeCtx(t, now, rnd);
  T.startGame(t, gid, opts, ctx());
  for (let step = 0; step < 4000; step++) {
    const g = t.g!;
    watch?.(t, now);
    if (g.phase === "END") return { steps: step, now, g };
    const who = t.one ? [T.viewFor(t, "table", now)!.pass ?? "table"] : g.players;
    const before = `${g.mid}.${g.pn}`;
    for (const id of who) {
      if (`${t.g!.mid}.${t.g!.pn}` !== before || t.g!.phase === "END") break;
      const v = T.viewFor(t, id, now)!;
      if (g.phase !== "DEAL" && !t.one && rnd(10) < lazy) continue;
      const m = moves(v, rnd);
      if (!m.length) continue;
      now += t.one ? 900 : 100;
      try { T.act(t, id, v.phaseId, m[rnd(m.length)], ctx()); }
      catch (e: any) { if (!["DUPLICATE_CLUE", "EXPIRED", "SELF", "BAD_CODE"].includes(e.code)) throw e; }
    }
    if (`${t.g!.mid}.${t.g!.pn}` === before && t.g!.deadline !== null) {
      now = Math.max(now, t.g!.deadline);
      T.tick(t, ctx());
    }
  }
  throw new Error(`${gid} non finisce: fase ${t.g!.phase}`);
}

export { GAMES };
