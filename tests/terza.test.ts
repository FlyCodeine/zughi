import { describe, expect, it } from "vitest";
import catalogo from "../src/content/catalogo.json";
import { seconda } from "../src/content/seconda";
import { RACERS } from "../src/core/corsa/content";
import { applyAction, createGame } from "../src/core/corsa/engine";
import type { GameState } from "../src/core/corsa/types";
import { deck57, points57 } from "../src/core/games/g57";
import { MUST58, PLAN58, POOL58, parseSound, score58 } from "../src/core/games/g58";
import { norm } from "../src/core/kit";
import * as T from "../src/core/table";
import { DRAWN } from "../src/ui/Art";
import { GAMES, moves, play, seeded, table } from "./bot";

/** Partita a caso con uscite improvvise: non deve mai bloccarsi. */
function quitters(gid: string, n: number, seed: number, check?: (t: T.Table) => void, opts: Record<string, string> = {}) {
  const t = table(n), rnd = seeded(seed);
  let now = 1000;
  const ctx = () => T.makeCtx(t, now, rnd);
  T.startGame(t, gid, opts, ctx());
  for (let i = 0; i < 6000; i++) {
    const g = t.g;
    if (!g || g.phase === "END") return;
    check?.(t);
    if (rnd(40) === 0 && t.seats.length > GAMES[gid].min) { T.removeSeat(t, t.seats[rnd(t.seats.length)].id, ctx()); continue; }
    if (rnd(25) === 0) { const s = t.seats[rnd(t.seats.length)]; s.online = !s.online; }
    const before = JSON.stringify([g.pn, g.d]);
    for (const p of [...g.players]) {
      const v = T.viewFor(t, p, now)!, m = v.ended ? [] : moves(v, rnd);
      if (!m.length || rnd(4) === 0) continue;
      now += 50;
      try { T.act(t, p, v.phaseId, m[rnd(m.length)], ctx()); } catch (e: any) { if (!["DUPLICATE_CLUE", "EXPIRED"].includes(e.code)) throw e; }
      break;
    }
    if (t.g && JSON.stringify([t.g.pn, t.g.d]) === before && t.g.deadline !== null) { now = Math.max(now, t.g.deadline); T.tick(t, ctx()); }
  }
  throw new Error(`${gid} bloccato in ${t.g!.phase}`);
}

describe("aspetto", () => {
  it("ogni gioco giocabile ha un disegno suo", () => { for (const id of Object.keys(GAMES)) expect(DRAWN, id).toContain(id); expect(new Set(catalogo.map((c) => c.id)).size).toBe(catalogo.length); });
});

describe("chi esce o si scollega non blocca la partita", () => {
  for (const [gid, n] of [["G57", 8], ["G58", 7], ["G59", 6]] as const) it(gid, () => { for (let s = 0; s < 150; s++) quitters(gid, n, s); }, 60_000);
});

describe("Lingua inventata, breve ed esperta con uscite", () => {
  for (const len of ["1", "3"]) it(len, () => { for (let s = 0; s < 60; s++) quitters("G58", 3 + (s % 6), s, undefined, { len, time: s % 2 ? "0" : "180" }); }, 60_000);
});

describe("Sette diverse", () => {
  it("il mazzo ha 94 carte", () => { const c = deck57(); expect(c).toHaveLength(94); expect(c.filter((x) => x === "12")).toHaveLength(12); expect(c.filter((x) => x === "0")).toHaveLength(1); });
  it("conta i punti: il doppio vale solo per i numeri, sette diverse 15 in più", () => {
    expect(points57({ nums: [10, 5], mods: ["x2", "+4"], save: false })).toBe(34);
    expect(points57({ nums: [0, 1, 2, 3, 4, 5, 6], mods: [], save: false })).toBe(36);
  });
  it("le carte non si perdono e non si duplicano mai, anche se qualcuno esce", () => {
    const all = [...deck57()].sort().join();
    const check = (t: T.Table) => {
      const D = t.g!.d, held = [...D.deck, ...D.disc, ...Object.values<any>(D.hand).flatMap((h) => [...h.nums.map(String), ...h.mods, ...(h.save ? ["salva"] : [])]), ...D.queue.flatMap((x: any) => (x.k === "tris" ? x.held : x.k === "action" ? [x.card] : [])), ...(D.ask ? [D.ask.card] : [])];
      if (t.g!.phase !== "END") expect(held.sort().join()).toBe(all);
    };
    for (let s = 0; s < 60; s++) quitters("G57", 7, s, check);
  }, 60_000);
  it("un doppione porta fuori, il salvagente rimedia una volta", () => {
    for (const save of [false, true]) {
      const t = table(3), ctx = T.makeCtx(t, 10, seeded(3));
      T.startGame(t, "G57", {}, ctx);
      const g = t.g!, D = g.d, p = D.turn;
      Object.assign(g, { phase: "TURN", deadline: null }); D.ask = null; D.queue = [];
      for (const x of g.players) { D.hand[x] = { nums: [8], mods: [], save: false }; D.st[x] = "in"; }
      D.hand[p].save = save; D.deck.push("8");
      T.act(t, p, `${g.mid}.${g.pn}`, { k: "hit" }, ctx);
      expect(D.st[p]).toBe(save ? "in" : "bust"); expect(D.hand[p].save).toBe(false);
    }
  });
  it("con un telefono solo si gioca dal tavolo", () => { expect(play(table(4, true), "G57", { goal: "100" }, 5).g.result!.winners).toHaveLength(1); });
});

describe("Lingua inventata", () => {
  it("carte da cinque parole, senza doppioni", () => {
    const c = (seconda as any[]).filter((c) => c.game.startsWith("G58")), w = c.flatMap((x) => x.words).map(norm);
    for (const x of c) expect(x.words, x.id).toHaveLength(5);
    expect(w).toHaveLength(250); expect(new Set([...w, ...MUST58, ...POOL58].map(norm)).size).toBe(250 + MUST58.length + POOL58.length);
    PLAN58["3"].forEach((n, e) => expect(c.filter((x) => x.game === `G58-${e + 1}`).length).toBeGreaterThanOrEqual(n + 1));
  });
  it("il dizionario parte con 12 o 18 parole, e le quattro obbligatorie ci sono sempre", () => {
    for (const len of ["1", "2", "3"]) for (let s = 0; s < 15; s++) play(table(3 + (s % 6)), "G58", { len }, s, s % 4, (t) => {
      if (t.g!.phase !== "STUDY") return;
      const m = t.g!.d.dict.map((x: any) => x.mean); expect(m).toHaveLength(len === "1" ? 12 : 18); expect(new Set(m).size).toBe(m.length);
      for (const x of MUST58) expect(m).toContain(x);
    });
  });
  it("i segnalini avanzati restano, mai più di cinque né meno di uno a inizio lezione", () => {
    for (let s = 0; s < 40; s++) play(table(4), "G58", { len: "3" }, s, 1, (t) => { const D = t.g!.d; if (t.g!.phase === "CHOOSE") { expect(D.tokens).toBeLessThanOrEqual(5); expect(D.tokens).toBeGreaterThanOrEqual(5 - D.era); } if (t.g!.phase === "TALK") expect(D.tokens).toBeGreaterThan(0); });
  });
  it("breve e classica: vince tutta la tribù solo se capisce l'ultima parola", () => {
    const seen = new Set<boolean>();
    for (const len of ["1", "2"]) for (let s = 0; s < 40; s++) { const { g } = play(table(4), "G58", { len }, s, 0); seen.add(g.d.last); expect(g.result!.winners).toHaveLength(g.d.last ? 4 : 0); }
    expect(seen.size).toBe(2);
  });
  it("punteggio della partita esperta", () => { expect(score58([0, 0, 0, 0, 0])).toBe(0); expect(score58([1, 1, 1, 1, 0])).toBe(8); expect(score58([1, 1, 1, 0, 1])).toBe(10); expect(score58([0, 0, 0, 0, 3])).toBe(9); });
  it("tutti gli aiuti, la carta in più e la parola libera si usano davvero", () => {
    const hit = new Set<string>();
    for (let s = 0; s < 60; s++) quitters("G58", 4, s, (t) => { const D = t.g!.d; for (const k of ["dito", "penna", "alfa"]) if (D.hints[k]) hit.add(k); if (D.swapped) hit.add("carta"); if (D.used.some((x: number) => x)) hit.add("libera"); }, { len: s % 2 ? "3" : "2" });
    expect([...hit].sort()).toEqual(["alfa", "carta", "dito", "libera", "penna"]);
  });
  it("convalida i suoni", () => {
    expect(parseSound("  Lu-Lu ", [])).toBe("lu-lu");
    for (const bad of ["", "123", "<b>", "a".repeat(17)]) expect(() => parseSound(bad, [])).toThrow();
    expect(() => parseSound("LULÙ", [{ sound: "lulu" }])).toThrow();
  });
  it("chi impara non riceve mai il significato prima della fine della lezione", () => {
    for (let s = 0; s < 40; s++) play(table(5), "G58", {}, s, 2, (t, now) => {
      const g = t.g!, D = g.d;
      if (!["CHOOSE", "NAME", "HELP", "TALK"].includes(g.phase)) return;
      const m = D.order[D.turn % D.order.length];
      for (const p of [...g.players, "x"]) if (p !== m) for (const w of [...D.offer.map((x: any) => x.w), ...(D.sup && !D.hints.penna ? [D.sup.mean] : [])]) {
        // Un suono inventato può coincidere con una parola vera: si controllano i significati, non i suoni.
        const sounds = new Set(D.dict.map((x: any) => x.sound)), text = JSON.stringify(T.show(t, p, now), (k, v) => (k === "code" || k === "name" && sounds.has(String(v).toLowerCase()) ? "" : v));
        expect(text.toLowerCase()).not.toContain(`"${w.toLowerCase()}"`);
        if (w === D.sup?.mean) expect(text).not.toContain(`cioè ${w}`);
      }
    });
  });
  it("il dizionario è in ordine di parola inventata", () => {
    play(table(4), "G58", {}, 7, 0, (t, now) => {
      const b = T.viewFor(t, t.g!.players[0], now)!.blocks.find((x) => x.t === "list" && x.two) as any;
      if (!b) return;
      const words = b.items.map((x: any) => x.name);
      expect(words).toEqual([...words].sort((a, z) => a.localeCompare(z, "it")));
      expect(words.length).toBe(t.g!.d.dict.length);
    });
  });
  it("ognuno insegna almeno una volta, e mai due volte più di un altro", () => {
    for (const len of ["1", "2", "3"]) for (const n of [3, 4, 5, 6, 7, 8]) { const c: Record<string, Set<number>> = {}; play(table(n), "G58", { len }, n, 0, (t) => { const D = t.g!.d; if (t.g!.phase === "TALK") (c[D.order[D.turn % n]] ??= new Set()).add(D.turn); }); const k = Object.values(c).map((x) => x.size); expect(k).toHaveLength(n); expect(Math.max(...k) - Math.min(...k)).toBeLessThanOrEqual(1); }
  });
});

describe("Palio dei balordi", () => {
  it("trentasei personaggi con nomi, simboli e poteri diversi", () => { const r = Object.values(RACERS); expect(r).toHaveLength(36); for (const k of ["name", "symbol", "description"] as const) expect(new Set(r.map((x) => x[k])).size, k).toBe(36); });
  it("nessun testo del motore di partenza arriva ai giocatori", () => {
    for (let s = 0; s < 60; s++) play(table(3 + (s % 4)), "G59", { team: s % 2 ? "scelta" : "sorte" }, s, 1, (t, now) => { for (const p of t.g!.players) expect(JSON.stringify(T.viewFor(t, p, now))).not.toMatch(/[\u3000-\u9fff\uff00-\uffef]|undefined|NaN/); });
  }, 60_000);
  it("le scelte per la gara restano segrete fino alla partenza", () => {
    for (let s = 0; s < 40; s++) play(table(5), "G59", {}, s, 3, (t, now) => {
      const g = t.g!, S = g.d.s as GameState;
      if (g.phase !== "SELECT") return;
      for (const [i, ids] of Object.entries(S.selections)) for (const p of g.players) if (g.d.seat[Number(i)] !== p) expect(JSON.stringify(T.show(t, p, now))).not.toContain(RACERS[ids[0]].name);
    });
  });
  it("due o quattro gare, e ogni personaggio corre una volta sola", () => {
    for (const races of ["2", "4"]) for (let s = 0; s < 20; s++) { const S = play(table(4), "G59", { races }, s).g.d.s as GameState; expect(S.results).toHaveLength(Number(races)); for (const p of S.players) { expect(p.used).toHaveLength(Number(races)); expect(new Set(p.used).size).toBe(p.used.length); } }
  });
  it("due poteri che si inseguono si fermano da soli", () => {
    for (let s = 0; s < 40; s++) play(table(4), "G59", {}, s, 1, (t) => { const S = t.g!.d.s as GameState; expect(S.events.some((e) => e.type === "pause")).toBe(false); expect(S.events.filter((e) => e.race === S.race).length).toBeLessThan(1500); });
  });
  it("tutti e 36 i personaggi corrono, il loro potere scatta e ogni partita finisce", () => {
    const hit = new Set<string>();
    for (let s = 0; s < 240; s++) play(table(3 + (s % 4)), "G59", { team: s % 2 ? "scelta" : "sorte" }, s, 0, (t) => {
      const S = t.g!.d.s as GameState;
      for (const e of S.events) if (["ability", "modifier", "copy"].includes(e.type)) for (const r of S.racers) if ((r.power === r.id || r.mimic || r.id === "egg" || r.id === "twin") && e.message.startsWith(`${RACERS[r.id].name}: `)) hit.add(r.id);
    });
    expect(Object.keys(RACERS).filter((r) => !hit.has(r))).toEqual([]);
  }, 60_000);
  it("lo stato salvato resta piccolo", () => { let max = 0; for (let s = 0; s < 20; s++) play(table(6), "G59", {}, s, 1, (t) => { max = Math.max(max, JSON.stringify(t).length); }); expect(max).toBeLessThan(120_000); });

  /** Una gara preparata a mano: ogni personaggio nella casella voluta, dado deciso. */
  const race = (racers: [string, number][], die: number) => {
    let s = createGame({ names: racers.map((_, i) => `G${i}`), seed: 5 });
    s = { ...s, phase: "race", market: [], turnOrder: racers.map((r) => r[0]), queue: [], pending: null,
      racers: racers.map(([id, position], playerId) => ({ id, playerId, position, tripped: false, finished: null, eliminated: false, power: id, eggBonus: false })),
      turn: { actor: racers[0][0], number: 1, stage: "ready", rolled: null, startPosition: racers[0][1], rollCount: 0, usedMerchants: [], modifiers: 0, nextOverride: [] } };
    const o = { drawInt: () => die - 1 };
    s = applyAction(s, { type: "roll", id: "a", revision: s.revision }, o);
    return { s, pos: (id: string) => s.racers.find((r) => r.id === id)!, choose: (optionId: string) => { s = applyAction(s, { type: "choose", decisionId: s.pending!.id, optionId, id: `${s.revision}`, revision: s.revision }, o); return s; } };
  };
  it("i poteri fanno quello che dice il testo", () => {
    expect(race([["mouth", 5], ["gunk", 7], ["coach", 20]], 3).pos("gunk").eliminated).toBe(true);
    expect(race([["centaur", 5], ["coach", 7], ["legs", 20]], 4).pos("coach").position).toBe(5);
    expect(race([["coach", 5], ["banana", 7], ["legs", 20]], 4).pos("coach").tripped).toBe(true);
    expect(race([["hare", 2], ["coach", 9], ["legs", 20]], 4).pos("hare").position).toBe(8);
    expect(race([["hare", 22], ["coach", 9], ["legs", 20]], 4).pos("hare").position).toBe(22);
    expect(race([["coach", 5], ["lackey", 1], ["legs", 20]], 6).pos("lackey").position).toBe(3);
    expect(race([["coach", 5], ["inchworm", 1], ["legs", 20]], 1).pos("coach").position).toBe(5);
    expect(race([["blimp", 14], ["lackey", 1], ["romantic", 25]], 2).pos("blimp").position).toBe(19);
    expect(race([["blimp", 15], ["lackey", 1], ["romantic", 25]], 2).pos("blimp").position).toBe(16);
    expect(race([["coach", 27], ["stickler", 1], ["legs", 20]], 5).pos("coach").position).toBe(27);
  });
});
