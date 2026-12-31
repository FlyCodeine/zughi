import { createContext, useContext, useEffect, useId, useRef, useState, type MutableRefObject } from "react";
import type { Act, Block, View } from "../core/types";
import { boomSound, hush, keepAwake, signal, speak, tickSound, unlockAudio, vibraPref } from "../device/device";
import { Icon } from "./Art";
import { Bid, Dial, Dice } from "./Board";
import { Compose, Draw, Pic } from "./Draw";

export type OnAct = (a: Act) => void;

/** Fase in corso, per conservare le bozze e inviarle quando scade il tempo. */
const Phase = createContext<{ id: string; deadline: number | null; offset: MutableRefObject<number> }>({ id: "", deadline: null, offset: { current: 0 } });
const DRAFT = "bozza";
/** Tiene la bozza se la pagina si ricarica o la partita va in pausa, e chiama `late` poco prima della scadenza. */
export function useDraft(k: string, late?: (v: string) => void) {
  const { id, deadline, offset } = useContext(Phase), key = `${id}|${k}`, latest = useRef(""), call = useRef(late);
  call.current = late;
  const [first] = useState(() => { try { const x = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null"); return x?.key === key ? String(x.v) : ""; } catch { return ""; } });
  useEffect(() => { latest.current = first; }, [first]);
  const keep = (v: string) => { latest.current = v; try { if (v) sessionStorage.setItem(DRAFT, JSON.stringify({ key, v })); else sessionStorage.removeItem(DRAFT); } catch { /* memoria piena o vietata */ } };
  useEffect(() => {
    if (deadline === null) return;
    const wait = deadline - Date.now() - offset.current - 900;
    if (wait < 0) return;
    const t = setTimeout(() => latest.current && call.current?.(latest.current), wait);
    return () => clearTimeout(t);
  }, [deadline, id]);
  return [first, keep] as const;
}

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
      <div className={`options${b.options.some((o) => o.pic) ? " pics" : b.wide || b.options.some((o) => o.sub || o.label.length > 42) ? " wide" : ""}`}>
        {list.map((o) => (
          <label key={o.id} className="option">
            <input type="radio" name={id} checked={sel === o.id} onChange={() => setSel(o.id)} />
            {o.pic && <Pic d={o.pic} />}
            <span>{o.label}{o.sub && <small>{o.sub}</small>}</span><Icon name="check" />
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

/** Si scelgono esattamente `n` voci: finché il conto non torna il pulsante dice quante ne mancano. */
function Many({ b, onAct }: { b: Extract<Block, { t: "many" }>; onAct: OnAct }) {
  const [sel, set] = useState<string[]>([]), left = b.n - sel.length;
  return (
    <fieldset className="choose">
      {b.prompt && <legend>{b.prompt}</legend>}
      <div className="options">
        {b.options.map((o) => (
          <label key={o.id} className="option">
            <input type="checkbox" checked={sel.includes(o.id)} disabled={!left && !sel.includes(o.id)} onChange={() => set(sel.includes(o.id) ? sel.filter((x) => x !== o.id) : [...sel, o.id])} />
            <span>{o.label}</span><Icon name="check" />
          </label>
        ))}
      </div>
      <button className="btn main big" disabled={left !== 0} onClick={() => onAct({ k: b.k, v: sel.join() })}>{left ? `Ancora ${left}` : b.confirm}</button>
    </fieldset>
  );
}

const TINT = { red: "rossa", blue: "blu", none: "di nessuno", dead: "fatale" };
/** Tabellone di parole. Un tocco sceglie, il pulsante conferma: qui un errore costa la partita. */
function Board({ b, onAct }: { b: Extract<Block, { t: "board" }>; onAct: OnAct }) {
  const [sel, set] = useState<number | null>(null);
  return (
    <div className="board">
      <div>{b.cells.map((c, i) => {
        const cls = ["cell", c.c, c.open && "open", c.w.length > 7 && "long"].filter(Boolean).join(" "), more = c.c && <span className="sr">, {TINT[c.c]}{c.open ? ", scoperta" : ""}</span>;
        return b.k && !c.open ? <button key={c.w} className={cls} aria-pressed={sel === i} onClick={() => set(sel === i ? null : i)}>{c.w}{more}</button> : <span key={c.w} className={cls}>{c.w}{more}</span>;
      })}</div>
      {b.k && <button className="btn main big" disabled={sel === null} onClick={() => sel !== null && onAct({ k: b.k!, v: String(sel) })}>{sel === null ? "Toccate una parola" : `Scegliamo ${b.cells[sel].w}`}</button>}
    </div>
  );
}

function Input({ b, onAct, error }: { b: Extract<Block, { t: "input" }>; onAct: OnAct; error?: string }) {
  const id = useId(), [first, keep] = useDraft(b.k + b.label, b.auto ? (x) => x.trim() && onAct({ k: b.k, v: x }) : undefined), [v, put] = useState(first);
  const set = (x: string) => { put(x); keep(x); };
  const go = () => { if (!v.trim()) return; onAct({ k: b.k, v }); keep(""); };
  return (
    <form className="field-form" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <label htmlFor={id}>{b.label}</label>
      {b.long ? <textarea id={id} rows={3} value={v} onChange={(e) => set(e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }} maxLength={b.max} autoComplete="off" enterKeyHint="done" aria-invalid={!!error} aria-describedby={`${id}h`} autoFocus />
      : <input id={id} inputMode={b.num ? "decimal" : undefined} value={v} onChange={(e) => set(e.target.value)} maxLength={b.max} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" aria-invalid={!!error} aria-describedby={`${id}h`} autoFocus />}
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

function Hands({ b }: { b: Extract<Block, { t: "hands" }> }) {
  return (
    <ul className="hands">{b.rows.map((r) => (
      <li key={r.name} data-now={r.now ? "" : undefined} data-off={r.off ? "" : undefined}>
        <p><strong>{r.name}</strong>{r.note && <span>{r.note}</span>}</p>
        <div>{r.cards.length ? r.cards.map((c, i) => <span key={i} className={`pc ${c.tone}`}>{c.label}</span>) : <span className="soft">Ancora nessuna carta</span>}</div>
      </li>
    ))}</ul>
  );
}

/** La strada: cinque rettilinei uniti da curve. Le caselle stanno a distanza uguale lungo il percorso. */
const RAD = 35, LONG = 242, LEFT = 59, FIRST = 34, ROAD = 46, BEND = LONG + Math.PI * RAD, ALL = LONG * 5 + Math.PI * RAD * 4, START = 30;
function road(s: number) {
  const row = Math.min(4, Math.max(0, Math.floor(s / BEND))), u = s - row * BEND, dir = row % 2 ? -1 : 1, y = FIRST + row * RAD * 2;
  if (u <= LONG || row === 4) return { x: dir > 0 ? LEFT + u : LEFT + LONG - u, y, tx: dir, ty: 0 };
  const a = (u - LONG) / RAD;
  return { x: (dir > 0 ? LEFT + LONG : LEFT) + dir * RAD * Math.sin(a), y: y + RAD - RAD * Math.cos(a), tx: dir * Math.cos(a), ty: Math.sin(a) };
}
const along = (n: number, end: number) => START + (n * (ALL - START - 20)) / end;
function stretch(from: number, to: number) {
  const n = Math.max(1, Math.ceil((to - from) / 4));
  return Array.from({ length: n + 1 }, (_, i) => { const p = road(from + ((to - from) * i) / n); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join("");
}
const WAY = stretch(0, ALL);
const TREES = [[96, 69], [150, 69], [214, 69], [150, 139], [262, 139], [100, 209], [186, 209], [240, 209], [92, 279], [196, 279]];
const HOUSES = [[24, 78, "#c1432f"], [336, 134, "#2457a6"], [24, 214, "#e8b13d"]] as const;

type Frame = { step: number; at: Record<string, number>; out: string[]; wait: number };
/** Una mossa diventa un passo per casella; chi si teletrasporta salta e basta. */
function frames(b: Extract<Block, { t: "track" }>): Frame[] {
  let at = Object.fromEntries(b.pawns.map((p) => [p.id, p.at])), out = b.pawns.filter((p) => p.out).map((p) => p.id);
  const list: Frame[] = [{ step: 0, at, out, wait: 350 }];
  b.steps.forEach((s, i) => {
    if (s.id && s.to !== undefined) {
      const dir = Math.sign(s.to - at[s.id]);
      if (dir && !s.jump) for (let n = at[s.id] + dir; n !== s.to; n += dir) list.push({ step: i + 1, at: (at = { ...at, [s.id]: n }), out, wait: 150 });
      at = { ...at, [s.id]: s.to };
    }
    if (s.id && s.out) out = [...out, s.id];
    list.push({ step: i + 1, at, out, wait: 800 });
  });
  return list;
}

function Track({ b }: { b: Extract<Block, { t: "track" }> }) {
  const [film] = useState(() => frames(b)), last = film.length - 1, end = b.spaces.length - 1;
  const [k, set] = useState(() => (matchMedia("(prefers-reduced-motion: reduce)").matches ? last : 0));
  useEffect(() => { if (k >= last) return; const id = setTimeout(() => set(k + 1), film[k].wait); return () => clearTimeout(id); }, [k, last, film]);
  const { at, out, step } = film[k], now = b.steps[step - 1], die = b.steps.slice(0, step).findLast((s) => s.die)?.die, on = b.pawns.filter((p) => !out.includes(p.id)), gap = along(1, end) - along(0, end);
  const label = (n: number) => (n === 0 ? "partenza" : n >= end ? "traguardo" : `casella ${n}`), flag = road(along(end - 0.5, end));
  return (
    <section className={`track${b.wild ? " wild" : ""}`}>
      <svg viewBox="0 0 360 348" role="img" aria-label={`Pista. ${b.pawns.map((p) => `${p.name}: ${out.includes(p.id) ? "fuori" : label(at[p.id])}`).join(". ")}`} onClick={() => set(last)}>
        <rect className="land" width="360" height="348" rx="16" />
        {TREES.map(([x, y]) => <g key={`${x}-${y}`} className="tree" transform={`translate(${x} ${y})`}><path d="M0 3 V9" /><circle cy="-1" r="6.5" /></g>)}
        {HOUSES.map(([x, y, c]) => <g key={x + y} className="house" transform={`translate(${x} ${y})`}><rect x="-10" y="-4" width="20" height="14" /><path d="M-13 -3 L0 -14 L13 -3 Z" fill={c} /><path d="M-2.500 10 V3 H2.500 V10" /></g>)}
        <path className="curb" d={stretch(-3, ALL + 3)} /><path className="asphalt" d={WAY} />
        {b.spaces.map((s) => s.tone && <path key={s.n} className={`patch ${s.tone}`} d={stretch(along(s.n - 0.5, end), along(s.n + 0.5, end))} />)}
        <path className="lane" d={stretch(along(0.5, end) - 7, along(end - 0.5, end))} strokeDasharray={`14 ${gap - 14}`} />
        {b.spaces.slice(1, end).map((s) => { const p = road(along(s.n, end)); return <text key={s.n} x={p.x} y={p.y} className={s.mark ? "m" : "n"}>{s.mark ?? s.n}</text>; })}
        <path className="line" d={(() => { const p = road(along(0.5, end)); return `M${p.x} ${p.y - ROAD / 2} V${p.y + ROAD / 2}`; })()} />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={flag.x + (i % 2) * 7.7} y={flag.y - ROAD / 2 + Math.floor(i / 2) * 7.67} width="7.7" height="7.67" fill={(i + Math.floor(i / 2)) % 2 ? "#10241a" : "#fff"} />)}
        <text x="28" y={FIRST} className="big">Via</text><text x="332" y={FIRST + RAD * 8} className="big">Arrivo</text>
        {on.map((p) => {
          const mates = on.filter((x) => at[x.id] === at[p.id]), i = mates.indexOf(p), c = road(along(at[p.id], end));
          // In fila per due di traverso alla strada, per non coprirsi.
          const cols = Math.ceil(mates.length / 2), u = (Math.floor(i / 2) - (cols - 1) / 2) * (cols > 2 ? 19 : 24), v = mates.length === 1 || (i === mates.length - 1 && i % 2 === 0) ? 0 : i % 2 ? 11.5 : -11.5;
          return (
            <g key={p.id} className={`pawn c${p.color}${p.mine ? " mine" : ""}`} style={{ transform: `translate(${c.x + c.tx * u - c.ty * v}px, ${c.y + c.ty * u + c.tx * v}px)` }}>
              <circle r="11.5" /><text y="1">{p.symbol}</text>
            </g>);
        })}
      </svg>
      <p className="caption" aria-live="polite">{die && <span className="die" aria-label={`Dado: ${die}`}>{die}</span>}<span>{now?.text ?? "Pronti."}</span></p>
      {b.steps.length > 1 && k >= last && <details><summary>Rileggi cos'è successo</summary><ol>{b.steps.map((s, i) => <li key={i}>{s.text}</li>)}</ol></details>}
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
      case "grid": return <div key={k} className={`grid16${b.words.every((w) => w.length < 4) ? " pics" : ""}`}>{b.words.map((w, j) => b.k ? <button key={w} onClick={() => onAct({ k: b.k!, v: String(j) })}>{w}</button> : <span key={w}>{w}</span>)}</div>;
      case "choose": return <Choose key={k} b={b} onAct={onAct} />;
      case "many": return <Many key={k} b={b} onAct={onAct} />;
      case "board": return <Board key="board" b={b} onAct={onAct} />;
      case "input": return <Input key={k} b={b} onAct={onAct} error={error} />;
      case "draw": return <Draw key="draw" b={b} onAct={onAct} />;
      case "pic": return <Pic key={k} d={b.d} caption={b.caption} legend={b.legend} />;
      case "dial": return <Dial key="dial" b={b} onAct={onAct} />;
      case "dice": return <Dice key={k} b={b} />;
      case "bid": return <Bid key={k} b={b} onAct={onAct} />;
      case "compose": return <Compose key="compose" b={b} onAct={onAct} />;
      case "hands": return <Hands key={k} b={b} />;
      case "track": return <Track key={k} b={b} />;
      case "clues": return <Clues key={k} b={b} />;
      case "buttons": return <div key={k} className="row">{b.items.map((x) => <Press key={x.label} x={x} onAct={onAct} />)}</div>;
      case "list": return <section key={k}>{b.title && <h3>{b.title}</h3>}<ul className={`list${b.two ? " two" : ""}`}>{b.items.map((x, j) => <li key={j} className={x.tone}><span>{x.name}{x.sub && <small>{x.sub}</small>}</span>{x.note && <strong>{x.note}</strong>}</li>)}</ul></section>;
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
    <Phase.Provider value={{ id: view.phaseId, deadline: view.deadline, offset }}>
    <main className="stage" key={view.phaseId}>
      <header><h1 ref={head} tabIndex={-1}>{view.title}</h1>{view.deadline !== null && <Timer deadline={view.deadline} offset={offset} />}</header>
      {view.cover?.first && <Cover c={view.cover} onAct={act} />}
      <div className="blocks"><Blocks blocks={view.blocks} onAct={act} error={error} /></div>
      {error && !hasInput && <p className="hint bad" role="alert">{error}</p>}
      {view.cover && !view.cover.first && <Cover c={view.cover} onAct={act} error={error} />}
    </main>
    </Phase.Provider>
  );
}
