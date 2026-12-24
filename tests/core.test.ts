import { describe, expect, it } from "vitest";
import catalogo from "../src/content/catalogo.json";
import { aggregate } from "../src/core/games/g23";
import { preset } from "../src/core/games/g02";
import { parseClue } from "../src/core/games/g03";
import { tavoli } from "../src/core/tables";
import * as T from "../src/core/table";
import { GUIDE } from "../src/content/guide";
import { GAMES, play, seeded, table } from "./bot";

describe("ogni gioco arriva alla fine", () => {
  for (const g of Object.values(GAMES))
    for (const one of [true, false]) {
      if (one ? !g.modes.one : !g.modes.many) continue;
      it(`${g.id} ${one ? "un telefono" : "un telefono a testa"}`, () => {
        const sizes = [...new Set([g.min, g.min + 1, 7, 8, 10, 12, 16, 20, 24, 31, 99])].filter((n) => n >= g.min && n <= g.max);
        for (const n of sizes)
          for (let s = 0; s < 25; s++) {
            const rnd = seeded(s + n * 1000);
            const opts = Object.fromEntries(g.options.map((o) => [o.id, o.choices[rnd(o.choices.length)].v]));
            const t = table(n, one);
            try { play(t, g.id, opts, s * 77 + n, s % 4); }
            catch (e: any) { if (e.code !== "BAD_OPTIONS") throw new Error(`${g.id} n=${n} seed=${s}: ${e.stack}`); }
          }
      }, 120_000);
    }
});

describe("spiegazioni", () => {
  it("ogni gioco giocabile ha una spiegazione completa", () => {
    for (const id of Object.keys(GAMES)) {
      const x = GUIDE[id];
      expect(x, id).toBeTruthy();
      expect(x.steps.length, id).toBeGreaterThanOrEqual(5);
      for (const s of [x.idea, x.best, x.need, x.example, ...x.steps, ...x.tips]) expect(s.trim(), id).toMatch(/[.?!»]$/);
      expect(new Set(x.win.map((w) => w.who)).size).toBe(x.win.length);
    }
  });
});

describe("voce narrante", () => {
  it("parla solo il telefono di chi conduce e non dice mai chi ha un ruolo", () => {
    for (const [gid, n] of [["G02", 12], ["G02", 20], ["G08", 8]] as const) for (let s = 0; s < 15; s++) {
      const t = table(n), said: string[] = [];
      play(t, gid, {}, s, 1, (t, now) => {
        const g = t.g!, v = T.viewFor(t, t.host, now)!;
        for (const p of g.players) if (p !== t.host) expect(T.viewFor(t, p, now)!.voice).toBeUndefined();
        if (v.voice && said.at(-1) !== v.voice) said.push(v.voice);
        if (v.tone !== "night") return;
        expect(v.voice).toBeTruthy();
        expect(v.voice).not.toMatch(/Gio\d/);
      });
      expect(said[0]).toMatch(/Chiudete tutti gli occhi/);
      expect(said.some((x) => /Aprite tutti gli occhi/.test(x))).toBe(true);
    }
  });
  it("lupi e massoni non aprono gli occhi insieme, e chi non è chiamato non ha nulla da toccare", () => {
    play(table(20), "G02", {}, 4, 0, (t, now) => {
      const g = t.g!;
      if (!["REC", "MAS", "WOLF"].includes(g.phase)) return;
      for (const p of g.d.dusk) {
        const role = g.d.roles[p], panel = JSON.stringify(T.viewFor(t, p, now)!.cover!.blocks);
        if (role !== (g.phase === "MAS" ? "massone" : "lupo")) expect(panel).toBe(JSON.stringify([{ t: "text", text: "Non tocca a te. Richiudi gli occhi.", size: "lg" }]));
      }
    });
  });
  it("in modalità silenziosa nessuno parla", () => {
    play(table(8), "G02", { cue: "quiet" }, 2, 0, (t, now) => expect(T.viewFor(t, t.host, now)!.voice).toBeUndefined());
  });
});

describe("segreti", () => {
  it("la parola non arriva mai all'impostore né a chi guarda", () => {
    for (let s = 0; s < 60; s++) {
      const t = table(6);
      play(t, "G03", { rec: s % 2 ? "si" : "no" }, s, 2, (t, now) => {
        const g = t.g!;
        if (g.phase === "END") return;
        for (const id of [...g.d.imp, "osservatore"]) expect(JSON.stringify(T.show(t, id, now)).includes(`"${g.d.card.word}"`)).toBe(false);
      });
    }
  });
  it("il mimetico vede la griglia ma non la casella", () => {
    for (let s = 0; s < 30; s++)
      play(table(5), "G06", {}, s, 1, (t, now) => {
        const g = t.g!, word = g.d.card.words[g.d.secret];
        if (g.phase !== "END") expect(JSON.stringify(T.viewFor(t, g.d.mim, now)!.cover ?? "")).not.toContain(word);
      });
  });
  it("in Lupi un contadino non riceve ruoli altrui e la vista esterna è uguale per tutti", () => {
    for (let s = 0; s < 40; s++)
      play(table(12), "G02", {}, s, 2, (t, now) => {
        const g = t.g!;
        if (["END", "DEAL"].includes(g.phase)) return;
        const night = ["REC", "SEER0", "GUARD", "WOLF", "WITCH", "SEER", "MEDIUM", "HUNT"].includes(g.phase);
        const seats = night ? g.d.dusk : g.d.alive;
        const outer = seats.map((p: string) => { const v = T.viewFor(t, p, now)!; return JSON.stringify([v.title, v.tone, v.cover?.label, night ? v.blocks : 0]); });
        expect(new Set(outer).size).toBe(1);
        for (const p of g.players.filter((p) => g.d.roles[p] === "contadino"))
          expect(JSON.stringify(T.viewFor(t, p, now))).not.toMatch(/"(Lupo|Veggente|Guardia|Strega|Medium|Cacciatore)"/);
      });
  });
  it("in Lupi privato vibra solo chi deve agire, in discreto tutti i vivi", () => {
    for (const cue of ["private", "quiet"])
      play(table(8), "G02", { cue }, 5, 0, (t, now) => {
        const g = t.g!;
        if (g.phase !== "WOLF" || g.d.done.length) return;
        const got = g.d.dusk.filter((p: string) => T.viewFor(t, p, now)!.cue);
        expect(got.sort()).toEqual((cue === "quiet" ? g.d.dusk : g.d.dusk.filter((p: string) => g.d.roles[p] === "lupo")).sort());
      });
  });
  it("il timer della bomba non è esposto", () => {
    play(table(9, true), "G22", {}, 3, 0, (t, now) => {
      if (t.g!.phase !== "LIVE") return;
      expect(T.viewFor(t, "table", now)!.deadline).toBeNull();
      expect(t.g!.deadline! - t.g!.opensAt).toBeGreaterThanOrEqual(20_000);
    });
  });
});

describe("casi della specifica", () => {
  it("divide i tavoli", () => {
    expect(tavoli(23, 5, 7, 10)).toEqual([8, 8, 7]);
    const v = tavoli(99, 3, 6, 12);
    expect([v.length, v.filter((x) => x === 7).length, v.filter((x) => x === 6).length]).toEqual([16, 3, 13]);
    expect(tavoli(99, 5, 20, 99)).toEqual([99]);
    for (const c of catalogo) for (let n = 3; n <= 99; n++) for (const small of [false, true]) {
      const k = tavoli(n, c.min, c.ideal, c.max, small);
      if (!k.length) continue;
      expect(k.reduce((a, b) => a + b)).toBe(n);
      expect(Math.min(...k)).toBeGreaterThanOrEqual(c.min);
      expect(Math.max(...k)).toBeLessThanOrEqual(c.max);
    }
  });
  it("compone il mazzo di Lupi", () => {
    const c = (n: number) => preset(n).reduce<Record<string, number>>((a, r) => ({ ...a, [r]: (a[r] ?? 0) + 1 }), {});
    expect(c(8)).toEqual({ lupo: 2, veggente: 1, guardia: 1, contadino: 4 });
    expect(c(24)).toMatchObject({ lupo: 5, massone: 2, contadino: 12 });
    for (let n = 6; n <= 24; n++) expect(preset(n)).toHaveLength(n);
    expect(() => preset(6, "5")).toThrow();
  });
  it("convalida gli indizi", () => {
    expect(parseClue(" Forno ", []).text).toBe("Forno");
    expect(() => parseClue(" FORNO ", ["forno"])).toThrow();
    for (const bad of ["due parole", "", "abc1", "<b>", "a".repeat(33)]) expect(() => parseClue(bad, [])).toThrow();
    expect(parseClue("dell’acqua", []).key).toBe("dell'acqua");
  });
  it("registra 3 giri in cinque e 2 in sei, passi inclusi", () => {
    for (const [n, rows] of [[5, 15], [6, 12]]) {
      let max = 0;
      play(table(n), "G03", { rec: "si" }, 9, 3, (t) => { if (t.g!.phase !== "END") max = Math.max(max, t.g!.d.entries.length); });
      expect(max).toBe(rows);
    }
  });
  it("protegge i risultati riservati", () => {
    expect([aggregate(4, 1), aggregate(5, 0), aggregate(3, 2), aggregate(2, 2)]).toEqual(["Risultato riservato", "Risultato riservato", "3 su 5 l'hanno fatto", "Dati insufficienti"]);
  });
  const fixed = (phase: string, d: object, n = 3) => {
    const t = table(6);
    let now = 5;
    const ctx = () => T.makeCtx(t, now, seeded(1));
    T.startGame(t, "G02", {}, ctx());
    const ids = t.g!.players;
    Object.assign(t.g!, { phase, deadline: 10, opensAt: 0 });
    Object.assign(t.g!.d, { alive: ids.slice(0, n), dusk: ids.slice(0, n), night: 1 }, d);
    return { t, ids, step: (at: number) => { now = at; return T.tick(t, ctx()); }, go: (id: string, v: string) => T.act(t, id, `${t.g!.mid}.${t.g!.pn}`, { k: "do", v }, ctx()) };
  };
  it("il colpo del cacciatore precede il conteggio della vittoria", () => {
    for (const shoot of [true, false]) {
      const roles = { p1: "lupo", p2: "contadino", p3: "cacciatore", p4: "contadino", p5: "contadino", p6: "veggente" };
      const f = fixed("SEER", { roles, deck: Object.values(roles), slots: ["WOLF", "SEER", "HUNT"], bite: "p3" });
      f.step(10);
      expect(f.t.g!.phase).toBe("HUNT");
      f.go("p3", shoot ? "p1" : "none");
      f.step(f.t.g!.deadline!);
      expect(f.t.g!.result!.title).toBe(shoot ? "Vince il villaggio" : "Vincono i lupi");
    }
  });
  it("in 3 due parità di fila fanno vincere l'impostore", () => {
    const t = table(3);
    let now = 0;
    const ctx = () => T.makeCtx(t, now, seeded(4));
    T.startGame(t, "G03", {}, ctx());
    const pid = () => `${t.g!.mid}.${t.g!.pn}`;
    for (const p of t.g!.players) T.act(t, p, pid(), { k: "ack" }, ctx());
    while (t.g!.phase !== "VOTE") { now = t.g!.deadline!; T.tick(t, ctx()); }
    for (const [a, b] of [["p1", "p2"], ["p2", "p3"], ["p3", "p1"]]) T.act(t, a, pid(), { k: "vote", v: b }, ctx());
    expect(t.g!.phase).toBe("DEFENCE");
    now = t.g!.deadline!; T.tick(t, ctx());
    for (const [a, b] of [["p1", "p2"], ["p2", "p3"], ["p3", "p1"]]) T.act(t, a, pid(), { k: "vote", v: b }, ctx());
    expect(t.g!.result!.title).toBe("Vince l'impostore");
    expect(() => T.act(t, "p1", pid(), { k: "vote", v: "p2" }, ctx())).toThrow();
  });
  it("Minoranza in 5: 2 A, 2 B e un assente lasciano quattro persone", () => {
    const t = table(5);
    let now = 0;
    const ctx = () => T.makeCtx(t, now, seeded(4));
    T.startGame(t, "G33", {}, ctx());
    now = t.g!.deadline!; T.tick(t, ctx());
    ["a", "a", "b", "b"].forEach((v, i) => T.act(t, `p${i + 1}`, `${t.g!.mid}.${t.g!.pn}`, { k: "ch", v }, ctx()));
    now = t.g!.deadline!; T.tick(t, ctx());
    expect(t.g!.d.alive).toHaveLength(4);
  });
  it("nomi duplicati, uscita e rientro", () => {
    const t = table(6);
    expect(() => T.addSeat(t, " gio1 ", 0)).toThrow();
    const ctx = T.makeCtx(t, 0, seeded(1));
    T.startGame(t, "G03", {}, ctx);
    T.removeSeat(t, "p1", ctx);
    expect(t.g).toBeNull();
    expect(t.host).toBe("p2");
    T.startGame(t, "G23", {}, ctx);
    T.removeSeat(t, "p2", ctx);
    expect(t.g!.players).toHaveLength(4);
  });
  it("ruoli e impostori sono distribuiti in modo uniforme", () => {
    const c: Record<string, number> = {}, first: Record<string, number> = { imp: 0, all: 0 };
    for (let s = 0; s < 3000; s++) {
      const t = table(6);
      T.startGame(t, "G03", {}, T.makeCtx(t, 0));
      const i = t.g!.d.imp[0];
      c[i] = (c[i] ?? 0) + 1;
      first.imp += Number(t.g!.d.order[0] === i);
    }
    for (const k of Object.values(c)) expect(Math.abs(k - 500)).toBeLessThan(110);
    expect(Math.abs(first.imp / 3000 - 1 / 11)).toBeLessThan(0.03);
  });
});
