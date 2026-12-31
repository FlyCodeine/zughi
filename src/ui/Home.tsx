import { useState } from "react";
import { Icon } from "./Art";
import { SOON, minutes, origin, range } from "./Setup";
import { FAMILY, Shelf } from "./Shelf";
import { createRoom } from "./useRoom";
import type { Plan } from "./App";

export function Home({ plan, setPlan, go }: { plan: Plan; setPlan: (p: Plan) => void; go: (path: string, gid?: string) => void }) {
  const { n, one, mins } = plan;
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const set = (p: Partial<Plan>) => setPlan({ ...plan, ...p });
  const create = async () => {
    setBusy(true);
    setErr("");
    try { go(`/t/${await createRoom()}`); }
    catch { setErr("Non riesco a creare il tavolo. Controlla la connessione e riprova."); setBusy(false); }
  };
  return (
    <main className="home">
      <header className="hero">
        <h1>Zughi</h1>
        <p>In veneto vuol dire giochi. A ruoli, tempo e voti pensa il telefono.</p>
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
            <div className="join">
              <label htmlFor="codice">Hai già una sigla?</label>
              <input id="codice" placeholder="LUNA" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z]/g, "").slice(0, 4))} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              <button className="btn" disabled={code.length !== 4}>Entra</button>
            </div>
          </form>
          {err && <p className="hint bad" role="alert">{err}</p>}
        </section>
      )}

      <Shelf n={n} one={one} mins={mins} title={one ? "Passandovi il telefono" : undefined} onPick={(id) => go(`/g/${id}`)} />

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
