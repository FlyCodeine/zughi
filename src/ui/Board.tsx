import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Block } from "../core/types";
import { ZONES } from "../core/games/g18";
import { Icon } from "./Art";
import type { OnAct } from "./Play";

const CX = 160, CY = 158, R = 146;
const at = (v: number, r: number) => { const a = Math.PI * (1 - v / 100); return [CX + r * Math.cos(a), CY - r * Math.sin(a)].map((x) => x.toFixed(2)).join(" "); };
const wedge = (a: number, b: number) => `M${CX} ${CY}L${at(Math.max(0, a), R)}A${R} ${R} 0 0 1 ${at(Math.min(100, b), R)}Z`;
const BAND = ["#ffffff", "var(--amber)", "#ef8f5a", "var(--suit-red)"];

export function Dial({ b, onAct }: { b: Extract<Block, { t: "dial" }>; onAct: OnAct }) {
  const [v, set] = useState(b.value ?? 50), timer = useRef<ReturnType<typeof setTimeout>>(undefined), busy = useRef(false);
  // La lancetta è di tutta la squadra: segue gli altri quando non la stai muovendo tu.
  useEffect(() => { if (!busy.current && b.value !== undefined) set(b.value); }, [b.value]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const change = (x: number) => { if (!b.k) return; busy.current = true; set(x); clearTimeout(timer.current); timer.current = setTimeout(() => { busy.current = false; onAct({ k: b.k!, v: String(x) }); }, 180); };
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (!b.k || (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 320 - CX, y = CY - ((e.clientY - r.top) / r.height) * 172;
    change(Math.round(100 * (1 - Math.atan2(Math.max(0, y), x) / Math.PI)));
  };
  return (
    <div className="dial" data-live={b.k ? "" : undefined}>
      <svg viewBox="0 0 320 172" role="img" aria-label={`Da ${b.left} a ${b.right}${b.value === undefined ? "" : `, lancetta a ${v} su 100`}${b.target === undefined ? "" : `, bersaglio a ${b.target}`}`} onPointerDown={drag} onPointerMove={drag}>
        <path d={wedge(0, 100)} fill="#2457a6" />
        {b.target !== undefined && [...ZONES].reverse().map(([d], i) => <path key={d} d={wedge(b.target! - d - .5, b.target! + d + .5)} fill={BAND[i + 1]} stroke="#10241a" strokeWidth="1" />)}
        <path d={wedge(0, 100)} fill="none" stroke="#10241a" strokeWidth="4" strokeLinejoin="round" />
        {b.value !== undefined && <path d={`M${CX} ${CY}L${at(v, R - 8)}`} stroke="#10241a" strokeWidth="11" strokeLinecap="round" />}
        {b.value !== undefined && <path d={`M${CX} ${CY}L${at(v, R - 8)}`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />}
        <circle cx={CX} cy={CY - 4} r="13" fill="#10241a" />
      </svg>
      {b.k && <input type="range" min={0} max={100} value={v} aria-label="Posizione della lancetta" onChange={(e) => change(Number(e.target.value))} />}
      <p className="ends"><span>{b.left}</span><span>{b.right}</span></p>
    </div>
  );
}

const PIPS: Record<number, [number, number][]> = { 1: [[20, 20]], 2: [[11, 11], [29, 29]], 3: [[11, 11], [20, 20], [29, 29]], 4: [[11, 11], [29, 11], [11, 29], [29, 29]], 5: [[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]], 6: [[11, 10], [29, 10], [11, 20], [29, 20], [11, 30], [29, 30]] };
export const Die = ({ n, off }: { n: number; off?: boolean }) => (
  <svg viewBox="0 0 40 40" className={`die${off ? " off" : ""}`} role="img" aria-label={String(n)}>
    <rect x="2" y="2" width="36" height="36" rx="8" fill={n === 1 ? "#f2b632" : "#fff"} stroke="#10241a" strokeWidth="2.500" />
    {PIPS[n].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={n === 1 ? 6 : 3.6} fill="#10241a" />)}
  </svg>
);
export const Dice = ({ b }: { b: Extract<Block, { t: "dice" }> }) => (
  <ul className="dice">{b.rows.map((r, i) => <li key={i}>{r.name && <span>{r.name}{r.note && <small> {r.note}</small>}</span>}<span className="row">{r.dice.map((n, j) => <Die key={j} n={n} off={b.hit && !b.hit.includes(n)} />)}</span></li>)}</ul>
);

export function Bid({ b, onAct }: { b: Extract<Block, { t: "bid" }>; onAct: OnAct }) {
  const [f, setF] = useState(b.min[b.face] ? b.face : b.min.findIndex(Boolean)), [q, setQ] = useState(b.min[f] ?? 1);
  const low = b.min[f] || 1, n = Math.min(b.max, Math.max(low, q));
  return (
    <div className="bid">
      <div className="faces" role="radiogroup" aria-label="Faccia">{[1, 2, 3, 4, 5, 6].map((x) => <button key={x} role="radio" aria-checked={f === x} disabled={!b.min[x]} onClick={() => { setF(x); setQ(b.min[x]); }}><Die n={x} /></button>)}</div>
      <div className="stepper"><button aria-label="Uno in meno" disabled={n <= low} onClick={() => setQ(n - 1)}><Icon name="minus" /></button><b aria-live="polite">{n}</b><button aria-label="Uno in più" disabled={n >= b.max} onClick={() => setQ(n + 1)}><Icon name="plus" /></button></div>
      <button className="btn main big" onClick={() => onAct({ k: b.k, v: `${n},${f}` })}>{b.confirm}</button>
    </div>
  );
}
