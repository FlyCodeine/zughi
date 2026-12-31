import type { Block, Ctx, G } from "./types";
import { nm, no } from "./kit";

/** Testo scritto da una persona: una riga sola, senza caratteri invisibili. */
export function line(raw: unknown, max: number): string {
  const s = [...String(raw ?? "").normalize("NFKC").replace(/[\p{Cc}\p{Cs}\p{Co}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, max).join("").trim();
  if (!s) no("Scrivi qualcosa", "EMPTY");
  return s;
}
export const cap = (s: string) => (s ? s[0].toLocaleUpperCase("it-IT") + s.slice(1) : s);
export const waiting = (g: G, ids: string[]): Block[] => (ids.length ? [{ t: "list", title: "Mancano", items: ids.map((p) => ({ name: nm(g, p) })) }] : []);
/** Tutti hanno finito. Chi è scollegato si aspetta fino alla scadenza. */
export const allDone = (g: G, done: (p: string) => boolean) => g.players.every(done);
/** Spostamenti a caso, mai lo stesso due volte di fila: così i fogli girano fra tutti. */
export function hops(n: number, steps: number, ctx: Pick<Ctx, "rnd">): number[] {
  const out: number[] = [];
  let bag: number[] = [];
  for (let i = 0; i < steps; i++) {
    if (!bag.length) bag = Array.from({ length: n }, (_, k) => k);
    const ok = bag.filter((x) => x !== out.at(-1)), x = (ok.length ? ok : bag)[ctx.rnd((ok.length ? ok : bag).length)];
    bag.splice(bag.indexOf(x), 1);
    out.push(x);
  }
  return out;
}
/** Il più votato; in parità si tira a sorte. */
export function favourite(votes: Record<string, string>, ctx: Pick<Ctx, "rnd">): number {
  const c = new Map<string, number>();
  for (const v of Object.values(votes)) c.set(v, (c.get(v) ?? 0) + 1);
  const max = Math.max(0, ...c.values()), top = [...c].filter(([, n]) => n === max).map(([k]) => k);
  return top.length ? Number(top[ctx.rnd(top.length)]) : -1;
}
