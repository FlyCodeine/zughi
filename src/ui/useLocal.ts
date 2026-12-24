import { useCallback, useEffect, useRef, useState } from "react";
import * as T from "../core/table";
import { Err, type Act, type View } from "../core/types";

/** Un solo telefono: lo stesso motore gira qui dentro, senza rete. */
export function useLocal(names: string[], gid: string, opts: Record<string, string>) {
  const table = useRef<T.Table | null>(null);
  const [, force] = useState(0);
  const [error, setError] = useState<{ code: string; msg: string; at: number } | null>(null);
  const run = useCallback((f: (t: T.Table) => void) => {
    try { f(table.current!); setError(null); }
    catch (e) { if (!(e instanceof Err)) throw e; if (e.code !== "STALE_PHASE") setError({ code: e.code, msg: e.message, at: Date.now() }); }
    force((x) => x + 1);
  }, []);
  const ctx = (t: T.Table) => T.makeCtx(t, Date.now());

  if (!table.current) {
    const t = T.newTable("", true);
    names.forEach((n, i) => T.addSeat(t, n, i));
    T.startGame(t, gid, opts, ctx(t));
    table.current = t;
  }
  const t = table.current;

  const deadline = t.paused === null ? t.g?.deadline ?? null : null;
  useEffect(() => {
    if (deadline === null) return;
    const id = setTimeout(() => run((t) => T.tick(t, ctx(t))), Math.max(0, deadline - Date.now()) + 5);
    return () => clearTimeout(id);
  }, [deadline, run]);

  // Pagina nascosta: la bomba si annulla, tutto il resto va in pausa.
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState !== "hidden") return;
      run((t) => {
        if (!t.g || t.paused !== null) return;
        if (t.g.phase === "LIVE") T.act(t, "table", `${t.g.mid}.${t.g.pn}`, { k: "hidden" }, { ...ctx(t), now: Math.min(Date.now(), t.g.deadline! - 1) });
        else if (t.g.deadline !== null && t.g.phase !== "CIRCLE") T.pause(t, ctx(t));
      });
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [run]);

  const seats = Object.fromEntries(t.seats.map((s) => [s.id, s.name]));
  return {
    error, seats, paused: t.paused !== null,
    view: (who: string): View | null => T.viewFor(t, who, Date.now()),
    act: (who: string, phase: string, a: Act) => run((t) => T.act(t, who, phase, a, ctx(t))),
    again: () => run((t) => T.startGame(t, gid, t.opts, ctx(t))),
    pause: () => run((t) => T.pause(t, ctx(t))),
    resume: () => run((t) => T.resume(t, ctx(t))),
  };
}
