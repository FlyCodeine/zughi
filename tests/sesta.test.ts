import { describe, expect, it } from "vitest";
import { advice, BRIEF, fit } from "../src/content/breve";
import { GUIDE } from "../src/content/guide";
import { CARDS } from "../src/core/table";
import { sesta } from "../src/content/sesta";
import { crew, needed } from "../src/core/games/g09";
import { clash, remaining } from "../src/core/games/g16";
import { cancel } from "../src/core/games/g17";
import { bands, closest, parseNum } from "../src/core/games/g32";
import { quota, verdict } from "../src/core/games/g38";
import { outcome } from "../src/core/games/g40";
import { guess, matches } from "../src/core/games/g53";
import * as T from "../src/core/table";
import { GAMES, moves, play, seeded, table } from "./bot";

const NEW = ["G09", "G10", "G16", "G17", "G26", "G32", "G38", "G40", "G53"];
const view = (t: T.Table, p: string, now = 0) => JSON.stringify(T.viewFor(t, p, now));
/** Tavolo fermo nel tempo, per giocare una partita mossa per mossa. */
function desk(n: number, gid: string, opts = {}, seed = 1) {
  const t = table(n), rnd = seeded(seed), ctx = () => T.makeCtx(t, 1000, rnd);
  T.startGame(t, gid, opts, ctx());
  const act = (p: string, k: string, v?: string) => T.act(t, p, T.viewFor(t, p, 1000)!.phaseId, { k, v }, ctx());
  return { t, act, late: () => { T.tick(t, T.makeCtx(t, t.g!.deadline!, rnd)); }, all: (k: string, v?: (p: string) => string) => { for (const p of [...t.g!.players]) act(p, k, v?.(p)); } };
}

describe("testi", () => {
  it("mazzi completi e senza doppioni", () => {
    const by = new Map<string, any[]>();
    for (const c of sesta) by.set(c.game, [...(by.get(c.game) ?? []), c]);
    for (const [k, l] of by) expect(new Set(l.map((c) => c.text.toLowerCase())).size, k).toBe(l.length);
    for (const c of by.get("G32")!) { expect(Number(c.val), c.text).toBeGreaterThan(0); expect(c.unit, c.text).toBeTruthy(); }
    for (const c of [...by.get("G40")!, ...by.get("G53-2")!]) expect(new Set([c.a, c.b, c.c, c.d].filter(Boolean)).size, c.text).toBe(4);
    expect(by.get("G16")!.length).toBeGreaterThan(200);
  });
});

describe("consigli e spiegazioni brevi", () => {
  it("ogni gioco ha tre mosse corte e un intervallo consigliato possibile", () => {
    expect(Object.keys(BRIEF).sort()).toEqual(Object.keys(GAMES).sort());
    for (const [id, b] of Object.entries(BRIEF)) {
      expect(b.do, id).toHaveLength(3);
      for (const s of [...b.do, b.win]) { expect(s.split(" ").length, s).toBeLessThanOrEqual(15); expect(s, s).toMatch(/[.?!»…]$/); }
      expect(b.top[0], id).toBeGreaterThanOrEqual(GAMES[id].min); expect(b.top[1], id).toBeLessThanOrEqual(GAMES[id].max);
    }
  });
  it("quando un gioco non è adatto dice sempre perché", () => {
    for (let n = 3; n <= 99; n++) { expect(advice(n)).toBeTruthy(); for (const id in GAMES) { const f = fit(id, n, GAMES[id].min, GAMES[id].max); expect(f.how === "top" || !!f.why, `${id} in ${n}`).toBe(true); expect(f.how === "no").toBe(n < GAMES[id].min || n > GAMES[id].max); } }
  });
  it("gli esempi mostrati non escono mai in partita", () => {
    const deck = new Set(CARDS.map((c: any) => String(c.text).toLowerCase()));
    for (const g of Object.values(GUIDE)) for (const s of g.samples?.items ?? []) expect(deck.has(s.text.toLowerCase()), s.text).toBe(false);
    expect(GUIDE.G36.cases!.items.map((c) => c.tone)).toEqual(["ok", "bad", "warn"]);
  });
});

describe("Sabotatori", () => {
  it("squadre e sabotaggi", () => {
    expect([0, 1, 2, 3, 4].map((m) => crew(5, m))).toEqual([2, 3, 2, 3, 3]); expect(crew(10, 4)).toBe(5);
    expect(needed(6, 3)).toBe(1); expect(needed(7, 3)).toBe(2); expect(needed(7, 2)).toBe(1);
  });
  it("solo le spie sanno chi sono le spie, e la resistenza non può sabotare", () => {
    for (let s = 0; s < 10; s++) play(table(7), "G09", {}, s, 1, (t, now) => { const g = t.g!; if (g.phase === "END") return; for (const p of g.players) if (!g.d.spies.includes(p)) expect(view(t, p, now)).not.toContain('"Spia"'); });
    const { t, act, all } = desk(5, "G09"), D = t.g!.d, good = t.g!.players.filter((p) => !D.spies.includes(p));
    all("ack");
    act(t.g!.players[D.lead % 5], "team", good.slice(0, 2).join());
    all("yn", () => "si"); act(t.host, "next");
    expect(() => act(good[0], "card", "sab")).toThrow(/resistenza/);
    act(good[0], "card", "ok"); act(good[1], "card", "ok");
    expect(D.past).toEqual([expect.objectContaining({ sab: 0, ok: true })]);
  });
  it("cinque squadre bocciate di fila fanno vincere le spie", () => {
    const { t, act, all } = desk(6, "G09"); all("ack");
    for (let i = 0; i < 5; i++) { const g = t.g!; act(g.players[g.d.lead % 6], "team", g.players.slice(0, 2).join()); all("yn", (p) => (p === g.players[0] || p === g.players[1] || p === g.players[2] ? "si" : "no")); expect(g.d.passed).toBe(false); act(t.host, "next"); }
    expect(t.g!.result!.title).toBe("Vincono le spie");
  });
});

describe("Due stanze", () => {
  it("le stanze restano pari, chi comanda non parte e vince la squadra giusta", () => {
    for (const n of [6, 7, 11, 12, 21, 30]) for (let s = 0; s < 12; s++) {
      let size = "";
      const { g } = play(table(n), "G10", {}, s, 1, (t) => { const D = t.g!.d, c = [0, 1].map((r) => t.g!.players.filter((p) => D.room[p] === r).length).join(); size ||= c; expect(c).toBe(size); for (const r of [0, 1]) expect(D.room[D.boss[r]]).toBe(r); for (const b of D.boss) expect(D.moved).not.toContain(b); });
      const at = (r: string) => g.players.find((p) => g.d.role[p] === r)!, red = g.d.room[at("bomba")] === g.d.room[at("presidente")];
      expect(g.result!.winners).toContain(at(red ? "bomba" : "presidente")); expect(g.result!.winners).not.toContain(at(red ? "presidente" : "bomba"));
    }
  });
  it("nessuno vede il ruolo degli altri prima della fine", () => {
    play(table(12), "G10", {}, 2, 1, (t, now) => { const g = t.g!; if (g.phase !== "END") for (const p of g.players) if (g.d.role[p] !== "bomba") expect(view(t, p, now)).not.toContain('"title":"Bombarolo"'); });
  });
  it("la maggioranza della stanza cambia chi comanda", () => {
    const { t, act, all } = desk(6, "G10"); all("ack"); act(t.host, "next");
    const D = t.g!.d, here = t.g!.players.filter((p) => D.room[p] === 0), neu = here.find((p) => p !== D.boss[0])!;
    act(here[0], "boss", neu); expect(D.boss[0]).not.toBe(neu); act(here[1], "boss", neu); expect(D.boss[0]).toBe(neu);
  });
});

describe("Parole in codice", () => {
  it("nove, otto, sette e una fatale; i colori coperti li vedono solo i capitani", () => {
    for (let s = 0; s < 15; s++) play(table(7), "G16", {}, s, 1, (t, now) => {
      const g = t.g!, D = g.d, n = (k: string) => D.key.filter((x: string) => x === k).length;
      expect([n("red"), n("blue")].sort()).toEqual([8, 9]); expect(n("none")).toBe(7); expect(n("dead")).toBe(1); expect(new Set(D.words).size).toBe(25);
      if (g.phase === "END" || g.phase === "TEAMS") return;
      for (const p of g.players) { const b: any = T.viewFor(t, p, now)!.blocks.find((x) => x.t === "board"); expect(b.cells.filter((c: any) => !c.open).every((c: any) => !!c.c === D.teams.some((l: string[]) => l[0] === p))).toBe(true); }
    });
  });
  it("indizi vietati e turni", () => {
    expect(clash("gatti", ["Gatto"])).toBe("Gatto"); expect(clash("gattone", ["Gatto"])).toBe("Gatto"); expect(clash("felino", ["Gatto"])).toBeUndefined(); expect(clash("caffelatte", ["Latte"])).toBe("Latte"); expect(clash("LUNA", ["Luna"])).toBe("Luna");
    const { t, act } = desk(4, "G16"); act(t.host, "next");
    const D = t.g!.d, me = D.t, cap = D.teams[me][0], mate = D.teams[me][1], tone = me ? "blue" : "red", mine = D.key.flatMap((k: string, i: number) => (k === tone ? [i] : []));
    expect(() => act(cap, "clue", "due parole")).toThrow();
    act(cap, "clue", "zzz"); act(cap, "num", "1");
    expect(() => act(mate, "halt")).toThrow(); expect(() => act(cap, "word", String(mine[0]))).toThrow();
    act(mate, "word", String(mine[0])); expect(t.g!.phase).toBe("PICK"); expect(remaining(D, me)).toBe(8);
    act(mate, "word", String(mine[1])); expect(D.t).toBe(1 - me);
    const c2 = D.teams[D.t][0], m2 = D.teams[D.t][1];
    act(c2, "clue", "zzz"); act(c2, "num", "2"); act(m2, "word", String(D.key.indexOf("dead")));
    expect(t.g!.result!.winners.sort()).toEqual([...D.teams[me]].sort());
  });
});

describe("Una parola sola", () => {
  it("gli indizi uguali spariscono tutti", () => { expect(cancel(["Mare", "mare", "sole", "il mare"])).toEqual([true, true, false, true]); });
  it("chi indovina non vede la parola né gli indizi cancellati", () => {
    for (let s = 0; s < 15; s++) play(table(3 + (s % 6)), "G17", {}, s, 1, (t, now) => { const g = t.g!, D = g.d; if (!["CLUE", "CHECK", "GUESS"].includes(g.phase)) return; const v = view(t, D.order[D.at % D.order.length], now); expect(v).not.toContain(`"${D.word}"`); if (g.phase !== "GUESS") for (const c of D.clues) expect(v).not.toContain(c.text); });
  });
  it("chi sbaglia brucia la carta dopo, chi passa no", () => {
    const { t, act } = desk(4, "G17"), D = t.g!.d, clues = ["alfa", "beta", "gamma"];
    const round = (k: string, v?: string) => { const who = D.order[D.at % 4]; t.g!.players.filter((p) => p !== who).forEach((p, i) => act(p, "clue", clues[i])); act(t.g!.players.find((p) => p !== who)!, "fine"); act(who, k, v); };
    round("say", "sbagliatissimo"); act(t.host, "next"); expect(D.left).toBe(5);
    round("pass"); act(t.host, "next"); expect(D.left).toBe(4);
    round("say", D.word.toLowerCase()); expect(D.pts).toBe(1);
  });
});

describe("Due verità e una bugia", () => {
  it("punti a chi scopre e a chi inganna, e la bugia non è mai segnata", () => {
    const { t, act } = desk(4, "G26"), D = t.g!.d;
    for (const p of t.g!.players) for (const x of ["a", "b", "falsa"]) act(p, "ph", `${x} ${p}`);
    const who = D.who, rest = t.g!.players.filter((p) => p !== who);
    act(who, "next"); expect(view(t, rest[0], 1000)).not.toMatch(/bugia: /);
    expect(() => act(who, "lie", "0")).toThrow();
    act(rest[0], "lie", "2"); act(rest[1], "lie", "0"); act(rest[2], "lie", "1");
    expect([D.pts[rest[0]], D.pts[rest[1]], D.pts[who]]).toEqual([1, 0, 2]);
  });
  it("se nessuno scrive la partita si annulla", () => { const { t, late } = desk(3, "G26"); late(); expect(t.g!.result!.void).toBe(true); });
});

describe("A occhio", () => {
  it("numeri all'italiana", () => { expect(["1.500", "1500", "1,5", "384.400", "12.5", " 7 ", "abc", "", "-3", "1e5"].map(parseNum)).toEqual([1500, 1500, 1.5, 384400, 12.5, 7, null, null, null, null]); });
  it("vicini da entrambi i lati e fasce", () => {
    expect(closest([48, 48, 52, 60], 50)).toEqual([48, 52]);
    expect(bands([5, 1, 5, 3])).toEqual([{ lo: 1, hi: 1 }, { lo: 3, hi: 3 }, { lo: 5, hi: 5 }]);
    const b = bands(Array.from({ length: 23 }, (_, i) => i)); expect(b).toHaveLength(5); expect(b[0].lo).toBe(0); expect(b[4].hi).toBe(22); for (let i = 1; i < 5; i++) expect(b[i].lo).toBe(b[i - 1].hi + 1);
  });
  it("due punti alla stima migliore, uno a chi ci punta", () => {
    const { t, act } = desk(3, "G32"), D = t.g!.d, [a, b, c] = t.g!.players; D.val = 50;
    expect(() => act(a, "est", "boh")).toThrow();
    act(a, "est", "40"); act(b, "est", "55"); act(c, "est", "1.000");
    act(a, "bet", "1"); act(b, "bet", "1"); act(c, "bet", "0");
    expect([D.pts[a], D.pts[b], D.pts[c]]).toEqual([1, 3, 0]);
  });
});

describe("Contagio", () => {
  it("quote ed esito", () => { expect(quota(10)).toEqual({ sick: 1, q: 1 }); expect(quota(25)).toEqual({ sick: 3, q: 3 }); expect([verdict(0, 5), verdict(2, 5), verdict(3, 6)]).toEqual(["sani", null, "infetti"]); });
  it("il contagio non è a catena, l'incontro va confermato da entrambi e non si ripete", () => {
    const { t, act } = desk(12, "G38"), D = t.g!.d; act(t.host, "next");
    const ill = D.sick[0], [a, b, c] = D.on.filter((p: string) => !D.sick.includes(p));
    act(a, "meet", D.code[ill]); expect(D.pair[a]).toBeUndefined(); act(ill, "meet", D.code[a]); expect(D.pair[a]).toBe(ill);
    expect(() => act(b, "meet", D.code[a])).toThrow(); act(b, "meet", D.code[c]); act(c, "meet", D.code[b]);
    act(t.host, "next");
    expect([...D.sick].sort()).toEqual([ill, a].sort()); expect(t.g!.phase).toBe("CHECK");
    expect(view(t, b, 1000)).not.toContain("contagiato");
  });
  it("con incontri veri finisce sempre, anche se qualcuno esce, e nessuno vede lo stato altrui", () => {
    let sick = 0;
    for (let s = 0; s < 80; s++) {
      const n = 10 + (s * 7) % 50, t = table(n), rnd = seeded(s); let now = 1000;
      const ctx = () => T.makeCtx(t, now, rnd), act = (p: string, k: string, v?: string) => T.act(t, p, T.viewFor(t, p, now)!.phaseId, { k, v }, ctx());
      T.startGame(t, "G38", {}, ctx());
      for (let i = 0; i < 60 && t.g && t.g.phase !== "END"; i++) {
        const g = t.g, D = g.d;
        if (rnd(9) === 0) { T.removeSeat(t, g.players[rnd(g.players.length)], ctx()); continue; }
        if (g.phase === "MEET") { const l = [...D.on]; while (l.length > 1 && g.phase === "MEET") { const a = l.shift()!, k = l.findIndex((x: string) => !D.met.includes([a, x].sort().join("+"))); if (k < 0) continue; const b = l.splice(k, 1)[0]; act(a, "meet", D.code[b]); act(b, "meet", D.code[a]); } if (g.phase === "MEET") act(t.host, "next"); }
        else if (g.phase === "VOTE") for (const p of [...D.on]) { if (g.phase !== "VOTE") break; act(p, "vote", D.on.find((x: string) => x !== p && rnd(3) === 0) ?? "none"); }
        else if (g.phase === "CHECK") { for (const p of g.players) if (!D.sick.includes(p)) expect(view(t, p, now)).not.toContain('"title":"Infetto"'); now = g.deadline!; T.tick(t, ctx()); }
        else act(t.host, "next");
      }
      if (t.g) { expect(t.g.phase, `seed ${s}`).toBe("END"); if (t.g.result!.title.includes("infetti")) sick++; }
    }
    expect(sick).toBeGreaterThan(5);
  });
});

describe("La talpa", () => {
  it("esito", () => { expect([outcome(3, true), outcome(5, false), outcome(2, true), outcome(0, false)]).toEqual(["gruppo", "pari", "pari", "talpe"]); });
  it("la risposta giusta la vede solo la talpa", () => {
    for (let s = 0; s < 12; s++) play(table(s % 2 ? 9 : 6), "G40", {}, s, 1, (t, now) => { const g = t.g!; if (!["TALK", "BALLOT", "TIE"].includes(g.phase)) return; for (const p of g.players) expect(view(t, p, now).includes("La risposta giusta")).toBe(g.d.moles.includes(p)); });
  });
});

describe("Alibi incrociati", () => {
  it("coincidenze e pronostici", () => {
    expect(matches(["1", "2", "3", "0", "1"], ["1", "0", "3", "0", "2"])).toBe(3); expect(matches([], [])).toBe(0); expect(matches(["1"], ["1", "2"])).toBe(1);
    expect([guess(3, 3), guess(2, 3), guess(5, 3)]).toEqual([2, 1, 0]);
  });
  it("le risposte che indicano i sospettati usano i nomi", () => {
    const { t, act } = desk(4, "G53"), D = t.g!.d; act(t.host, "next");
    const all = JSON.stringify(D.qs); expect(all).not.toMatch(/\{[AB]\}|"Io"/);
  });
  it("i sospettati ruotano e nessuno vede le risposte dell'altro", () => {
    for (let s = 0; s < 12; s++) play(table(5), "G53", { n: "4" }, s, 0, (t, now) => { const g = t.g!, j = Object.values(g.d.jobs) as number[]; expect(Math.max(...j) - Math.min(...j)).toBeLessThanOrEqual(1); if (g.phase === "PREP") for (const p of g.players) expect(view(t, p, now)).not.toContain(g.d.qs[0].q); });
  });
});

describe("uscite a metà partita", () => {
  for (const gid of NEW)
    it(`${gid} continua o si chiude quando qualcuno se ne va`, () => {
      for (let s = 0; s < 80; s++) {
        const t = table(Math.min(GAMES[gid].min + 1 + (s % 4), GAMES[gid].max)), rnd = seeded(s * 31 + 7);
        let now = 1000, left = 1 + (s % 3);
        const ctx = () => T.makeCtx(t, now, rnd);
        T.startGame(t, gid, {}, ctx());
        for (let step = 0; step < 3000 && t.g && t.g.phase !== "END"; step++) {
          const g = t.g, before = g.pn;
          if (left && rnd(12) === 0) { left--; T.removeSeat(t, g.players[rnd(g.players.length)], ctx()); continue; }
          for (const p of [...g.players]) {
            if (!t.g || t.g.pn !== before || t.g.phase === "END") break;
            const v = T.viewFor(t, p, now)!, m = moves(v, rnd);
            now += 50;
            if (m.length) try { T.act(t, p, v.phaseId, m[rnd(m.length)], ctx()); } catch (e: any) { if (!["EXPIRED", "SELF", "DUPLICATE_CLUE", "BAD_CODE"].includes(e.code)) throw new Error(`${gid} seed ${s} fase ${g.phase}: ${e.stack}`); }
          }
          if (t.g && t.g.pn === before && t.g.deadline !== null) { now = Math.max(now, t.g.deadline); T.tick(t, ctx()); }
        }
        expect(!t.g || t.g.phase === "END", `${gid} seed ${s} fermo in ${t.g?.phase}`).toBe(true);
      }
    }, 60_000);
});
