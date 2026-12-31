import { describe, expect, it } from "vitest";
import { quinta } from "../src/content/quinta";
import { decode, encode, MAX_DRAW, validDraw } from "../src/core/draw";
import { stroke } from "../src/core/games/g12";
import { catchUp, zone } from "../src/core/games/g18";
import { dress } from "../src/core/games/g20";
import { count, lowest, words } from "../src/core/games/g30";
import { caught, convict } from "../src/core/games/g39";
import * as T from "../src/core/table";
import { GAMES, moves, play, seeded, table } from "./bot";

const view = (t: T.Table, p: string, now = 0) => JSON.stringify(T.viewFor(t, p, now));

describe("testi", () => {
  it("mazzi completi, senza doppioni", () => {
    const by = new Map<string, string[]>();
    for (const c of quinta) { by.set(c.game, [...(by.get(c.game) ?? []), c.text]); for (const v of Object.values(c)) expect(v && v !== "undefined", c.id).toBeTruthy(); }
    for (const [k, l] of by) expect(new Set(l.map((x) => x.toLowerCase())).size, k).toBe(l.length);
    for (const c of quinta) if (c.game === "G18" || c.game === "G65") expect(c.b, c.id).toBeTruthy();
    for (const c of quinta) if (c.game === "G20") expect(dress(c.def), c.id).toBe(c.def);
    expect(by.get("G39-2")!.length).toBeGreaterThanOrEqual(16 * 5);
  });
});

describe("Falso artista", () => {
  it("il tratto prende il colore di chi disegna, e venti tratti lunghissimi restano un disegno valido", () => {
    const p = Array.from({ length: 900 }, (_, i) => [256 + 200 * Math.sin(i / 3), 256 + 200 * Math.cos(i / 7)] as [number, number]), one = stroke(encode([{ c: 0, w: 2, p }, { c: 1, w: 0, p: [[1, 1]] }]), 9);
    expect(decode(one)).toHaveLength(1);
    expect(decode(one)[0]).toMatchObject({ c: 9, w: 0 });
    const all = Array(20).fill(one).join(".");
    expect(all.length).toBeLessThanOrEqual(MAX_DRAW); expect(validDraw(all)).toBe(true);
    expect(() => stroke("00AAA", 0)).toThrow(); expect(() => stroke("<b>", 0)).toThrow();
  });
  it("il soggetto non arriva mai al falso artista prima della fine", () => {
    for (let s = 0; s < 30; s++) play(table(5), "G12", {}, s, 1, (t, now) => { const g = t.g!; if (g.phase !== "END") expect(view(t, g.d.fake, now)).not.toContain(g.d.subj); });
  });
});

describe("Sintonia", () => {
  it("punti e recupero", () => {
    expect([50, 53, 54, 58, 59, 63, 64].map((v) => zone(v, 50))).toEqual([4, 4, 3, 3, 2, 2, 0]);
    expect(catchUp(4, 5, 6)).toBe(true); expect(catchUp(4, 6, 6)).toBe(false); expect(catchUp(3, 1, 6)).toBe(false);
  });
  it("il bersaglio lo vede solo chi dà l'indizio", () => {
    for (let s = 0; s < 12; s++) for (const mode of ["squadre", "insieme"]) play(table(6), "G18", { mode }, s, 1, (t, now) => {
      const g = t.g!; if (!["CLUE", "GUESS", "SIDE"].includes(g.phase) || !g.d.ax) return;
      const psy = g.d.teams[g.d.t][g.d.psy[g.d.t] % g.d.teams[g.d.t].length];
      for (const p of g.players) if (p !== psy) expect(view(t, p, now)).not.toContain('"target"');
    });
  });
  it("l'indizio non può contenere numeri o parole del quadrante", () => {
    const t = table(3), rnd = seeded(3), ctx = () => T.makeCtx(t, 1000, rnd);
    T.startGame(t, "G18", {}, ctx());
    const psy = t.g!.d.teams[0][0], act = (k: string, v: string) => T.act(t, psy, T.viewFor(t, psy, 1000)!.phaseId, { k, v }, ctx());
    act("axis", "0"); t.g!.d.ax = { a: "Innocuo nella vita", b: "Da galera" };
    expect(() => act("clue", "circa 70")).toThrow(); expect(() => act("clue", "roba da Galera")).toThrow();
    act("clue", "rubare un dado nella notte"); expect(t.g!.phase).toBe("GUESS");
  });
});

describe("Dizionario bugiardo", () => {
  it("vere e false hanno lo stesso aspetto e nessuno sa quale sia la vera", () => {
    expect(dress(" «un tipo di pane.» ".trim())).toBe("Un tipo di pane");
    for (let s = 0; s < 10; s++) play(table(5), "G20", { n: "4" }, s, 1, (t, now) => { const g = t.g!; if (g.phase === "WRITE") for (const p of g.players) expect(view(t, p, now)).not.toContain(g.d.def); if (g.phase === "VOTE") for (const p of g.players) expect(view(t, p, now)).not.toContain('"*"'); });
  });
});

describe("Dadi bugiardi", () => {
  const r = { full: true, pal: false, one: false, total: 20 };
  it("rilanci del Perudo", () => {
    expect(lowest(null, r)).toEqual([0, 0, 1, 1, 1, 1, 1]);
    expect(lowest(null, { ...r, one: true })[1]).toBe(1);
    expect(lowest({ q: 5, f: 3 }, r)).toEqual([0, 3, 6, 6, 5, 5, 5]);
    expect(lowest({ q: 3, f: 1 }, r)).toEqual([0, 4, 7, 7, 7, 7, 7]);
    expect(lowest({ q: 10, f: 1 }, r)).toEqual([0, 11, 0, 0, 0, 0, 0]);
    expect(lowest({ q: 20, f: 6 }, { ...r, full: false }).some(Boolean)).toBe(false);
    expect(lowest({ q: 2, f: 4 }, { ...r, pal: true })).toEqual([0, 0, 0, 0, 3, 0, 0]);
    expect(lowest({ q: 2, f: 4 }, { ...r, pal: true, one: true })).toEqual([0, 3, 3, 3, 3, 2, 2]);
  });
  it("conta gli assi solo quando sono jolly", () => {
    expect(count({ a: [1, 1, 4], b: [4, 6] }, 4, true)).toBe(4); expect(count({ a: [1, 1, 4], b: [4, 6] }, 4, false)).toBe(2); expect(count({ a: [1, 1, 4] }, 1, true)).toBe(2);
    expect(words({ q: 1, f: 1 })).toBe("un asso"); expect(words({ q: 3, f: 6 })).toBe("3 dadi da sei");
  });
  it("nessuno vede i dadi degli altri durante la mano, e ogni mano toglie al massimo un dado", () => {
    for (const rules of ["perudo", "base"]) for (let s = 0; s < 8; s++) {
      let prev = 0;
      play(table(4), "G30", { rules, dice: "3" }, s, 0, (t, now) => {
        const g = t.g!, sum = Object.values(g.d.n as Record<string, number>).reduce((a, b) => a + b, 0);
        if (prev) expect(Math.abs(prev - sum)).toBeLessThanOrEqual(1); prev = sum;
        if (g.phase !== "BID") return;
        for (const p of g.players) { const v = T.viewFor(t, p, now)!; expect(JSON.stringify(v.blocks)).not.toContain('"dice"'); expect(v.cover ? (v.cover.blocks[0] as any).rows[0].dice : undefined).toEqual(g.d.dice[p]); }
      });
    }
  });
});

describe("Il tribunale", () => {
  it("maggioranze", () => {
    expect(convict(1, 1)).toBe(true); expect(convict(1, 2)).toBe(false); expect(convict(2, 3)).toBe(true);
    expect(caught(0, 4)).toBe(false); expect(caught(1, 2)).toBe(true); expect(caught(1, 3)).toBe(false);
  });
  it("i ruoli girano e le parole le vede solo il loro avvocato", () => {
    for (let s = 0; s < 10; s++) play(table(9), "G39", { n: "3" }, s, 1, (t, now) => {
      const g = t.g!, D = g.d;
      if (g.phase !== "END") expect(Math.max(...(Object.values(D.jobs) as number[]))).toBe(1);
      if (["CASE", "ACC", "DIF", "IMP", "ASK"].includes(g.phase)) for (const p of g.players) for (const k of ["acc", "dif"]) if (D[k] !== p) expect(view(t, p, now)).not.toContain(D.words[k].join(", "));
    });
  });
});

describe("Da 1 a 100", () => {
  it("nessuno vede i numeri degli altri, e una carta saltata costa una vita", () => {
    for (let s = 0; s < 15; s++) {
      let lives = 3, level = 1;
      play(table(4), "G65", {}, s, 0, (t, now) => {
        const g = t.g!, D = g.d;
        if (g.phase === "STOP") expect(lives - D.lives).toBe(D.lost.length);
        if (g.phase === "SAY") for (const p of g.players) expect(JSON.stringify(T.viewFor(t, p, now)!.blocks)).not.toMatch(/"note":"\d+","sub"/);
        if (D.level === level) expect(D.lives).toBeLessThanOrEqual(g.phase === "CLEAR" ? 3 : lives);
        lives = D.lives; level = D.level;
        expect(D.pile.map((x: any) => x.n)).toEqual([...D.pile.map((x: any) => x.n)].sort((a: number, b: number) => a - b));
      });
    }
  });
  it("chi gioca in ordine vince", () => {
    const t = table(4), rnd = seeded(5), ctx = () => T.makeCtx(t, 1000, rnd);
    T.startGame(t, "G65", {}, ctx());
    for (let i = 0; i < 400 && t.g!.phase !== "END"; i++) {
      const g = t.g!, act = (p: string, k: string, v?: string) => T.act(t, p, T.viewFor(t, p, 1000)!.phaseId, { k, v }, ctx());
      if (g.phase === "THEME") act(t.host, "theme", "0");
      else if (g.phase === "SAY") act(g.players.find((p) => g.d.hand[p].some((c: any) => c.clue === null))!, "aloud");
      else if (g.phase === "PLAY") { const l = g.players.flatMap((p) => g.d.hand[p].map((c: any, i: number) => ({ ...c, p, i }))).filter((c) => c.st === "hand").sort((a, b) => a.n - b.n)[0]; act(l.p, "play", String(l.i)); }
      else act(t.host, "next");
    }
    expect(t.g!.result!.title).toBe("Avete vinto tutti");
  });
});

describe("uscite a metà partita", () => {
  for (const gid of ["G18", "G19", "G20", "G30", "G39", "G60", "G61", "G62", "G63", "G64", "G65"])
    it(`${gid} continua o si chiude quando qualcuno se ne va`, () => {
      for (let s = 0; s < 60; s++) {
        const n = GAMES[gid].min + 1 + (s % 3), t = table(Math.min(n, GAMES[gid].max)), rnd = seeded(s * 31 + 7);
        let now = 1000, gone = false;
        const ctx = () => T.makeCtx(t, now, rnd);
        T.startGame(t, gid, {}, ctx());
        const when = 1 + (s % 25);
        for (let step = 0; step < 3000 && t.g && t.g.phase !== "END"; step++) {
          const g = t.g, before = g.pn;
          if (step === when && !gone) { gone = true; T.removeSeat(t, g.players[rnd(g.players.length)], ctx()); continue; }
          for (const p of [...g.players]) {
            if (!t.g || t.g.pn !== before || t.g.phase === "END") break;
            const v = T.viewFor(t, p, now)!, m = moves(v, rnd);
            now += 50;
            if (m.length) try { T.act(t, p, v.phaseId, m[rnd(m.length)], ctx()); } catch (e: any) { if (!["EXPIRED", "SELF"].includes(e.code)) throw new Error(`${gid} seed ${s} fase ${g.phase}: ${e.stack}`); }
          }
          if (t.g && t.g.pn === before && t.g.deadline !== null) { now = Math.max(now, t.g.deadline); T.tick(t, ctx()); }
        }
        expect(!t.g || t.g.phase === "END", `${gid} seed ${s} fermo in ${t.g?.phase}`).toBe(true);
      }
    }, 60_000);
});
