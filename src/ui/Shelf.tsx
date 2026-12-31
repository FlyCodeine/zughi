import { useState } from "react";
import { advice, BRIEF, fit, type Fit } from "../content/breve";
import { GAMES } from "../core/games";
import { tavoli } from "../core/tables";
import { GameArt, Icon } from "./Art";
import { META, minutes, READY, type Meta } from "./Setup";

export const FAMILY: Record<string, string> = { risate: "Per ridere", ruoli: "Ruoli segreti", parole: "Parole e disegni", compagnia: "Per conoscersi", bluff: "Bluff e intuito", gruppi: "In tanti", tavolo: "Carte, dadi e corse", nuovi: "Da provare" };
const FIRST = 8;
/** Durata massima in minuti. I giochi che vanno avanti in sottofondo non contano. */
const longest = (t: string) => (/h|gg/.test(t) ? 0 : Number(t.match(/–(\d+)/)?.[1] ?? 0));
type Item = { m: Meta; how: Fit; why?: string; far: number };

/** Quanto è adatto un gioco, contando anche telefoni, tempo e tavoli separati. */
function judge(m: Meta, n: number, one: boolean, mins: number, here: boolean): Item {
  const g = GAMES[m.id], [lo, hi] = BRIEF[m.id].top, far = Math.max(0, lo - n, n - hi) * 100 + Math.abs((lo + hi) / 2 - n);
  if (one && !g.modes.one) return { m, how: "no", why: "Serve un telefono a testa.", far };
  if (!one && !g.modes.many) return { m, how: here ? "no" : "ok", why: "Si gioca con un solo telefono, da passarsi.", far };
  if (n > g.max && !here) { const t = tavoli(n, g.min, m.ideal, g.max); if (t.length) return { m, how: "ok", why: `Dividetevi in ${t.length} tavoli da ${[...new Set(t)].join(" o ")}.`, far }; }
  const f = fit(m.id, n, g.min, g.max);
  if (f.how === "top" && longest(m.time) > mins) return { m, how: "ok", why: `Dura di più: ${minutes(m.time)}.`, far };
  return { m, ...f, far };
}

export const Facts = ({ gid }: { gid: string }) => { const g = GAMES[gid]; return <><span><Icon name="people" />{g.min}–{g.max}<span className="sr"> persone</span></span><span><Icon name="clock" />{minutes(META[gid].time)}</span></>; };

function Row({ x, on, onClick }: { x: Item; on: boolean; onClick: () => void }) {
  return (
    <li><button className="gamerow" data-fit={x.how} aria-pressed={on || undefined} onClick={onClick}>
      <GameArt id={x.m.id} family={x.m.family} />
      <span className="what"><strong>{x.m.title}</strong><span>{x.m.blurb}</span>{x.why && <em><Icon name={x.how === "no" ? "no" : "warn"} />{x.why}</em>}<small><Facts gid={x.m.id} /></small></span>
      <Icon name={on ? "check" : "next"} />
    </button></li>
  );
}

/** Lo scaffale dei giochi, ordinato per quanto rendono con le persone che siete. Con `here` conta solo questo tavolo. */
export function Shelf({ n, one = false, mins = 999, here = false, title, sel, onPick }: { n: number; one?: boolean; mins?: number; here?: boolean; title?: string; sel?: string; onPick: (id: string) => void }) {
  const [fam, setFam] = useState(""), [all, setAll] = useState(false);
  const size = Math.max(here ? 1 : 3, n), pool = READY.map((m) => judge(m, size, one, mins, here)).sort((a, b) => a.far - b.far || a.m.title.localeCompare(b.m.title));
  const list = pool.filter((x) => !fam || x.m.family === fam), of = (h: Fit) => list.filter((x) => x.how === h), top = of("top"), ok = of("ok"), no = of("no");
  const rows = (l: Item[]) => <ul className="shelf">{l.map((x) => <Row key={x.m.id} x={x} on={x.m.id === sel} onClick={() => onPick(x.m.id)} />)}</ul>;
  // Se di perfetti ce ne sono pochi si mostrano subito anche gli altri, ma accorciati allo stesso modo.
  const few = top.length < 3, cut = (l: Item[]) => (all ? l : l.slice(0, FIRST)), shown = cut(top), maybe = few ? cut(ok) : ok, more = top.length - shown.length || ok.length - maybe.length, alone = here && n < 3;
  return (
    <section className="games">
      <div><h2>{title ?? (top.length ? `Siete in ${size}: giocate a questi` : `Siete in ${size}`)}</h2><p className="hint">{alone ? "Aspetta che si siedano almeno in tre: poi qui trovi i giochi adatti a voi." : advice(size)}</p></div>
      <div className="chips" role="group" aria-label="Tipo di gioco">
        {[["", "Tutti"], ...Object.entries(FAMILY).filter(([f]) => READY.some((m) => m.family === f))].map(([f, l]) => <button key={f} aria-pressed={fam === f} onClick={() => { setFam(f); setAll(false); }}>{l}</button>)}
      </div>
      {top.length > 0 ? rows(shown) : !alone && <p>Qui niente rende al massimo in {size}{ok.length ? ", ma questi si possono fare lo stesso" : ""}.</p>}
      {!few && more > 0 && <button className="btn" onClick={() => setAll(true)}>Mostra altri {more}</button>}
      {ok.length > 0 && <details key={`ok${few}`} open={few}><summary>Si può fare, ma… <b>{ok.length}</b></summary>{rows(maybe)}{few && more > 0 && <button className="btn wide" onClick={() => setAll(true)}>Mostra altri {more}</button>}</details>}
      {no.length > 0 && <details><summary>Non adesso <b>{no.length}</b></summary>{rows(no)}</details>}
    </section>
  );
}
