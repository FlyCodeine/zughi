import { useEffect, useRef, useState, type ReactNode } from "react";
import { BRIEF, fit } from "../content/breve";
import { GUIDE } from "../content/guide";
import { GAMES } from "../core/games";
import { GameArt, Icon } from "./Art";
import { META, origin } from "./Setup";
import { Facts } from "./Shelf";
import { createRoom } from "./useRoom";

/** Le tre mosse e il traguardo: basta questo per cominciare. */
export const Moves = ({ gid }: { gid: string }) => (
  <div className="moves"><ol>{BRIEF[gid].do.map((s) => <li key={s}>{s}</li>)}</ol><p><Icon name="flag" /><span><strong>Chi vince? </strong>{BRIEF[gid].win}</span></p></div>
);

/** Il parere sul numero di persone: colore, icona e motivo. */
function Verdict({ gid, n }: { gid: string; n: number }) {
  const g = GAMES[gid], [lo, hi] = BRIEF[gid].top, f = fit(gid, n, g.min, g.max), best = `Il massimo è ${lo === hi ? `in ${lo}` : hi === g.max && hi > 20 ? `da ${lo} in su` : `da ${lo} a ${hi}`}.`;
  return <p className="verdict" data-fit={f.how}><Icon name={f.how === "top" ? "check" : f.how === "ok" ? "warn" : "no"} /><span><strong>{f.how === "top" ? `In ${n} siete perfetti.` : f.how === "ok" ? `In ${n} si può, ma…` : `In ${n} no.`}</strong> {f.why} {f.how !== "top" && best}</span></p>;
}

const More = ({ title, children }: { title: string; children: ReactNode }) => <details className="more"><summary>{title}</summary><div>{children}</div></details>;

/** Prima l'essenziale, in una schermata. Regole complete, ruoli, punti ed esempio si aprono a richiesta. */
export function GuideBody({ gid, n }: { gid: string; n: number }) {
  const m = META[gid], g = GAMES[gid], x = GUIDE[gid];
  return (
    <article className="guide">
      <header><div className="tile"><GameArt id={gid} family={m.family} /></div><div><h1 tabIndex={-1}>{m.title}</h1><p className="facts"><Facts gid={gid} /><span><Icon name="phone" />{g.modes.one ? (g.modes.many ? "Anche con uno solo" : "Uno per tutti") : "Uno a testa"}</span></p></div></header>
      <p className="lead">{x.idea}</p>
      {n >= 3 && <Verdict gid={gid} n={n} />}
      <section><h2>Come si gioca</h2><Moves gid={gid} /></section>
      {x.cases && <section className="cases"><h2>{x.cases.title}</h2><p>{x.cases.note}</p><ul>{x.cases.items.map((c) => <li key={c.tag} data-tone={c.tone}><h3><Icon name={c.tone === "ok" ? "check" : c.tone === "bad" ? "close" : "warn"} />{c.tag}</h3><p>{c.text}</p><dl>{c.out.map(([who, what]) => <div key={who}><dt>{who}</dt><dd>{what}</dd></div>)}</dl></li>)}</ul><p>{x.cases.more}</p></section>}
      {x.samples && <section className="samples"><h2>{x.samples.title}</h2><p className="hint">{x.samples.note}</p><ul>{x.samples.items.map((s) => <li key={s.text}><b>{s.tag}</b><strong>{s.text}</strong><span>{s.how}</span></li>)}</ul></section>}
      <section className="mores">
        <More title="Un esempio"><p>{x.example}</p></More>
        {x.roles && <More title="Chi c'è in gioco"><dl className="defs">{x.roles.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.text}</dd></div>)}</dl></More>}
        <More title="Regole complete"><ol className="steps">{x.steps.map((s) => <li key={s}>{s}</li>)}</ol></More>
        <More title="Punti e vittoria"><dl className="defs">{x.win.map((w) => <div key={w.who}><dt>{w.who}</dt><dd>{w.how[0].toUpperCase() + w.how.slice(1)}</dd></div>)}</dl></More>
        <More title="Cosa serve e consigli"><p>{x.need}</p><p>{x.best}</p><ul className="rules">{x.tips.map((t) => <li key={t}>{t}</li>)}</ul></More>
      </section>
      <p className="hint">{origin(m)}</p>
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
      <GuideBody gid={gid} n={n} />
      <div className="dock stack">
        {err && <p className="hint bad" role="alert">{err}</p>}
        {first ? [single, many] : [many, single]}
      </div>
    </main>
  );
}

/** La stessa spiegazione sopra al tavolo o alla partita, senza lasciarli. */
export function GuideSheet({ gid, n, close, children }: { gid: string; n: number; close: () => void; children?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.scrollTop = 0; return () => d.close(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={`Come si gioca a ${META[gid].title}`} onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className="stage setup">
        <nav><button className="btn quiet" onClick={close}><Icon name="back" />Indietro</button></nav>
        <GuideBody gid={gid} n={n} />
        {children && <div className="dock stack">{children}</div>}
      </div>
    </dialog>
  );
}
