import { useEffect, useState } from "react";
import { GAMES } from "../core/games";
import { cleanName } from "../core/table";
import { unlockAudio } from "../device/device";
import { Icon } from "./Art";
import { Cover, Stage } from "./Play";
import { META, Options, Rules } from "./Setup";
import { useLocal } from "./useLocal";

const saved = (): string[] => { try { return JSON.parse(localStorage.getItem("nomi") ?? "[]"); } catch { return []; } };

export function LocalSetup({ gid, n, home }: { gid: string; n: number; home: () => void }) {
  const g = GAMES[gid], crowd = gid === "G23" || gid === "G24"; // Qui basta quante persone siete.
  const count = Math.min(Math.max(n, g.min), g.max);
  const [names, setNames] = useState(() => Array.from({ length: count }, (_, i) => saved()[i] ?? ""));
  const [opts, setOpts] = useState<Record<string, string>>({}), [on, setOn] = useState(false), [err, setErr] = useState("");
  const full = names.map((x, i) => x.trim() || `Giocatore ${i + 1}`);
  if (on) return <LocalPlay names={full} gid={gid} opts={opts} home={home} />;
  const start = () => {
    const seen = new Set<string>();
    for (const x of full) { const k = cleanName(x).toLocaleLowerCase("it-IT"); if (seen.has(k)) return setErr(`«${x}» compare due volte`); seen.add(k); }
    localStorage.setItem("nomi", JSON.stringify(names));
    unlockAudio();
    setOn(true);
  };
  return (
    <main className="stage setup">
      <nav><button className="btn quiet" onClick={home}><Icon name="back" />Giochi</button></nav>
      <header><h1>{META[gid].title}</h1></header>
      <Rules gid={gid} />
      <Options gid={gid} n={names.length} one value={opts} onChange={setOpts} />
      {!crowd && (
        <fieldset className="names">
          <legend>Chi gioca, in ordine di posto</legend>
          {names.map((x, i) => (
            <div key={i}>
              <input aria-label={`Nome ${i + 1}`} placeholder={`Giocatore ${i + 1}`} value={x} maxLength={20} onChange={(e) => { setErr(""); setNames(names.map((y, j) => (j === i ? e.target.value : y))); }} />
              {names.length > g.min && <button className="btn quiet" aria-label={`Togli ${full[i]}`} onClick={() => setNames(names.filter((_, j) => j !== i))}><Icon name="close" /></button>}
            </div>
          ))}
          {names.length < g.max && <button className="btn" onClick={() => setNames([...names, ""])}><Icon name="plus" />Aggiungi una persona</button>}
        </fieldset>
      )}
      {err && <p className="hint bad" role="alert">{err}</p>}
      <div className="dock"><button className="btn main big" onClick={start}>Si gioca</button></div>
    </main>
  );
}

function LocalPlay({ names, gid, opts, home }: { names: string[]; gid: string; opts: Record<string, string>; home: () => void }) {
  const t = useLocal(names, gid, opts);
  const [holder, setHolder] = useState<string | null>(null), [seen, setSeen] = useState(false);
  const v = t.view("table")!;
  useEffect(() => {
    if (v.ended) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [v.ended]);
  const quit = () => { if (v.ended || confirm("Lasciate la partita? Non si può riprendere.")) home(); };
  const bar = <nav><button className="btn quiet" onClick={quit}><Icon name="close" />Esci</button>{v.deadline !== null && !v.ended && <button className="btn quiet" onClick={t.pause}>Pausa</button>}</nav>;

  if (v.pass) {
    const name = t.seats[v.pass];
    if (holder !== v.pass)
      return <main className="stage pass">{bar}<p className="say lg">Passa il telefono a</p><h1 className="say xl">{name}</h1><button className="btn main big" onClick={() => { setSeen(false); setHolder(v.pass!); }}>Sono {name}</button></main>;
    const mine = t.view(holder)!;
    if (!mine.cover) return <div className="play">{bar}<Stage view={mine} error={t.error?.msg} onAct={(a) => t.act(holder, mine.phaseId, a)} /></div>;
    const act = (k: string) => { setHolder(null); t.act(holder, mine.phaseId, { k }); };
    return (
      <main className="stage pass">
        {bar}<h1 className="say lg">{name}, guarda la tua carta</h1>
        <div onPointerDown={() => setSeen(true)} onClick={() => setSeen(true)}><Cover key={holder + mine.matchId} c={mine.cover!} onAct={() => {}} /></div>
        <div className="row">
          <button className="btn main" disabled={!seen} onClick={() => act("ack")}>Ho capito</button>
          {JSON.stringify(mine.blocks).includes('"skip"') && <button className="btn" disabled={!seen} onClick={() => act("skip")}>Non conosco questa carta</button>}
        </div>
      </main>
    );
  }
  return (
    <div className="play">
      {bar}
      <Stage view={v} error={t.error?.msg} onAct={(a) => (a.k === "again" ? t.again() : a.k === "lobby" ? home() : t.act("table", v.phaseId, a))} />
      {t.paused && <div className="dock"><button className="btn main big" onClick={t.resume}>Riprendi</button></div>}
    </div>
  );
}
