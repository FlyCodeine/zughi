import { describe, expect, it } from "vitest";
import { quarta } from "../src/content/quarta";
import { decode, encode, MAX_DRAW, thin, validDraw } from "../src/core/draw";
import { gains } from "../src/core/games/duello";
import { phrase, tidy } from "../src/core/games/g60";
import { fill } from "../src/core/games/g62";
import { words } from "../src/core/games/g64";
import { hops } from "../src/core/testi";
import * as T from "../src/core/table";
import { play, seeded, table } from "./bot";

describe("testi", () => {
  it("mazzi senza doppioni e con abbastanza carte", () => {
    const by = new Map<string, string[]>();
    for (const c of quarta) by.set(c.game, [...(by.get(c.game) ?? []), c.text]);
    for (const [k, l] of by) expect(new Set(l.map((x) => x.toLowerCase())).size, k).toBe(l.length);
    expect(new Set(quarta.map((c) => c.id)).size).toBe(quarta.length);
    expect(by.get("G62-B")!.length).toBeGreaterThanOrEqual(10 * 7 + 40);
    for (const x of by.get("G62-N")!) expect(x.split("____").length, x).toBe(2);
  });
});

describe("disegni", () => {
  it("andata e ritorno senza perdere punti", () => {
    const s = [{ c: 3, w: 1, p: [[0, 0], [511, 511], [12, 400]] as [number, number][] }, { c: 0, w: 2, p: [[7, 9]] as [number, number][] }];
    expect(validDraw(encode(s))).toBe(true);
    expect(decode(encode(s))).toEqual(s);
  });
  it("respinge tutto il resto", () => {
    for (const x of ["", "00", "80AAA", "03AAA", "00AA", "00AAA.", "<svg>", "00A A", `00${"AAA".repeat(MAX_DRAW)}`, undefined, 5]) expect(validDraw(x)).toBe(false);
  });
  it("semplifica una linea dritta e tiene gli angoli", () => {
    expect(thin(Array.from({ length: 50 }, (_, i) => [i, i]))).toEqual([[0, 0], [49, 49]]);
    expect(thin([[0, 0], [50, 0], [100, 0], [100, 50], [100, 100]])).toEqual([[0, 0], [100, 0], [100, 100]]);
  });
  it("un disegno pieno entra nel messaggio e l'album intero nella memoria della stanza", () => {
    const big = `00${"AAA".repeat(Math.floor((MAX_DRAW - 2) / 3))}`;
    expect(validDraw(big)).toBe(true);
    expect(JSON.stringify({ t: "act", phase: "x".repeat(40), a: { k: "draw", v: big } }).length).toBeLessThan(9000);
    const t = table(12);
    let max = 0;
    play(t, "G19", {}, 3, 0, (t) => { for (const b of t.g!.d.books ?? []) for (const x of b) if (x?.t === "draw") x.v = big; max = Math.max(max, JSON.stringify(t).length); });
    expect(max).toBeGreaterThan(200_000);
    expect(max).toBeLessThan(1_500_000);
  });
});

describe("Chi, cosa, dove, quando", () => {
  it("sistema maiuscole, punti e attacchi", () => {
    expect(tidy("quando", "Di notte.")).toBe("di notte");
    expect(tidy("chi", "Luca")).toBe("Luca");
    expect(tidy("chi", "Il prete")).toBe("il prete");
    expect(tidy("chi", "L'amico")).toBe("l'amico");
    expect(tidy("chi", "Ilaria")).toBe("Ilaria");
    expect(tidy("quando", "Natale")).toBe("Natale");
    expect(tidy("con", "Mario")).toBe("con Mario");
    expect(tidy("perche", "gli andava")).toBe("perché gli andava");
    expect(tidy("perche", "Perchè no")).toBe("perché no");
    expect(tidy("perche", "Perché no")).toBe("perché no");
  });
  it("compone frasi leggibili", () => {
    expect(phrase(["chi", "cosa", "come", "quando", "dove"], ["Il prete", "Balla.", "Nudo", "Ieri", "In chiesa"])).toBe("Il prete, ieri, in chiesa, balla nudo.");
    expect(phrase(["chi", "con", "cosa", "come", "quando", "dove", "perche", "gente"], ["la nonna", "un cane", "ruba", "di nascosto", "a Natale", "in posta", "era gratis", "ancora?"])).toBe("La nonna con un cane, a Natale, in posta, ruba di nascosto, perché era gratis. E la gente disse: «Ancora?»");
  });
  it("il foglio cambia mano a ogni domanda", () => {
    for (let s = 0; s < 40; s++) { const h = hops(3 + (s % 8), 8, { rnd: seeded(s) }); for (let i = 1; i < h.length; i++) expect(h[i]).not.toBe(h[i - 1]); }
  });
});

describe("Telefono disegnato", () => {
  it("nessuno lavora due volte sullo stesso album", () => {
    for (const n of [3, 4, 5, 8, 12]) for (let s = 0; s < 8; s++) {
      const t = table(n);
      let seen = false;
      play(t, "G19", {}, s, 0, (t) => { const D = t.g!.d; if (t.g!.phase !== "SHOW" || seen) return; seen = true; for (const b of D.books) { const by = b.filter(Boolean).map((x: any) => x.by).filter(Boolean); expect(new Set(by).size).toBe(by.length); } });
      expect(seen).toBe(true);
    }
  });
});

describe("sfide", () => {
  it("punti: uno a voto, due in più per il cappotto", () => {
    expect(gains(3, 1)).toEqual([3, 1]); expect(gains(3, 0)).toEqual([5, 0]); expect(gains(1, 0)).toEqual([1, 0]); expect(gains(0, 0)).toEqual([0, 0]);
  });
  it("prima del voto nessuno vede di chi sono le risposte", () => {
    for (const gid of ["G61", "G64"]) for (let s = 0; s < 6; s++) play(table(5), gid, {}, s, 0, (t, now) => {
      const g = t.g!; if (g.phase !== "VOTE") return;
      const D = g.d, x = D.duels[D.i];
      for (const p of g.players) for (const b of T.viewFor(t, p, now)!.blocks) if (b.t === "choose" || b.t === "card") expect(JSON.stringify(b)).not.toMatch(/Gio ?\d/);
      expect(x.who[0]).not.toBe(x.who[1]);
    });
  });
  it("le parole si spezzano senza perdere accenti e apostrofi", () => {
    expect(words("L'amico di papà, un po' strano!")).toEqual(["l'amico", "di", "papà", "un", "po'", "strano"]);
  });
  it("il mucchio non contiene parole proprie", () => {
    const own: Record<string, Set<string>> = {};
    play(table(4), "G64", {}, 2, 0, (t) => { const X = t.g!.d.x; if (t.g!.phase !== "WRITE") return; for (const p of t.g!.players) { own[p] = new Set((X.ice[p] ?? []).flatMap(words)); const others = new Set(Object.keys(X.ice).filter((q) => q !== p).flatMap((q) => X.ice[q].flatMap(words))); for (const w of X.pool[p].slice(0, -22)) expect(others.has(w)).toBe(true); } });
    expect(Object.keys(own).length).toBe(4);
  });
});

describe("Carte cattive", () => {
  it("riempie il buco con la maiuscola giusta", () => {
    expect(fill("È colpa di ____.", "un clown")).toBe("È colpa di un clown.");
    expect(fill("Che odore ha? ____.", "un clown")).toBe("Che odore ha? Un clown.");
    expect(fill("La causa: ____.", "Un clown.")).toBe("La causa: Un clown.");
    expect(fill("Prezzo ____.", "$& soldi")).toBe("Prezzo $& soldi.");
  });
  it("nessuna carta in due mani, e il giudice non vede i nomi", () => {
    for (const n of [3, 10]) for (let s = 0; s < 5; s++) play(table(n), "G62", { goal: "7" }, s, 0, (t, now) => {
      const g = t.g!, all = Object.values(g.d.hand as Record<string, string[]>).flat();
      expect(new Set(all).size).toBe(all.length);
      if (g.phase === "JUDGE") expect(JSON.stringify(T.viewFor(t, g.d.judge, now)!.blocks)).not.toMatch(/Gio ?\d/);
    });
  });
});

describe("Magliette orribili", () => {
  it("vince sempre una maglietta rimasta in piedi", () => {
    for (let s = 0; s < 10; s++) { const t = table(6); play(t, "G63", {}, s, 0); expect(T.viewFor(t, t.host, 0)!.ended).toBeTruthy(); }
  });
});
