/** Disegni compatti: ogni tratto è colore, spessore e punti da tre caratteri su un foglio 512 × 512. */
export type Stroke = { c: number; w: number; p: [number, number][] };
export const INKS = ["#10241a", "#ffffff", "#c62828", "#f2a11f", "#2e8b57", "#2457a6", "#8a5a33", "#ef7fa8", "#7b3fa0", "#18a3a3", "#8b8f94"];
/** Colori offerti a chi disegna liberamente. */
export const PALETTE = 8;
export const INK_NAMES = ["Nero", "Gomma", "Rosso", "Arancio", "Verde", "Blu", "Marrone", "Rosa", "Viola", "Turchese", "Grigio"];
export const WIDTHS = [5, 14, 38];
export const MAX_DRAW = 8000;
const A = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const SHAPE = /^[0-9a][0-2](?:[\w-]{3})+(?:\.[0-9a][0-2](?:[\w-]{3})+)*$/;
const lim = (n: number) => Math.max(0, Math.min(511, Math.round(n)));

export const validDraw = (s: unknown): s is string => typeof s === "string" && s.length <= MAX_DRAW && SHAPE.test(s);
export const encode = (list: Stroke[]) => list.filter((s) => s.p.length).map((s) => `${s.c.toString(36)}${s.w}${s.p.map(([x, y]) => { const n = lim(x) * 512 + lim(y); return A[n >> 12] + A[(n >> 6) & 63] + A[n & 63]; }).join("")}`).join(".");
export function decode(s: string): Stroke[] {
  if (!validDraw(s)) return [];
  return s.split(".").map((t) => ({
    c: parseInt(t[0], 36), w: Number(t[1]),
    p: Array.from({ length: (t.length - 2) / 3 }, (_, i) => { const [a, b, c] = [...t.slice(2 + i * 3, 5 + i * 3)].map((x) => A.indexOf(x)), n = a * 4096 + b * 64 + c; return [n >> 9, n & 511] as [number, number]; }),
  }));
}
/** Curva morbida che passa per i punti medi. */
export function path(p: [number, number][]): string {
  if (p.length === 1) return `M${p[0][0]} ${p[0][1]}l0 .01`;
  let out = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) out += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
  return `${out}L${p.at(-1)![0]} ${p.at(-1)![1]}`;
}
/** Toglie i punti che non cambiano la forma (Ramer, Douglas e Peucker). */
export function thin(p: [number, number][], tol = 1.6): [number, number][] {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p.at(-1)!, len = Math.hypot(bx - ax, by - ay);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const h = len ? Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / len : Math.hypot(p[i][0] - ax, p[i][1] - ay);
    if (h > far) { far = h; at = i; }
  }
  return far <= tol ? [p[0], p.at(-1)!] : [...thin(p.slice(0, at + 1), tol).slice(0, -1), ...thin(p.slice(at), tol)];
}
