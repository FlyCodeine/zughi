/** Divide un gruppo in tavoli: resta unito finché rientra nel massimo. */
export function tavoli(n: number, min: number, ideale: number, max: number, piccoli = false): number[] {
  if (![n, min, ideale, max].every(Number.isInteger) || n < 3 || n > 99 || min < 3 || min > ideale || ideale > max || max > 99) return [];
  const lo = Math.ceil(n / max), hi = Math.floor(n / min);
  if (lo > hi) return [];
  let k = lo;
  if (piccoli || n > max)
    for (let t = lo + 1; t <= hi; t++) if (Math.abs(t * ideale - n) < Math.abs(k * ideale - n)) k = t;
  return Array.from({ length: k }, (_, i) => Math.floor(n / k) + Number(i < n % k));
}
