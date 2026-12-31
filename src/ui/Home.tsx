import { useState } from "react";
import { GAMES } from "../core/games";
import { tavoli } from "../core/tables";
import { Icon } from "./Art";
import { GameCard, META, READY, SOON, minutes, origin, range } from "./Setup";
import { createRoom } from "./useRoom";
import type { Plan } from "./App";

const FAMILY: Record<string, string> = { risate: "Per ridere forte", ruoli: "Ruoli segreti", parole: "Parole e disegni", compagnia: "Per conoscersi", bluff: "Bluff e intuito", gruppi: "Grandi gruppi", nuovi: "Da provare", tavolo: "Carte, dadi e corse" };
const longest = (t: string) => Number(t.match(/–(\d+)/)?.[1] ?? 99);

export function Home({ plan, setPlan, go }: { plan: Plan; setPlan: (p: Plan) => void; go: (path: string, gid?: string) => void }) {
  const { n, one, mins } = plan;
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const set = (p: Partial<Plan>) => setPlan({ ...plan, ...p });
  const why = (id: string) => {
    const g = GAMES[id];
    if (one && !g.modes.one) return "Serve un telefono a testa";
    if (!one && !g.modes.many) return "Si gioca con un solo telefono";
    if (n < g.min) return `Servono almeno ${g.min} persone`;
    return undefined;
  };
  const games = [...READY].sort((a, b) => {
    const s = (m: typeof a) => (why(m.id) ? 1000 : 0) + (longest(m.time) > mins ? 200 : 0) + (n > GAMES[m.id].max ? 100 : 0) + Math.min(99, Math.abs(m.ideal - n));
    return s(a) - s(b) || a.id.localeCompare(b.id);
  });
  // Le famiglie seguono l'ordine del loro gioco più adatto.
  const groups = [...new Set(games.map((m) => m.family))].map((f) => [f, games.filter((m) => m.family === f)] as const);
  const create = async () => {
    setBusy(true);
    setErr("");
    try { go(`/t/${await createRoom()}`); }
    catch { setErr("Non riesco a creare il tavolo. Controlla la connessione e riprova."); setBusy(false); }
  };
  const split = (id: string) => { const g = GAMES[id]; return n > g.max ? tavoli(n, g.min, META[id].ideal, g.max) : []; };
  return (
    <main className="home">
      <header className="hero">
        <h1>Zughi</h1>
        <p>In veneto vuol dire giochi. Sceglietene uno e guardatevi in faccia: a ruoli, tempo e voti pensa il telefono.</p>
      </header>

      <section className="ask" aria-label="Chi gioca">
        <div className="stepper">
          <span id="quanti">Siete in</span>
          <button aria-label="Uno in meno" disabled={n <= 3} onClick={() => set({ n: n - 1 })}><Icon name="minus" /></button>
          <input aria-labelledby="quanti" inputMode="numeric" value={n || ""} onChange={(e) => set({ n: Math.min(99, Number(e.target.value.replace(/\D/g, ""))) })} onBlur={() => set({ n: Math.max(3, n) })} />
          <button aria-label="Uno in più" disabled={n >= 99} onClick={() => set({ n: n + 1 })}><Icon name="plus" /></button>
        </div>
        <div className="seg" role="group" aria-label="Telefoni">
          <button aria-pressed={!one} onClick={() => set({ one: false })}>Un telefono a testa</button>
          <button aria-pressed={one} onClick={() => set({ one: true })}>Un telefono per tutti</button>
        </div>
        <div className="seg" role="group" aria-label="Tempo">
          {[[15, "15 minuti"], [30, "Mezz'ora"], [99, "Senza fretta"]].map(([v, l]) => <button key={v} aria-pressed={mins === v} onClick={() => set({ mins: Number(v) })}>{l}</button>)}
        </div>
      </section>

      {!one && (
        <section className="doors">
          <button className="btn main big" disabled={busy} onClick={() => create()}>{busy ? "Preparo il tavolo…" : "Apri un tavolo"}</button>
          <form onSubmit={(e) => { e.preventDefault(); if (code.length === 4) go(`/t/${code}`); }}>
            <label htmlFor="codice">Hanno già aperto un tavolo?</label>
            <div className="join">
              <input id="codice" placeholder="Sigla" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z]/g, "").slice(0, 4))} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              <button className="btn" disabled={code.length !== 4}>Entra</button>
            </div>
          </form>
          {err && <p className="hint bad" role="alert">{err}</p>}
        </section>
      )}

      <div><h2>{one ? "Da giocare passandovi il telefono" : "Da giocare adesso"}</h2><p className="hint">Tocca una carta per leggere come si gioca.</p></div>
      {groups.map(([f, list]) => (
        <section key={f} className="family">
          <h3>{FAMILY[f]}</h3>
          <div className="deck">
            {list.map((m) => {
              const t = split(m.id);
              return (
                <div key={m.id}>
                  <GameCard m={m} why={why(m.id)} onClick={() => go(`/g/${m.id}`)} />
                  {!why(m.id) && t.length > 0 && <p className="split">{t.length} tavoli da {[...new Set(t)].join(" o ")}</p>}
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <details className="soon">
        <summary>Altri {SOON.length} giochi in arrivo</summary>
        {Object.entries(FAMILY).filter(([f]) => SOON.some((m) => m.family === f)).map(([f, label]) => (
          <section key={f}><h3>{label}</h3><ul>{SOON.filter((m) => m.family === f).map((m) => <li key={m.id}><strong>{m.title}</strong><span>{m.blurb}</span><small>{range(m)} persone, {minutes(m.time)}{m.from ? `. ${origin(m)}` : ""}</small></li>)}</ul></section>
        ))}
      </details>
      <footer><p>Niente account e niente pubblicità. I tavoli si cancellano da soli dopo sei ore di inattività.</p><p>I titoli dei giochi citati sono dei rispettivi editori. Zughi non è collegato a loro.</p></footer>
    </main>
  );
}
