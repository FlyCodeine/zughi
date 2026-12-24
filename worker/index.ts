import { DurableObject } from "cloudflare:workers";
import { GAMES } from "../src/core/games";
import * as T from "../src/core/table";
import { Err, type Act } from "../src/core/types";

type Env = { ROOMS: DurableObjectNamespace<Room>; ASSETS: Fetcher };
type Saved = { table: T.Table; tokens: Record<string, string>; active: number };
type Msg =
  | { t: "hello"; name?: string; token?: string } | { t: "act"; phase: string; a: Act; n?: number }
  | { t: "start"; gid: string; opts?: Record<string, string> } | { t: "again" } | { t: "lobby" } | { t: "pause" } | { t: "resume" }
  | { t: "kick"; id: string } | { t: "host"; id: string } | { t: "lock"; v: boolean } | { t: "pick"; gid: string } | { t: "watch"; v: boolean } | { t: "leave" } | { t: "sync" };

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE = /^[A-HJ-NP-Z]{4}$/;
const HOST_GRACE = 15_000;
const IDLE = 6 * 3600_000;

/** Una stanza: unica autorità su stato, sorteggi e scadenze. Si cancella da sola quando resta inattiva. */
export class Room extends DurableObject<Env> {
  private s: Saved | null = null;
  private sent = new WeakMap<WebSocket, string>();
  private rate = new WeakMap<WebSocket, { at: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get<Saved>("s")) ?? null; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async create(code: string): Promise<boolean> {
    if (this.s) return false;
    this.s = { table: T.newTable(code, false), tokens: {}, active: Date.now() };
    await this.save();
    return true;
  }

  async exists(): Promise<boolean> { return !!this.s; }

  async fetch(): Promise<Response> {
    if (!this.s) return new Response("Tavolo inesistente", { status: 404 });
    if (this.ctx.getWebSockets().length > 220) return new Response("Tavolo pieno", { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const s = this.s;
    if (!s) return ws.close(4004, "gone");
    if (typeof raw !== "string" || raw.length > 8192 || this.flooding(ws)) return ws.close(1008, "limit");
    const now = Date.now();
    let m: Msg, n: number | undefined;
    try { m = JSON.parse(raw); n = (m as any).n; } catch { return ws.close(1003, "json"); }
    try { T.tick(s.table, T.makeCtx(s.table, now)); }
    catch (e) { console.error("scadenza fallita", String(e)); T.toLobby(s.table, "La partita si è interrotta per un errore. Nessun punto assegnato."); }
    // Un comando rifiutato a metà non deve lasciare lo stato incoerente.
    const before = structuredClone(s);
    try {
      this.handle(ws, m, s, now);
      s.active = now;
    } catch (e) {
      this.s = before;
      if (!(e instanceof Err)) console.error("comando fallito", m?.t, String(e));
      ws.send(JSON.stringify({ t: "err", n, code: e instanceof Err ? e.code : "INTERNAL", msg: e instanceof Err ? e.message : "Qualcosa è andato storto. Riprova." }));
    }
    await this.flush();
  }

  private handle(ws: WebSocket, m: Msg, s: Saved, now: number) {
    const t = s.table, ctx = T.makeCtx(t, now);
    if (m.t === "hello") return this.hello(ws, m, s, now);
    const id: string | undefined = ws.deserializeAttachment()?.id;
    if (!id || !t.seats.some((x) => x.id === id)) throw new Err("NO_SEAT", "Entra prima al tavolo");
    const host = () => { if (id !== t.host) throw new Err("NOT_HOST", "Può farlo solo chi conduce"); };
    switch (m.t) {
      case "sync": this.sent.delete(ws); return;
      case "act": return T.act(t, id, String(m.phase), m.a, ctx);
      case "start": host(); return T.startGame(t, String(m.gid), m.opts, ctx);
      case "again": host(); if (t.gid) T.startGame(t, t.gid, t.opts, ctx); return;
      case "lobby": {
        host();
        const running = t.g && t.g.phase !== "END";
        return T.toLobby(t, running ? "Partita annullata da chi conduce. Nessun punto assegnato." : undefined);
      }
      case "pause": host(); return T.pause(t, ctx);
      case "resume": host(); return T.resume(t, ctx);
      case "pick": host(); if (GAMES[String(m.gid)]?.modes.many) t.pick = String(m.gid); return;
      case "lock": host(); t.locked = !!m.v; return;
      case "host": host(); if (t.seats.some((x) => x.id === m.id && x.online)) t.host = m.id; return;
      case "watch": { const seat = t.seats.find((x) => x.id === id)!; seat.watch = !!m.v; return; }
      case "kick": host(); if (m.id !== id) this.drop(m.id, s, ctx, 4003); return;
      case "leave": return this.drop(id, s, ctx, 4000);
      default: throw new Err("BAD_TYPE", "Comando sconosciuto");
    }
  }

  private hello(ws: WebSocket, m: { name?: string; token?: string }, s: Saved, now: number) {
    if (ws.deserializeAttachment()?.id) return;
    let id = m.token ? Object.keys(s.tokens).find((k) => s.tokens[k] === m.token) : undefined;
    if (m.token && !id) throw new Err("BAD_TOKEN", "Il tuo posto non c'è più: rientra con il nome");
    if (id) {
      const seat = s.table.seats.find((x) => x.id === id)!;
      seat.online = true;
      delete seat.offAt;
      // Un solo dispositivo per posto: il collegamento vecchio si chiude.
      for (const o of this.ctx.getWebSockets()) if (o !== ws && o.deserializeAttachment()?.id === id) { o.serializeAttachment(null); o.close(4001, "replaced"); }
    } else {
      id = T.addSeat(s.table, m.name, now).id;
      T.joinRunning(s.table, id, T.makeCtx(s.table, now));
      s.tokens[id] = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    ws.serializeAttachment({ id });
    ws.send(JSON.stringify({ t: "you", id, token: s.tokens[id] }));
  }

  private drop(id: string, s: Saved, ctx: ReturnType<typeof T.makeCtx>, code: number) {
    T.removeSeat(s.table, id, ctx);
    delete s.tokens[id];
    for (const o of this.ctx.getWebSockets()) if (o.deserializeAttachment()?.id === id) { o.serializeAttachment(null); o.close(code, "removed"); }
  }

  async webSocketClose(ws: WebSocket) { await this.lost(ws); }
  async webSocketError(ws: WebSocket) { await this.lost(ws); }

  private async lost(ws: WebSocket) {
    const id = ws.deserializeAttachment()?.id;
    const seat = this.s?.table.seats.find((x) => x.id === id);
    if (!seat || this.ctx.getWebSockets().some((o) => o !== ws && o.readyState === WebSocket.OPEN && o.deserializeAttachment()?.id === id)) return;
    seat.online = false;
    seat.offAt = Date.now();
    await this.flush();
  }

  async alarm() {
    const s = this.s, now = Date.now();
    if (!s) return;
    if (now >= s.active + IDLE) return this.destroy();
    try { T.tick(s.table, T.makeCtx(s.table, now)); }
    catch (e) { console.error("scadenza fallita", String(e)); T.toLobby(s.table, "La partita si è interrotta per un errore. Nessun punto assegnato."); }
    const h = s.table.seats.find((x) => x.id === s.table.host);
    if (h && !h.online && now >= (h.offAt ?? 0) + HOST_GRACE && s.table.seats.some((x) => x.online)) T.passHost(s.table);
    await this.flush();
  }

  private async destroy() {
    for (const ws of this.ctx.getWebSockets()) ws.close(4004, "gone");
    this.s = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  /** Salva, programma la prossima sveglia e manda a ciascuno solo la propria vista, se è cambiata. */
  private async flush() {
    if (!this.s) return;
    await this.save();
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const id = ws.deserializeAttachment()?.id;
      if (!id || ws.readyState !== WebSocket.OPEN) continue;
      const body = JSON.stringify(T.show(this.s.table, id, now));
      if (this.sent.get(ws) === body) continue;
      this.sent.set(ws, body);
      ws.send(`{"t":"state","now":${now},"s":${body}}`);
    }
  }

  private async save() {
    const s = this.s!, t = s.table;
    await this.ctx.storage.put("s", s);
    const h = t.seats.find((x) => x.id === t.host);
    const at = [s.active + IDLE];
    if (t.g && t.paused === null && t.g.phase !== "END" && t.g.deadline !== null) at.push(t.g.deadline);
    if (h && !h.online && t.seats.some((x) => x.online)) at.push((h.offAt ?? 0) + HOST_GRACE);
    await this.ctx.storage.setAlarm(Math.max(Date.now(), Math.min(...at)));
  }

  private flooding(ws: WebSocket) {
    const now = Date.now(), r = this.rate.get(ws);
    if (!r || now - r.at > 10_000) { this.rate.set(ws, { at: now, n: 1 }); return false; }
    return ++r.n > 60;
  }
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== url.host) return json({ error: "Origine non ammessa" }, 403);
    if (url.pathname === "/api/rooms" && req.method === "POST") {
      for (let i = 0; i < 8; i++) {
        const code = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => ALPHABET[b % 24]).join("");
        if (await env.ROOMS.get(env.ROOMS.idFromName(code)).create(code)) return json({ code });
      }
      return json({ error: "Nessuna sigla libera. Riprova tra poco." }, 503);
    }
    const m = url.pathname.match(/^\/api\/rooms\/([^/]+)(\/ws)?$/);
    if (m && CODE.test(m[1])) {
      const room = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
      if (!m[2]) return (await room.exists()) ? json({ ok: true }) : json({ error: "Tavolo inesistente" }, 404);
      if (req.headers.get("upgrade") !== "websocket") return json({ error: "Serve un WebSocket" }, 426);
      return room.fetch(req);
    }
    return json({ error: "Non trovato" }, 404);
  },
} satisfies ExportedHandler<Env>;
