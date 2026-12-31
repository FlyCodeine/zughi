import { describe, expect, it } from "vitest";
import { seconda } from "../src/content/seconda";
import { near, norm } from "../src/core/kit";
import { deck08, judge } from "../src/core/games/g08";
import { herd, shear } from "../src/core/games/g28";
import { tallyMissions } from "../src/core/games/g36";
import * as T from "../src/core/table";
import type { Act } from "../src/core/types";
import { play, seeded, table } from "./bot";

const of = (g: string) => (seconda as any[]).filter((c) => c.game === g);
/** Un tavolo pilotato a mano. */
function hand(n: number, gid: string, opts = {}, one = false, seed = 7) {
  const t = table(n, one), h = { now: 1000, t, g: () => t.g!, ctx: () => T.makeCtx(t, h.now, rnd),
    act: (id: string, k: string, v?: string) => { h.now += 10; T.act(t, id, `${t.g!.mid}.${t.g!.pn}`, { k, v } as Act, h.ctx()); },
    time: () => { h.now = t.g!.deadline!; T.tick(t, h.ctx()); },
    text: (id: string) => JSON.stringify(T.viewFor(t, id, h.now)) };
  const rnd = seeded(seed);
  T.startGame(t, gid, opts, h.ctx());
  return h;
}
const ackAll = (h: ReturnType<typeof hand>) => h.g().players.forEach((p) => h.act(p, "ack"));

describe("mazzi della seconda ondata", () => {
  it("identificativi unici e quantità", () => {
    expect(new Set(seconda.map((c) => c.id)).size).toBe(seconda.length);
    expect(of("G04").length).toBeGreaterThanOrEqual(50);
    expect(of("G05")).toHaveLength(30);
    expect(of("G13").length).toBeGreaterThanOrEqual(100);
    expect(of("G15").length).toBeGreaterThanOrEqual(120);
  });
  it("luoghi con otto mestieri diversi", () => { for (const c of of("G05")) expect(new Set(c.jobs).size, c.place).toBe(8); });
  it("parole vietate: cinque diverse, mai pezzi della soluzione", () => {
    expect(new Set(of("G13").map((c) => norm(c.word))).size).toBe(of("G13").length);
    for (const c of of("G13")) {
      expect(new Set(c.no.map(norm)).size, c.word).toBe(5);
      for (const x of c.no) expect(norm(c.word).split(" ").includes(norm(x)), `${c.word}/${x}`).toBe(false);
    }
  });
  it("biglietti, coppie e domande senza doppioni", () => {
    for (const g of ["G15", "G28", "G36-1", "G36-2", "G36-3"]) { const w = of(g).map((c) => norm(c.word ?? c.text)); expect(new Set(w).size, g).toBe(w.length); }
    for (const c of [...of("G04"), ...of("G07")]) { expect(c.a && c.b, c.id).toBeTruthy(); expect(near(c.a, c.b), c.id).toBe(false); }
    for (const c of of("G07")) expect([c.a.endsWith("?"), c.b.endsWith("?")], c.id).toEqual([true, true]);
  });
  it("confronto fra risposte", () => {
    expect([near("Il Traghetto", "traghetto"), near("traghetot", "traghetto", 2), near("traghett", "traghetto"), near("mare", "mari"), near("crociera", "traghetto")]).toEqual([true, true, true, false, false]);
  });
});

describe("segreti della seconda ondata", () => {
  it("Infiltrato: nessuno sa di avere la parola diversa", () => {
    for (let s = 0; s < 30; s++) play(table(9), "G04", {}, s, 2, (t, now) => {
      const g = t.g!, D = g.d;
      if (g.phase === "END") return;
      for (const p of [...g.players, "x"]) {
        const v = JSON.stringify(T.viewFor(t, p, now));
        if (D.roles[p] !== "civ") expect(v).not.toContain(`"title":"${D.civ}"`);
        if (D.roles[p] !== "inf") expect(v).not.toContain(`"title":"${D.inf}"`);
        if (D.roles[p] === "inf") expect(JSON.stringify(T.viewFor(t, p, now)!.cover ?? "")).not.toMatch(/infiltrato/i);
      }
    });
  });
  it("Luogo: la spia vede l'elenco ma non quale sia, e da fuori il pannello è uguale", () => {
    for (let s = 0; s < 30; s++) play(table(6), "G05", {}, s, 2, (t, now) => {
      const g = t.g!;
      if (g.phase === "END") return;
      expect(JSON.stringify(T.viewFor(t, g.d.spy, now))).not.toContain(`"title":"${g.d.place}"`);
      expect(new Set(g.players.map((p) => T.viewFor(t, p, now)!.cover?.label)).size).toBe(1);
    });
  });
  it("Domanda sbagliata: prima della discussione nessuno vede la domanda altrui", () => {
    const h = hand(6, "G07"), D = h.g().d;
    for (const p of h.g().players) expect(h.text(p)).not.toContain(D.imp.includes(p) ? D.q : D.bad);
    h.g().players.forEach((p, i) => h.act(p, "ans", `r${i}`));
    expect(h.g().phase).toBe("SHOW");
    for (const p of D.imp) expect(h.text(p)).not.toContain(D.q);
  });
  it("Notte di scambi: chi ha cambiato carta senza saperlo non riceve avvisi", () => {
    for (let s = 0; s < 40; s++) play(table(8), "G08", {}, s, 1, (t, now) => {
      const g = t.g!, D = g.d;
      if (["END", "DEAL", "DOWN"].includes(g.phase)) return;
      for (const p of g.players) if (D.init[p] === "contadino") expect(JSON.stringify(T.viewFor(t, p, now)!.cover)).not.toMatch(/adesso|Hai preso|"Lupo"/);
      if (g.phase === "SLOT") expect(new Set(g.players.map((p) => { const v = T.viewFor(t, p, now)!; return JSON.stringify([v.title, v.blocks, v.cover!.label]); })).size).toBe(1);
    });
  });
  it("Bigliettini: vede la carta solo chi suggerisce", () => {
    play(table(8), "G15", { deck: "auto", size: "24" }, 3, 1, (t, now) => {
      const g = t.g!;
      if (g.phase !== "PLAY") return;
      const w = g.d.cards[g.d.pile[0]];
      for (const p of g.players) expect(JSON.stringify(T.viewFor(t, p, now)).includes(`"title":"${w}"`)).toBe(p === g.d.giver);
    });
  });
  it("Missioni: nessuno vede gli incarichi altrui durante la serata", () => {
    const h = hand(5, "G36");
    for (const p of h.g().players) for (const q of h.g().players) for (const m of h.g().d.mis[q]) expect(h.text(p).includes(JSON.stringify(m.text).slice(1, -1))).toBe(p === q);
  });
});

describe("regole della seconda ondata", () => {
  it("Infiltrato: chi dice la propria parola esce, l'uomo in bianco può rubare la vittoria", () => {
    const h = hand(6, "G04");
    ackAll(h);
    const D = h.g().d, blank = Object.keys(D.roles).find((p) => D.roles[p] === "blank")!;
    expect(D.order[0]).not.toBe(blank);
    while (D.order[D.turn] !== blank) h.act(D.order[D.turn], "next");
    h.act(blank, "said");
    expect(h.g().phase).toBe("GUESS");
    h.act(blank, "guess", D.civ.toUpperCase());
    expect(h.g().result!.winners).toEqual([blank]);
  });
  it("Infiltrato in 4: niente uomo in bianco, due voti nulli danno pareggio", () => {
    const h = hand(4, "G04");
    ackAll(h);
    expect(Object.values(h.g().d.roles).sort()).toEqual(["civ", "civ", "civ", "inf"]);
    for (let i = 0; i < 60 && h.g().phase !== "END"; i++) h.time();
    expect(h.g().result!.title).toBe("Pareggio");
  });
  it("Luogo: il tempo congelato riprende, l'accusa è una sola, la condanna è unanime", () => {
    const h = hand(5, "G05");
    ackAll(h);
    const spy = h.g().d.spy, [a, b, ...rest] = h.g().players.filter((p) => p !== spy);
    h.now += 60_000;
    h.act(a, "accuse", spy);
    const left = h.g().d.left;
    h.act(b, "ok", "no");
    expect(h.g().phase).toBe("TALK");
    expect(Math.abs((h.g().deadline! - h.now) / 1000 - left)).toBeLessThan(1);
    expect(() => h.act(a, "accuse", b)).toThrow();
    h.act(b, "accuse", spy);
    for (const p of [a, ...rest]) h.act(p, "ok", "si");
    expect(h.g().result!.winners).not.toContain(spy);
  });
  it("Luogo: la spia dichiara, gli altri no", () => {
    const h = hand(5, "G05"), D = h.g().d;
    ackAll(h);
    expect(() => h.act(h.g().players.find((p) => p !== D.spy)!, "place", D.place)).toThrow();
    h.act(D.spy, "place", D.place);
    expect(h.g().result!.winners).toEqual([D.spy]);
  });
  it("Domanda sbagliata: se manca l'impostore si riparte, dopo due volte si annulla", () => {
    const h = hand(6, "G07"), first = h.g().d.q;
    h.g().players.filter((p) => !h.g().d.imp.includes(p)).forEach((p) => h.act(p, "ans", "x"));
    h.time();
    expect([h.g().phase, h.g().d.tries]).toEqual(["WRITE", 1]);
    expect(h.g().d.q).not.toBe(first);
    h.time();
    expect(h.g().result!.void).toBe(true);
  });
  it("Domanda sbagliata: con due impostori servono entrambi e il primo resta elettore", () => {
    const h = hand(8, "G07", { imp: "2" }), [x, y] = h.g().d.imp;
    h.g().players.forEach((p) => h.act(p, "ans", "x"));
    h.time(); h.act("p1", "next");
    const all = (v: string) => h.g().players.forEach((p) => h.g().phase === "VOTE" && h.act(p, "vote", p === v ? "none" : v));
    all(x);
    expect(h.g().phase).toBe("VOTE");
    expect(h.text(x)).toContain('"k":"vote"');
    expect(h.g().vote!.cands).not.toContain(x);
    all(y);
    expect(h.g().result!.title).toBe("Vince il gruppo");
  });
  it("Notte di scambi: «Ho fatto» fa ripartire la voce, ma aspetta tutti i chiamati", () => {
    let early = 0, absent = new Set<number>();
    for (let s = 0; s < 60; s++) {
      const t = table(6), rnd = seeded(s); let now = 1000;
      const ctx = () => T.makeCtx(t, now, rnd), phase = () => `${t.g!.mid}.${t.g!.pn}`;
      T.startGame(t, "G08", {}, ctx());
      for (const p of t.g!.players) T.act(t, p, phase(), { k: "ack" }, ctx());
      while (["DOWN", "SLOT"].includes(t.g!.phase)) {
        const g = t.g!, D = g.d;
        if (g.phase === "SLOT") {
          const role = D.slots[D.at], called = g.players.filter((p) => D.init[p] === role), full = g.deadline!;
          for (const p of g.players) expect(T.viewFor(t, p, now)!.deadline).toBeNull();
          if (!called.length) absent.add(full - g.opensAt);
          for (const p of g.players) if (!called.includes(p)) expect(() => T.act(t, p, phase(), { k: "over" }, ctx())).toThrow();
          now += 9000;
          called.forEach((p, i) => {
            if (role === "veggente" || (role === "lupo" && called.length === 1)) { expect(() => T.act(t, p, phase(), { k: "over" }, ctx())).toThrow(); T.act(t, p, phase(), { k: "do", v: role === "lupo" ? "c1" : "c1c2" }, ctx()); }
            else if (role === "ladro" || role === "piantagrane") { T.act(t, p, phase(), { k: "do", v: "none" }, ctx()); return; }
            expect(g.deadline).toBe(full);
            T.act(t, p, phase(), { k: "over" }, ctx());
            if (i < called.length - 1) expect(g.deadline).toBe(full);
          });
          if (called.length) { expect(g.deadline).toBe(now + 2000); early++; }
        }
        now = Math.max(now, g.deadline!); T.tick(t, ctx());
      }
      expect(t.g!.phase).toBe("DAWN");
    }
    expect(early).toBeGreaterThan(100); expect(absent.size).toBeGreaterThan(5);
  });
  it("Notte di scambi: mazzo ed esiti", () => {
    for (let n = 3; n <= 10; n++) expect(deck08(n)).toHaveLength(n + 3);
    expect(deck08(9).filter((r) => r === "lupo")).toHaveLength(3);
    const s = ["a", "b", "c"], v = (x: string[]) => Object.fromEntries(s.map((p, i) => [p, x[i]]));
    const cur = (x: string[]) => Object.fromEntries(s.map((p, i) => [p, x[i]])) as any;
    expect(judge(cur(["lupo", "ladro", "contadino"]), s, v(["b", "a", "a"])).winners).toEqual(["b", "c"]);
    expect(judge(cur(["lupo", "ladro", "contadino"]), s, v(["b", "c", "a"])).winners).toEqual(["a"]);
    expect(judge(cur(["veggente", "ladro", "contadino"]), s, v(["b", "c", "a"])).side).toBe("village");
    expect(judge(cur(["veggente", "ladro", "contadino"]), s, v(["b", "a", "b"])).winners).toEqual([]);
    expect(judge(cur(["servo", "ladro", "contadino"]), s, v(["b", "a", "b"])).winners).toEqual(["a"]);
  });
  it("Parole vietate: contestare restituisce il tempo e toglie il punto", () => {
    const h = hand(4, "G13", {}, true), a = (k: string) => h.act("table", k);
    a("next"); a("next"); a("ok");
    h.now += 20_000;
    a("cut");
    const left = h.g().d.left;
    expect(h.g().deadline).toBeNull();
    a("undo");
    expect(h.g().d.pts).toEqual([0, 0]);
    expect(h.g().deadline! - h.now).toBeLessThanOrEqual(left * 1000);
    for (let i = 0; i < 3; i++) a("pass");
    expect(() => a("pass")).toThrow();
    expect(h.g().d.queue).toHaveLength(8);
  });
  it("Bigliettini: il doppione è rifiutato, il mazzo si completa e il tempo rimasto passa alla manche dopo", () => {
    const h = hand(4, "G15", { size: "24" });
    h.act("p1", "note", "La Luna");
    expect(() => h.act("p2", "note", "luna")).toThrow();
    for (const p of h.g().players) h.act(p, "enough");
    expect(h.g().d.cards).toHaveLength(24);
    expect(new Set(h.g().d.cards.map(norm)).size).toBe(24);
    h.act("p1", "next");
    const giver = h.g().d.giver;
    h.act(giver, "next");
    expect(() => h.act(giver, "pass")).toThrow();
    for (let i = 0; i < 24; i++) h.act(giver, "ok");
    expect([h.g().phase, h.g().d.m, h.g().d.pile.length]).toEqual(["SWAP", 1, 24]);
    const left = h.g().d.left;
    h.act(giver, "next");
    expect(h.g().deadline! - h.now).toBeCloseTo(left * 1000, -2);
  });
  it("Gregge: tre, due e uno danno tre punti e una pecora", () => {
    const gr = herd({ a: "Mela", b: "la mela", c: "MELA!", d: "fragola", e: "Fragola", f: "ciliegia" });
    expect(gr.map((x) => x.who.length)).toEqual([3, 2, 1]);
    expect(shear(gr, "a", false)).toEqual({ gain: ["a", "b", "c"], sheep: "f" });
    expect(shear(herd({ a: "x", b: "x", c: "y", d: "y" }), "d", false)).toEqual({ gain: [], sheep: "d" });
    expect(shear(gr, null, true).gain).toEqual(["f"]);
  });
  it("Gregge: chi conduce unisce le risposte simili", () => {
    const h = hand(5, "G28");
    ["fragola", "fragole", "ciliegia", "mela", "mela"].forEach((x, i) => h.act(`p${i + 1}`, "ans", x));
    expect(h.g().phase).toBe("MERGE");
    expect(() => h.act("p2", "join", String(h.g().d.props.length))).toThrow();
    h.act("p1", "join", String(h.g().d.props.length));
    while (h.g().phase === "MERGE") h.act("p1", "split", String(h.g().d.props.length));
    expect(h.g().d.groups.map((x: any) => x.who.length)).toEqual([2, 2, 1]);
  });
  it("Missioni: punti, testimoni, accuse e chi arriva tardi", () => {
    const h = hand(5, "G36", { h: "1" });
    const stop = h.g().deadline;
    const late = T.addSeat(h.t, "Tardi", h.now);
    T.joinRunning(h.t, late.id, h.ctx());
    expect([h.g().players.length, h.g().d.mis[late.id].length, h.g().deadline]).toEqual([6, 3, stop]);
    const done = (p: string, i: string, w: string) => { h.act(p, "ui", i); h.act(p, "done", w); };
    const accuse = (p: string, to: string) => { h.act(p, "ui", "acc"); h.act(p, "who", to); h.act(p, "sus", "ha applaudito"); return h.g().d.acc.at(-1).id as number; };
    done("p1", "2", "p2"); done("p3", "0", "p2");
    h.act("p3", "ui", "1");
    expect(() => h.act("p3", "done", "p3")).toThrow();
    h.act("p3", "ui", "");
    h.act("p3", "admit", `${accuse("p4", "p3")}:0`);
    const c2 = accuse("p5", "p1");
    h.act("p1", "admit", `${c2}:no`); h.act("p5", "contest", String(c2));
    const c3 = accuse("p2", "p5");
    h.act("p5", "admit", `${c3}:no`); h.act("p2", "accept", String(c3));
    h.act("p2", "wit", "p1:2:si"); // Il testimone può confermare subito.
    h.time();
    expect([h.g().phase, h.g().deadline]).toEqual(["CONFIRM", null]);
    h.act("p2", "wit", "p3:0:si");
    expect(h.g().phase).toBe("ARBITER");
    const arb = h.g().d.acc.find((c: any) => c.id === c2).arb;
    expect(["p1", "p5"]).not.toContain(arb);
    h.act(arb, "judge", `${c2}:no`);
    expect(h.g().result!.points).toMatchObject({ p1: 3, p2: -1, p3: 0, p4: 1, p5: -1, [late.id]: 0 });
  });
  it("Missioni: senza risposta si aspetta, e chi conduce chiude contando o no", () => {
    for (const [v, pts, log] of [["si", 6, "Riuscito."], ["no", 0, "Gio2 non ha risposto."]] as const) {
      const h = hand(4, "G36");
      for (const i of ["0", "1", "2"]) { h.act("p1", "ui", i); h.act("p1", "done", "p2"); }
      expect(h.text("p1")).toContain("Manca la conferma di Gio2");
      h.act("p1", "close");
      expect(h.text("p3")).toContain("Devono ancora rispondere");
      expect(() => h.act("p2", "force", v)).toThrow();
      h.act("p1", "force", v);
      expect([h.g().phase, h.g().result!.points!.p1]).toEqual(["END", pts]);
      expect(h.g().result!.log![0]).toContain(v === "si" ? log : "");
      expect(h.g().result!.log!.filter((x: string) => x.endsWith(log)).length).toBe(3);
      expect(h.text("p3")).toContain("Conduce Gio1");
    }
  });
  it("Missioni: un no si vede, e il testimone non può accusare l'incarico che ha letto", () => {
    const h = hand(4, "G36");
    h.act("p1", "ui", "0"); h.act("p1", "done", "p2");
    h.act("p2", "ui", "acc"); h.act("p2", "who", "p1"); h.act("p2", "sus", "l'ho letto");
    h.act("p1", "admit", "1:0");
    expect(h.g().d.acc[0].st).toBe("void");
    h.act("p2", "wit", "p1:0:no");
    expect(h.text("p1")).toContain("Gio2 non conferma l'incarico facile");
    h.act("p1", "close");
    expect(h.g().phase).toBe("END");
    expect(h.g().result!.log!.some((x: string) => x.endsWith("Gio2 non conferma."))).toBe(true);
  });
  it("Missioni: vale solo la prima accusa corretta, e oltre un minuto non conta", () => {
    const m = [{ text: "x", at: 1000, wit: "c", ok: true }, { text: "y", at: null, wit: null, ok: null }, { text: "z", at: null, wit: null, ok: null }];
    const c = (id: number, by: string, at: number) => ({ id, by, to: "a", text: "", at, st: "yes" as const, m: 0, arb: "" });
    const mis = { a: m, b: [], c: [], d: [] };
    expect(tallyMissions(["a", "b", "c", "d"], mis, [c(2, "b", 900), c(1, "d", 500)]).pts).toEqual({ a: 0, b: 0, c: 0, d: 1 });
    const h = hand(4, "G36");
    h.act("p1", "ui", "0"); h.act("p1", "done", "p2");
    h.now += 61_000;
    h.act("p3", "ui", "acc"); h.act("p3", "who", "p1"); h.act("p3", "sus", "tardi");
    h.act("p1", "admit", "1:0");
    expect(h.g().d.acc[0].st).toBe("void");
  });
});
