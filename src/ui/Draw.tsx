import { memo, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Block } from "../core/types";
import { decode, encode, INK_NAMES, INKS, MAX_DRAW, PALETTE, path, thin, WIDTHS, type Stroke } from "../core/draw";
import { useDraft, type OnAct } from "./Play";

const Lines = memo(({ list }: { list: Stroke[] }) => <>{list.map((s, i) => <path key={i} d={path(s.p)} stroke={INKS[s.c]} strokeWidth={WIDTHS[s.w]} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</>);

export function Pic({ d, caption, legend }: Pick<Extract<Block, { t: "pic" }>, "d" | "caption" | "legend">) {
  const list = useMemo(() => decode(d), [d]);
  return <figure className="pic"><svg viewBox="0 0 512 512" role="img" aria-label="Disegno"><Lines list={list} /></svg>{caption && <figcaption>{caption}</figcaption>}{legend && <ul className="legend">{legend.map((x) => <li key={x.ink} data-now={x.now || undefined}><i style={{ background: INKS[x.ink] }} />{x.name}</li>)}</ul>}</figure>;
}

export function Draw({ b, onAct }: { b: Extract<Block, { t: "draw" }>; onAct: OnAct }) {
  const [first, keep] = useDraft(b.k, (v) => onAct({ k: b.k, v }));
  const [list, setList] = useState<Stroke[]>(() => decode(first)), [live, setLive] = useState<[number, number][]>([]), [c, setC] = useState(0), [w, setW] = useState(0), [full, setFull] = useState(false);
  const pts = useRef<[number, number][]>([]), pen = useRef<number | null>(null);
  const one = b.ink !== undefined, base = useMemo(() => decode(b.base ?? ""), [b.base]);
  const save = (l: Stroke[]) => { setList(l); keep(encode(l)); };
  const at = (e: { clientX: number; clientY: number }, el: Element): [number, number] => { const r = el.getBoundingClientRect(); return [Math.max(0, Math.min(511, ((e.clientX - r.left) / r.width) * 512)), Math.max(0, Math.min(511, ((e.clientY - r.top) / r.height) * 512))]; };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (pen.current !== null || full) return;
    pen.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.current = [at(e, e.currentTarget)];
    setLive([...pts.current]);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (pen.current !== e.pointerId) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const x of all.length ? all : [e.nativeEvent]) { const p = at(x, e.currentTarget), l = pts.current.at(-1)!; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 3) pts.current.push(p); }
    setLive([...pts.current]);
  };
  const up = (e: PointerEvent<SVGSVGElement>) => {
    if (pen.current !== e.pointerId) return;
    pen.current = null;
    const next = one ? [{ c: b.ink!, w: 0, p: thin(pts.current) }] : [...list, { c, w, p: thin(pts.current) }];
    setLive([]);
    if (encode(next).length > MAX_DRAW) return setFull(true);
    save(next);
  };
  const undo = (l: Stroke[]) => { setFull(false); save(l); };
  const send = () => { onAct({ k: b.k, v: encode(list) }); keep(""); };
  return (
    <div className="sketch">
      <svg className="sheetpad" viewBox="0 0 512 512" role="img" aria-label="Foglio da disegno" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <Lines list={base} />{!b.blind && <>{!(one && live.length) && <Lines list={list} />}{live.length > 0 && <Lines list={[{ c: b.ink ?? c, w: one ? 0 : w, p: live }]} />}</>}
      </svg>
      {one ? <p className="hint">{list.length ? "Non ti piace? Disegnalo di nuovo, finché non lo confermi." : "Un tratto solo, senza staccare il dito."}</p> : <><div className="inks" role="radiogroup" aria-label="Colore">{INKS.slice(0, PALETTE).map((x, i) => <button key={x} role="radio" aria-checked={c === i} aria-label={INK_NAMES[i]} onClick={() => setC(i)}><i style={{ background: x }}>{i === 1 && "G"}</i></button>)}</div>
      <div className="nibs">
        <div className="nibs" role="radiogroup" aria-label="Spessore" style={{ flex: 2.2 }}>{WIDTHS.map((x, i) => <button key={x} role="radio" aria-checked={w === i} aria-label={["Sottile", "Medio", "Grosso"][i]} onClick={() => setW(i)}><i style={{ width: 5 + i * 8, height: 5 + i * 8 }} /></button>)}</div>
        <button disabled={!list.length} onClick={() => undo(list.slice(0, -1))}>Annulla</button>
        <button disabled={!list.length} onClick={() => undo([])}>Pulisci</button>
      </div></>}
      {full && <p className="hint bad" role="status">Il foglio è pieno: annulla qualche tratto oppure consegna.</p>}
      <button className="btn main" disabled={!list.length} onClick={send}>{b.confirm}</button>
    </div>
  );
}

export function Compose({ b, onAct }: { b: Extract<Block, { t: "compose" }>; onAct: OnAct }) {
  const [first, keep] = useDraft(b.k + b.words.join(), (v) => onAct({ k: b.k, v }));
  const [sel, put] = useState<number[]>(() => (first ? first.split(",").map(Number) : []));
  const set = (l: number[]) => { put(l); keep(l.join(",")); };
  return (
    <div className="compose">
      <div className="line" aria-live="polite" aria-label="La tua frase">{sel.length ? sel.map((i) => <button key={i} className="w" aria-label={`Togli ${b.words[i]}`} onClick={() => set(sel.filter((x) => x !== i))}>{b.words[i]}</button>) : "Tocca le parole qui sotto, in ordine. Tocca una parola in questo riquadro per toglierla."}</div>
      <button className="btn main" disabled={!sel.length} onClick={() => { onAct({ k: b.k, v: sel.join(",") }); set([]); }}>{b.confirm}</button>
      <div className="tiles">{b.words.map((x, i) => <button key={i} className="w" disabled={sel.includes(i) || sel.length >= b.max} onClick={() => set([...sel, i])}>{x}</button>)}</div>
    </div>
  );
}
