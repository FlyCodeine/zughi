import { useEffect, useId, useRef, useState, type MutableRefObject } from "react";
import type { Act, Block, View } from "../core/types";
import { boomSound, hush, keepAwake, signal, speak, tickSound, unlockAudio, vibraPref } from "../device/device";
import { Icon } from "./Art";

export type OnAct = (a: Act) => void;

function Timer({ deadline, offset }: { deadline: number; offset: MutableRefObject<number> }) {
  const left = () => Math.max(0, Math.ceil((deadline - Date.now() - offset.current) / 1000));
  const [s, set] = useState(left);
  useEffect(() => {
    set(left());
    const id = setInterval(() => set(left()), 250);
    return () => clearInterval(id);
  }, [deadline]);
  return <span className={`timer${s <= 10 ? " late" : ""}`} role="timer" aria-label={`${s} secondi rimasti`}>{s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}</span>;
}

function Choose({ b, onAct }: { b: Extract<Block, { t: "choose" }>; onAct: OnAct }) {
  const [sel, setSel] = useState<string | null>(null), [q, setQ] = useState(""), [done, setDone] = useState(false);
  const id = useId();
  const list = b.options.filter((o) => o.label.toLocaleLowerCase("it-IT").includes(q.toLocaleLowerCase("it-IT")));
  if (done) return <p className="say ok">Fatto.</p>;
  const send = (v: string) => (b.decoy ? setDone(true) : onAct({ k: b.k, v }));
  return (
    <fieldset className="choose">
      {b.prompt && <legend>{b.prompt}</legend>}
      {b.options.length > 15 && <label className="field">Cerca un nome<input value={q} onChange={(e) => setQ(e.target.value)} /></label>}
      <div className="options">
        {list.map((o) => (
          <label key={o.id} className="option">
            <input type="radio" name={id} checked={sel === o.id} onChange={() => setSel(o.id)} />
            <span>{o.label}</span><Icon name="check" />
          </label>
        ))}
      </div>
      <div className="row">
        <button className="btn main" disabled={!sel} onClick={() => sel && send(sel)}>{b.confirm}</button>
        {b.pass && <button className="btn" onClick={() => send(b.pass!)}>Passo</button>}
      </div>
    </fieldset>
  );
}

function Input({ b, onAct, error }: { b: Extract<Block, { t: "input" }>; onAct: OnAct; error?: string }) {
  const [v, set] = useState(""), id = useId();
  return (
    <form className="field-form" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAct({ k: b.k, v }); }}>
      <label htmlFor={id}>{b.label}</label>
      <input id={id} value={v} onChange={(e) => set(e.target.value)} maxLength={b.max} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" aria-invalid={!!error} aria-describedby={`${id}h`} autoFocus />
      <p id={`${id}h`} className={error ? "hint bad" : "hint"} role={error ? "alert" : undefined}>{error ?? b.help ?? ""}</p>
      <button className="btn main" disabled={!v.trim()}>{b.confirm}</button>
    </form>
  );
}

function Clues({ b }: { b: Extract<Block, { t: "clues" }> }) {
  const [by, set] = useState<"lap" | "who">("lap");
  const names = [...new Set(b.rows.map((r) => r.name))], laps = Array.from({ length: b.laps }, (_, i) => i + 1);
  const cell = (t: string | null | undefined) => (t === undefined ? <span className="soft">–</span> : t === null ? <span className="soft">Passo</span> : t);
  return (
    <section className="clues">
      <div className="seg" role="group" aria-label="Ordina gli indizi">
        <button aria-pressed={by === "lap"} onClick={() => set("lap")}>Per giro</button>
        <button aria-pressed={by === "who"} onClick={() => set("who")}>Per persona</button>
      </div>
      {by === "lap" ? laps.filter((l) => b.rows.some((r) => r.lap === l)).map((l) => (
        <div key={l}><h3>Giro {l}</h3><ol className="list">{b.rows.filter((r) => r.lap === l).map((r) => <li key={r.name}><span>{r.name}</span><strong>{cell(r.text)}</strong></li>)}</ol></div>
      )) : (
        <div className="scroll"><table><thead><tr><th scope="col">Chi</th>{laps.map((l) => <th scope="col" key={l}>Giro {l}</th>)}</tr></thead>
          <tbody>{names.map((n) => <tr key={n}><th scope="row">{n}</th>{laps.map((l) => <td key={l}>{cell(b.rows.find((r) => r.name === n && r.lap === l)?.text)}</td>)}</tr>)}</tbody></table></div>
      )}
    </section>
  );
}

/** Se il pulsante chiede conferma, il primo tocco mostra la domanda e il secondo agisce. */
function Press({ x, onAct }: { x: Extract<Block, { t: "buttons" }>["items"][number]; onAct: OnAct }) {
  const [sure, set] = useState(false);
  useEffect(() => { if (!sure) return; const id = setTimeout(() => set(false), 4000); return () => clearTimeout(id); }, [sure]);
  return <button className={`btn${x.main ? " main" : ""}${sure ? " sure" : ""}`} aria-live="polite" onClick={() => (x.ask && !sure ? set(true) : onAct(x.act))}>{sure ? x.ask : x.label}</button>;
}

export function Blocks({ blocks, onAct, error }: { blocks: Block[]; onAct: OnAct; error?: string }) {
  return <>{blocks.map((b, i) => {
    const k = `${b.t}${i}${b.t === "input" ? b.label : b.t === "choose" ? b.prompt ?? "" : ""}`;
    switch (b.t) {
      case "text": return <p key={k} className={["say", b.size, b.tone].filter(Boolean).join(" ")}>{b.text}</p>;
      case "card": return <div key={k} className="role">{b.label && <p>{b.label}</p>}<h3>{b.title}</h3>{b.body && <p>{b.body}</p>}{b.list && <ul>{b.list.map((x) => <li key={x}>{x}</li>)}</ul>}</div>;
      case "grid": return <div key={k} className="grid16">{b.words.map((w, j) => b.k ? <button key={w} onClick={() => onAct({ k: b.k!, v: String(j) })}>{w}</button> : <span key={w}>{w}</span>)}</div>;
      case "choose": return <Choose key={k} b={b} onAct={onAct} />;
      case "input": return <Input key={k} b={b} onAct={onAct} error={error} />;
      case "clues": return <Clues key={k} b={b} />;
      case "buttons": return <div key={k} className="row">{b.items.map((x) => <Press key={x.label} x={x} onAct={onAct} />)}</div>;
      case "list": return <section key={k}>{b.title && <h3>{b.title}</h3>}<ul className="list">{b.items.map((x, j) => <li key={j} className={x.tone}><span>{x.name}</span>{x.note && <strong>{x.note}</strong>}</li>)}</ul></section>;
    }
  })}</>;
}

/** Contenuto riservato. Si copre al rilascio, se la pagina perde il focus e a ogni cambio di fase. */
export function Cover({ c, onAct, error }: { c: NonNullable<View["cover"]>; onAct: OnAct; error?: string }) {
  const [open, set] = useState<false | "hold" | "tap">(false);
  useEffect(() => {
    const hide = () => set(false);
    window.addEventListener("blur", hide);
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("blur", hide); window.removeEventListener("pagehide", hide); document.removeEventListener("visibilitychange", hide); };
  }, []);
  useEffect(() => {
    if (open !== "tap" || !c.hold) return;
    const id = setTimeout(() => set(false), 8000);
    return () => clearTimeout(id);
  }, [open, c.hold]);
  if (!c.hold)
    return (
      <section className="cover">
        {open ? (<><div className="face"><Blocks blocks={c.blocks} onAct={onAct} error={error} /></div><button className="btn" onClick={() => set(false)}><Icon name="cover" />Copri</button></>)
          : <button className="back" onClick={() => set("tap")}><span>{c.label}</span></button>}
      </section>
    );
  return (
    <section className="cover">
      <div className={`flip${c.first ? "" : " again"}`} onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set("hold"); }}
        onPointerUp={() => open === "hold" && set(false)} onPointerCancel={() => set(false)}>
        {open ? <div className="face"><Blocks blocks={c.blocks} onAct={onAct} /></div> : <div className="back"><span>{c.label}</span><small>Tieni premuto per guardare</small></div>}
      </div>
      <button className="btn quiet" onClick={() => set(open ? false : "tap")}><Icon name={open ? "cover" : "eye"} />{open ? "Copri" : "Mostra per 8 secondi"}</button>
    </section>
  );
}

const still = { current: 0 };

/** Disegna qualunque vista prodotta dal motore. Non conosce le regole dei singoli giochi. */
export function Stage({ view, onAct, offset = still, error }: { view: View; onAct: OnAct; offset?: MutableRefObject<number>; error?: string }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { document.documentElement.dataset.tone = view.sound === "boom" ? "boom" : view.tone; return () => { delete document.documentElement.dataset.tone; }; }, [view.tone, view.sound]);
  useEffect(() => { head.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [view.phaseId]);
  useEffect(() => (view.rest ? undefined : keepAwake()), [view.rest]);
  useEffect(() => { signal(view.cue, { now: Date.now() + offset.current, visible: document.visibilityState === "visible", enabled: vibraPref.get() }); }, [view.cue?.id, view.phaseId]);
  useEffect(() => { if (view.voice) speak(view.voice); return hush; }, [view.phaseId, view.voice]);
  useEffect(() => {
    if (view.sound === "boom") boomSound();
    if (view.sound !== "tick") return;
    const id = setInterval(tickSound, 600);
    return () => clearInterval(id);
  }, [view.sound, view.phaseId]);
  const act: OnAct = (a) => { unlockAudio(); if (a.k === "test-sound") return boomSound(); onAct(a); };
  const hasInput = [...view.blocks, ...(view.cover?.hold === false ? view.cover.blocks : [])].some((b) => b.t === "input");
  return (
    <main className="stage" key={view.phaseId}>
      <header><h1 ref={head} tabIndex={-1}>{view.title}</h1>{view.deadline !== null && <Timer deadline={view.deadline} offset={offset} />}</header>
      {view.cover?.first && <Cover c={view.cover} onAct={act} />}
      <div className="blocks"><Blocks blocks={view.blocks} onAct={act} error={error} /></div>
      {error && !hasInput && <p className="hint bad" role="alert">{error}</p>}
      {view.cover && !view.cover.first && <Cover c={view.cover} onAct={act} error={error} />}
    </main>
  );
}
