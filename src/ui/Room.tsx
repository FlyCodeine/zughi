import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { GAMES } from "../core/games";
import { canSpeak, canVibrate, speak, unlockAudio, vibraPref } from "../device/device";
import { Icon } from "./Art";
import { GuideSheet } from "./Guide";
import { Stage } from "./Play";
import { GameCard, META, Options, READY, Rules } from "./Setup";
import { useRoom } from "./useRoom";
import type { Shown } from "../core/table";

export function Room({ code, first, home }: { code: string; first?: string; home: () => void }) {
  const r = useRoom(code);
  const [name, setName] = useState(localStorage.getItem("nome") ?? ""), [help, setHelp] = useState(false);
  const { state, status } = r;

  if (status === "missing") return <Notice title="Questo tavolo non esiste" text="La sigla è sbagliata oppure il tavolo è stato chiuso." home={home} />;
  if (status === "removed") return <Notice title="Hai lasciato il tavolo" text="Puoi rientrare con la stessa sigla." home={home} />;
  if (status === "replaced") return <Notice title="Stai giocando da un'altra parte" text="Il tuo posto è aperto su un altro telefono o in un'altra scheda." home={home} />;
  if (status === "idle")
    return (
      <main className="stage setup">
        <nav><button className="btn quiet" onClick={home}><Icon name="back" />Giochi</button></nav>
        <header><h1>Tavolo {code}</h1></header>
        <form className="field-form" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; localStorage.setItem("nome", name.trim()); unlockAudio(); r.join(name); }}>
          <label htmlFor="nome">Come ti chiamano?</label>
          <input id="nome" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoFocus autoComplete="nickname" aria-invalid={!!r.error} aria-describedby="nomeh" />
          <p id="nomeh" className={r.error ? "hint bad" : "hint"} role={r.error ? "alert" : undefined}>{r.error?.msg ?? "Lo vedranno tutti al tavolo."}</p>
          <button className="btn main big" disabled={!name.trim()}>Siediti</button>
        </form>
      </main>
    );
  if (!state) return <main className="stage"><p className="say lg" role="status">Ti faccio posto al tavolo…</p></main>;

  const host = state.host === state.you, v = state.view;
  const offline = status !== "open" && <p className="offline" role="status"><Icon name="off" />Collegamento perso, riprovo…</p>;
  if (v) {
    const playing = state.seats.find((s) => s.id === state.you)?.playing;
    const gone = state.seats.filter((s) => s.playing && !s.online);
    return (
      <div className="play">
        {offline}
        <nav>
          <details className="menu">
            <summary className="btn quiet"><Icon name="menu" />Tavolo {code}</summary>
            <div>
              <button className="btn" onClick={() => setHelp(true)}>Come si gioca</button>
              {host && !v.ended && <button className="btn" onClick={() => r.send({ t: state.paused ? "resume" : "pause" })}>{state.paused ? "Riprendi" : "Metti in pausa"}</button>}
              {host && !v.ended && <button className="btn" onClick={() => confirm("Annullare la partita? Nessuno prende punti.") && r.send({ t: "lobby" })}>Annulla la partita</button>}
              {host && gone.map((s) => <button key={s.id} className="btn" onClick={() => confirm(`Togliere ${s.name} dal tavolo?`) && r.send({ t: "kick", id: s.id })}>Togli {s.name}, non è collegato</button>)}
              <button className="btn" onClick={() => confirm(playing && !v.ended ? "Se esci ora la partita può annullarsi. Esci?" : "Lasci il tavolo?") && r.send({ t: "leave" })}>Lascia il tavolo</button>
            </div>
          </details>
        </nav>
        <Stage view={v} offset={r.offset} error={r.error?.msg} onAct={(a) => { r.clearError(); r.send(a.k === "again" || a.k === "lobby" ? { t: a.k } : { t: "act", phase: v.phaseId, a }); }} />
        {help && <GuideSheet gid={v.game} close={() => setHelp(false)} />}
        {(v.game === "G02" || v.game === "G08") && !v.ended && v.title === "Le carte" && (state.opts.cue !== "voice" ? <Vibra /> : host && <Voice />)}
        {state.paused && host && <div className="dock"><button className="btn main big" onClick={() => r.send({ t: "resume" })}>Riprendi</button></div>}
      </div>
    );
  }
  return <>{offline}<Lobby s={state} host={host} first={first} send={r.send} error={r.error?.msg} /></>;
}

function Notice({ title, text, home }: { title: string; text: string; home: () => void }) {
  return <main className="stage"><h1 className="say xl">{title}</h1><p className="say">{text}</p><button className="btn main" onClick={home}>Torna ai giochi</button></main>;
}

/** Il narratore è il telefono di chi conduce: si prova prima della notte, anche per sbloccare l'audio. */
function Voice() {
  const [asked, ask] = useState(false);
  if (!canSpeak()) return <p className="note">Questo telefono non sa leggere ad alta voce. Annulla la partita dal menu e scegli «In silenzio» fra le opzioni della notte.</p>;
  return (
    <section className="note">
      <p>Di notte la voce esce da questo telefono. Alza il volume, togli il silenzioso e mettilo dove lo sentono tutti.</p>
      <button className="btn" onClick={() => { speak("Scende la notte. Mi sentite tutti?"); ask(true); }}>Prova la voce</button>
      {asked && <p>Se non hai sentito niente, annulla la partita dal menu e scegli «In silenzio» fra le opzioni della notte.</p>}
    </section>
  );
}

/** Prova del richiamo notturno: la decide ciascuno sul proprio telefono. */
function Vibra() {
  const [on, set] = useState(vibraPref.get()), [asked, ask] = useState(false);
  if (!canVibrate()) return <p className="note">Questo telefono non vibra dal browser: di notte tieni d'occhio lo schermo.</p>;
  return (
    <section className="note">
      <p>{on ? "Di notte il telefono vibra quando tocca a te." : "Vuoi che il telefono vibri quando tocca a te?"}</p>
      <div className="row">
        <button className="btn" onClick={() => { navigator.vibrate([80]); ask(true); }}>Prova vibrazione</button>
        {asked && <button className="btn main" onClick={() => { vibraPref.set(true); set(true); ask(false); }}>L'ho sentita</button>}
        {(asked || on) && <button className="btn" onClick={() => { vibraPref.set(false); set(false); ask(false); }}>Usa solo lo schermo</button>}
      </div>
    </section>
  );
}

function Lobby({ s, host, first, send, error }: { s: Shown; host: boolean; first?: string; send: (m: object) => void; error?: string }) {
  const url = `${location.origin}/t/${s.code}`;
  const [qr, setQr] = useState(""), [read, setRead] = useState<string>(), [opts, setOpts] = useState<Record<string, string>>(s.pick === s.gid ? s.opts : {}), [copied, setCopied] = useState(false);
  useEffect(() => { void QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#10241a", light: "#ffffff" } }).then(setQr); }, [url]);
  const gid = s.pick ?? "", picked = useRef<HTMLElement>(null);
  // Chi arriva dalla spiegazione di un gioco lo trova già scelto.
  useEffect(() => { if (host && first && !s.pick) send({ t: "pick", gid: first }); }, []);
  const choose = (id: string) => { if (id !== gid) setOpts({}); send({ t: "pick", gid: id }); setRead(undefined); setTimeout(() => picked.current?.scrollIntoView({ block: "start" }), 250); };
  const n = s.seats.filter((x) => x.online).length;
  const g = GAMES[gid];
  const games = useMemo(() => READY.filter((m) => GAMES[m.id].modes.many), []);
  const why = (id: string) => (n < GAMES[id].min ? `Servono almeno ${GAMES[id].min} persone` : n > GAMES[id].max ? `Al massimo in ${GAMES[id].max}: aprite più tavoli` : undefined);
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: "Giochi per la compagnia", text: `Tavolo ${s.code}`, url }); else { await navigator.clipboard.writeText(url); setCopied(true); } } catch { /* condivisione chiusa */ }
  };
  return (
    <main className="stage lobby">
      {s.note && <p className="note" role="status">{s.note}</p>}
      <section className="invite">
        <div><h1><span className="sr">Tavolo </span>{s.code}</h1><p>Inquadrate il codice oppure entrate dal sito con questa sigla.</p><button className="btn" onClick={share}>{copied ? "Link copiato" : "Invita con un link"}</button></div>
        {qr && <img src={qr} alt={`Codice QR per entrare al tavolo ${s.code}`} width="180" height="180" />}
      </section>
      <section>
        <h2>Al tavolo: {n}</h2>
        <ul className="seats">
          {s.seats.map((p) => (
            <li key={p.id} className={p.online ? "" : "away"}>
              <span>{p.name}{p.id === s.you && " (tu)"}</span>
              <small>{p.id === s.host ? "conduce" : p.online ? "" : "scollegato"}</small>
              {host && p.id !== s.you && <button className="btn quiet" aria-label={`Togli ${p.name} dal tavolo`} onClick={() => confirm(`Togliere ${p.name} dal tavolo?`) && send({ t: "kick", id: p.id })}><Icon name="close" /></button>}
            </li>
          ))}
        </ul>
        {host && <button className="btn quiet" onClick={() => send({ t: "lock", v: !s.locked })}>{s.locked ? "Riapri gli ingressi" : "Chiudi gli ingressi"}</button>}
      </section>
      {host ? (<>
        <div><h2>A cosa giocate?</h2><p className="hint">Tocca una carta per leggere come si gioca e sceglierla.</p></div>
        <div className="deck small">{games.map((m) => <GameCard key={m.id} m={m} why={gid === m.id ? undefined : why(m.id)} on={gid === m.id} onClick={() => setRead(m.id)} />)}</div>
        {g && <section ref={picked} className="chosen"><h2>{META[gid].title}</h2><Rules gid={gid} /><button className="btn" onClick={() => setRead(gid)}>Leggi la spiegazione completa</button><Options gid={gid} n={n} one={false} value={opts} onChange={setOpts} /></section>}
        {error && <p className="hint bad" role="alert">{error}</p>}
        <div className="dock"><button className="btn main big" disabled={!g || !!why(gid)} onClick={() => send({ t: "start", gid, opts })}>{!g ? "Scegliete un gioco" : why(gid) ?? "Date le carte"}</button></div>
      </>) : (<>
        {g ? <section className="chosen"><h2>Si gioca a {META[gid].title}</h2><Rules gid={gid} /><button className="btn main" onClick={() => setRead(gid)}>Leggi come si gioca</button><p className="hint">Comincia {s.seats.find((p) => p.id === s.host)?.name}, quando siete pronti.</p></section>
          : <p className="say lg">{s.seats.find((p) => p.id === s.host)?.name} sta scegliendo il gioco.</p>}
        <div><h2>Tutti i giochi</h2><p className="hint">Mentre aspetti, tocca una carta per leggere come si gioca.</p></div>
        <div className="deck small">{games.map((m) => <GameCard key={m.id} m={m} on={gid === m.id} onClick={() => setRead(m.id)} />)}</div>
      </>)}
      {read && <GuideSheet key={read} gid={read} close={() => setRead(undefined)}>{host && <><button className="btn main big" onClick={() => choose(read)}>{read === gid ? "Va bene questo" : "Scegli questo gioco"}</button>{why(read) && <p className="hint">{why(read)}. Al tavolo siete in {n}.</p>}</>}</GuideSheet>}
      <button className="btn quiet" onClick={() => confirm("Lasci il tavolo?") && send({ t: "leave" })}>Lascia il tavolo</button>
    </main>
  );
}
