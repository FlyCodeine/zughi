import { useEffect, useRef, useState, type ReactNode } from "react";
import { GUIDE } from "../content/guide";
import { GAMES } from "../core/games";
import { GameArt, Icon } from "./Art";
import { META, minutes, origin } from "./Setup";
import { createRoom } from "./useRoom";

/** Tutto quello che serve a chi non ha mai giocato: idea, ruoli, svolgimento, vittoria, esempio. */
export function GuideBody({ gid }: { gid: string }) {
  const m = META[gid], g = GAMES[gid], x = GUIDE[gid];
  return (
    <article className="guide">
      <header><div className="tile"><GameArt id={gid} family={m.family} /></div><div><h1 tabIndex={-1}>{m.title}</h1><p className="hint">{origin(m)}</p></div></header>
      <p className="lead">{x.idea}</p>
      <dl className="facts">
        <div><dt>Giocatori</dt><dd>Da {g.min} a {g.max}</dd></div>
        <div><dt>Durata</dt><dd>{minutes(m.time)}</dd></div>
        <div className="wide"><dt>Quanti è meglio essere</dt><dd>{x.best}</dd></div>
        <div className="wide"><dt>Cosa serve</dt><dd>{x.need}</dd></div>
      </dl>
      {x.roles && <section><h2>Chi c'è in gioco</h2><dl className="defs">{x.roles.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.text}</dd></div>)}</dl></section>}
      <section><h2>Come si gioca</h2><ol className="steps">{x.steps.map((s) => <li key={s}>{s}</li>)}</ol></section>
      <section><h2>Come si vince</h2><dl className="defs">{x.win.map((w) => <div key={w.who}><dt>{w.who}</dt><dd>{w.how[0].toUpperCase() + w.how.slice(1)}</dd></div>)}</dl></section>
      <section className="example"><h2>Per esempio</h2><p>{x.example}</p></section>
      <section><h2>Consigli</h2><ul className="rules">{x.tips.map((t) => <li key={t}>{t}</li>)}</ul></section>
    </article>
  );
}

/** Pagina aperta dalla home: prima si legge, poi si apre il tavolo. */
export function GuidePage({ gid, n, one, home, go }: { gid: string; n: number; one: boolean; home: () => void; go: (path: string, gid?: string) => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const g = GAMES[gid], first = g.modes.one && (one || !g.modes.many);
  const open = async () => {
    setBusy(true);
    setErr("");
    try { go(`/t/${await createRoom()}`, gid); }
    catch { setErr("Non riesco a creare il tavolo. Controlla la connessione e riprova."); setBusy(false); }
  };
  const many = g.modes.many && <button key="m" className={`btn big${first ? "" : " main"}`} disabled={busy} onClick={open}>{busy ? "Preparo il tavolo…" : "Apri un tavolo, un telefono a testa"}</button>;
  const single = g.modes.one && <button key="o" className={`btn big${first ? " main" : ""}`} onClick={() => go(`/g/${gid}/gioca`)}>Gioca con un solo telefono</button>;
  return (
    <main className="stage setup">
      <nav><button className="btn quiet" onClick={home}><Icon name="back" />Giochi</button></nav>
      <GuideBody gid={gid} />
      <div className="dock stack">
        {n < g.min && <p className="hint">Avete indicato {n} persone: qui ne servono almeno {g.min}.</p>}
        {err && <p className="hint bad" role="alert">{err}</p>}
        {first ? [single, many] : [many, single]}
      </div>
    </main>
  );
}

/** La stessa spiegazione sopra al tavolo o alla partita, senza lasciarli. */
export function GuideSheet({ gid, close, children }: { gid: string; close: () => void; children?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.scrollTop = 0; return () => d.close(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={`Come si gioca a ${META[gid].title}`} onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className="stage setup">
        <nav><button className="btn quiet" onClick={close}><Icon name="back" />Indietro</button></nav>
        <GuideBody gid={gid} />
        {children && <div className="dock stack">{children}</div>}
      </div>
    </dialog>
  );
}
