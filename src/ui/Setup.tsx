import type { OptionDef } from "../core/types";
import { GAMES } from "../core/games";
import catalogo from "../content/catalogo.json";
import { SUIT, SuitArt } from "./Art";

export type Meta = (typeof catalogo)[number];
export const META: Record<string, Meta> = Object.fromEntries(catalogo.map((c) => [c.id, c]));
export const READY = catalogo.filter((c) => GAMES[c.id]);
export const SOON = catalogo.filter((c) => !GAMES[c.id]);
export const range = (c: { min: number; max: number }) => `${c.min}–${c.max}`;
export const minutes = (s: string) => (/^[\d–]+$/.test(s) ? `${s} min` : s.replace("/manche", " min a manche").replace("/causa", " min a causa").replace(" gg", " giorni").replace(/ h/g, " ore").replace("1 ore", "1 ora"));

export function GameCard({ m, onClick, why, on }: { m: Meta; onClick?: () => void; why?: string; on?: boolean }) {
  const suit = SUIT[m.family];
  return (
    <button className="gamecard" onClick={onClick} data-dim={why ? "" : undefined} aria-pressed={on}>
      <span className={`corner ${suit}`}><span className="sr">Giocatori: </span>{range(GAMES[m.id])}</span>
      <SuitArt suit={suit} />
      <strong>{m.title}</strong>
      <span className="blurb">{why ?? m.blurb}</span>
      <span className="time">{minutes(m.time)}</span>
    </button>
  );
}

export function Options({ gid, n, one, value, onChange }: { gid: string; n: number; one: boolean; value: Record<string, string>; onChange: (v: Record<string, string>) => void }) {
  const list = GAMES[gid].options.filter((o: OptionDef) => !o.when || o.when(n, one));
  if (!list.length) return null;
  return (
    <div className="opts">
      {list.map((o) => (
        <fieldset key={o.id}>
          <legend>{o.label}</legend>
          {o.help && <p className="hint">{o.help}</p>}
          <div className="seg wrap">{o.choices.map((c) => <button type="button" key={c.v} aria-pressed={(value[o.id] ?? o.def) === c.v} onClick={() => onChange({ ...value, [o.id]: c.v })}>{c.label}</button>)}</div>
        </fieldset>
      ))}
    </div>
  );
}

export const Rules = ({ gid }: { gid: string }) => <ul className="rules">{GAMES[gid].how.map((h) => <li key={h}>{h}</li>)}</ul>;
