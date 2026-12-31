import type { OptionDef } from "../core/types";
import { GAMES } from "../core/games";
import catalogo from "../content/catalogo.json";
import { GameArt, SUIT } from "./Art";

export type Meta = Omit<(typeof catalogo)[number], "from"> & { from?: string };
export const META: Record<string, Meta> = Object.fromEntries(catalogo.map((c) => [c.id, c]));
export const READY: Meta[] = catalogo.filter((c) => GAMES[c.id]);
export const SOON: Meta[] = catalogo.filter((c) => !GAMES[c.id]);
export const range = (c: { min: number; max: number }) => `${c.min}–${c.max}`;
export const minutes = (s: string) => (/^[\d–]+$/.test(s) ? `${s} min` : s.replace("/manche", " min a manche").replace("/causa", " min a causa").replace(" gg", " giorni").replace(/ h/g, " ore").replace("1 ore", "1 ora"));

/** Giochi di gruppo che si tramandano, senza un'edizione da citare. */
const FOLK = new Set(["G01", "G03", "G23", "G24", "G60"]);
export const origin = (m: Meta) => (m.from ? `Ispirato a “${m.from}”` : FOLK.has(m.id) ? "Gioco tradizionale" : "Gioco di gruppo");

export function GameCard({ m, onClick, why, on }: { m: Meta; onClick?: () => void; why?: string; on?: boolean }) {
  const suit = SUIT[m.family];
  return (
    <button className="gamecard" onClick={onClick} data-dim={why ? "" : undefined} aria-pressed={on}>
      <span className={`corner ${suit}`}><span className="sr">Giocatori: </span>{range(GAMES[m.id])}</span>
      <GameArt id={m.id} family={m.family} />
      <strong>{m.title}</strong>
      <span className="blurb">{why ?? m.blurb}</span>
      <span className="from">{origin(m)}</span>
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
