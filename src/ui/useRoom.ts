import { useCallback, useEffect, useRef, useState } from "react";
import type { Shown } from "../core/table";

export type Status = "idle" | "connecting" | "open" | "retry" | "missing" | "removed" | "replaced";
const key = (code: string) => `posto:${code}`;

export async function createRoom(): Promise<string> {
  const r = await fetch("/api/rooms", { method: "POST" });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j.code;
}

export function useRoom(code: string) {
  const [state, setState] = useState<Shown | null>(null);
  const [status, setStatus] = useState<Status>(() => (localStorage.getItem(key(code)) ? "connecting" : "idle"));
  const [error, setError] = useState<{ code: string; msg: string; at: number } | null>(null);
  const offset = useRef(0), ws = useRef<WebSocket | null>(null), name = useRef(""), tries = useRef(0), stop = useRef(false), timer = useRef(0);

  const open = useCallback(async () => {
    clearTimeout(timer.current);
    if (stop.current) return;
    ws.current?.close();
    const again = () => {
      if (stop.current) return;
      setStatus("retry");
      timer.current = window.setTimeout(open, Math.min(8000, 500 * 2 ** tries.current++));
    };
    try {
      const r = await fetch(`/api/rooms/${code}`);
      if (r.status === 404) { localStorage.removeItem(key(code)); return setStatus("missing"); }
    } catch { return again(); }
    if (stop.current) return;
    const s = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/rooms/${code}/ws`);
    ws.current = s;
    let ping = 0;
    s.onopen = () => {
      const token = localStorage.getItem(key(code));
      s.send(JSON.stringify(token ? { t: "hello", token } : { t: "hello", name: name.current }));
      ping = window.setInterval(() => s.readyState === WebSocket.OPEN && s.send("ping"), 20_000);
    };
    s.onmessage = (e) => {
      if (e.data === "pong") return;
      const m = JSON.parse(e.data);
      if (m.t === "you") { localStorage.setItem(key(code), m.token); tries.current = 0; setStatus("open"); setError(null); }
      if (m.t === "state") { offset.current = m.now - Date.now(); setState(m.s); }
      if (m.t === "err") {
        if (m.code === "STALE_PHASE" || m.code === "ALREADY") return; // Doppio tocco o risposta arrivata tardi.
        setError({ code: m.code, msg: m.msg, at: Date.now() });
        if (["BAD_TOKEN", "NAME_TAKEN", "BAD_NAME", "LOCKED", "FULL"].includes(m.code)) {
          if (m.code === "BAD_TOKEN") localStorage.removeItem(key(code));
          setStatus("idle");
          s.onclose = () => clearInterval(ping);
          s.close();
        }
      }
    };
    s.onclose = (e) => {
      clearInterval(ping);
      if (ws.current !== s) return;
      if (e.code === 4001) return setStatus("replaced");
      if (e.code === 4000 || e.code === 4003) { localStorage.removeItem(key(code)); setState(null); return setStatus("removed"); }
      if (e.code === 4004) { localStorage.removeItem(key(code)); return setStatus("missing"); }
      again();
    };
  }, [code]);

  useEffect(() => {
    stop.current = false;
    if (localStorage.getItem(key(code))) void open();
    // Al ritorno in primo piano si ricollega subito, senza aspettare il prossimo tentativo.
    const back = () => {
      if (document.visibilityState !== "visible" || !localStorage.getItem(key(code))) return;
      if (ws.current?.readyState === WebSocket.OPEN) ws.current.send('{"t":"sync"}');
      else if (ws.current?.readyState !== WebSocket.CONNECTING) { tries.current = 0; void open(); }
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      stop.current = true;
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
      const s = ws.current;
      ws.current = null;
      s?.close();
    };
  }, [code, open]);

  const send = useCallback((m: object) => {
    if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(m));
    else setError({ code: "OFFLINE", msg: "Collegamento assente: sto riprovando", at: Date.now() });
  }, []);
  const join = useCallback((n: string) => { name.current = n; setError(null); setStatus("connecting"); void open(); }, [open]);
  return { state, status, error, send, join, offset, clearError: () => setError(null) };
}
