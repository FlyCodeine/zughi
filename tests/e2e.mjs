// Prove contro un server vero: node tests/e2e.mjs <minoranza|impostore|conduzione|lupi|seconda|sesta> [url]
// Ogni parte usa un tavolo suo: si possono lanciare insieme (npm run e2e).
import assert from "node:assert/strict";
import WebSocket from "ws";
const part = process.argv[2];
const base = process.argv[3] ?? "http://localhost:8787";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 15000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error("Attesa scaduta: " + what); await wait(15); } };

function client(code, hello) {
  const c = { s: null, errs: [], id: null, token: null, closed: null };
  c.ws = new WebSocket(`${base.replace("http", "ws")}/api/rooms/${code}/ws`);
  c.send = (m) => c.ws.send(JSON.stringify(m));
  c.act = (a) => c.send({ t: "act", phase: c.s.view.phaseId, a });
  c.ws.on("open", () => c.send({ t: "hello", ...hello }));
  c.ws.on("message", (d) => { const m = JSON.parse(d); if (m.t === "state") c.s = m.s; if (m.t === "err") c.errs.push(m.code); if (m.t === "you") Object.assign(c, { id: m.id, token: m.token }); });
  c.ws.on("close", (code) => (c.closed = code));
  c.ws.on("error", () => {});
  return c;
}
const has = (v, k) => JSON.stringify([v?.blocks, v?.cover]).includes(`"k":"${k}"`);
const choose = (v) => [...v.blocks, ...(v.cover?.blocks ?? [])].find((b) => b.t === "choose" && !b.decoy);

async function room(n) {
  const code = (await (await fetch(`${base}/api/rooms`, { method: "POST" })).json()).code, P = [];
  for (let i = 0; i < n; i++) { P.push(client(code, { name: `Gio ${i + 1}` })); if (!i) await until(() => P[0].id, "host"); }
  await until(() => P.every((p) => p.s?.seats.length === n), `${n} al tavolo`);
  return { code, P };
}

const parts = {
async minoranza() {
  const { code, P } = await room(24);
  assert.match(code, /^[A-Z]{4}$/);
  assert.equal((await fetch(`${base}/api/rooms/ZZZZ`)).status, 404);
  assert.equal((await fetch(`${base}/api/rooms`, { method: "POST", headers: { origin: "https://altro.example" } })).status, 403);

  console.log("ok  24 persone al tavolo", code);

  const dup = client(code, { name: "gio 3" });
  await until(() => dup.errs.includes("NAME_TAKEN"), "nome doppio"); dup.ws.close();
  P[5].send({ t: "start", gid: "G33" });
  await until(() => P[5].errs.includes("NOT_HOST"), "solo chi conduce");
  console.log("ok  nomi doppi e comandi altrui respinti");

  P[0].send({ t: "start", gid: "G33" });
  await until(() => P.every((p) => p.s.view), "Minoranza");
  P[0].act({ k: "next" });
  let guard = 0;
  while (!P[0].s.view.ended && guard++ < 60) {
    const before = P[0].s.view.phaseId;
    for (const p of P) { const b = p.s.view.blocks.find((x) => x.t === "buttons"); const it = b?.items.filter((i) => i.act.k === "ch"); if (it?.length) { const a = it[Math.floor(Math.random() * it.length)].act; p.act(a); p.act(a); } else if (p === P[0] && has(p.s.view, "next")) p.act({ k: "next" }); }
    await until(() => P[0].s.view.phaseId !== before, "fase Minoranza", 12000);
    await wait(60);
  }
  assert(P[0].s.view.ended);
  console.log("ok  Minoranza in 24:", P[0].s.view.blocks[0].text);
  P[23].send({ t: "leave" });
  await until(() => P[0].s.seats.length === 23 && P[23].closed === 4000, "uscita");
},
async impostore() {
  const { code, P: six } = await room(6);
  six[0].send({ t: "start", gid: "G03", opts: { rec: "si" } });
  await until(() => six.every((p) => p.s.view?.title === "Le carte"), "carte");
  const imp = six.filter((p) => JSON.stringify(p.s.view.cover).includes("impostore\",\"body"));
  assert.equal(imp.length, 1);
  const word = six.find((p) => p !== imp[0]).s.view.cover.blocks[0].title;
  six.forEach((p) => p.act({ k: "ack" }));
  await until(() => six[0].s.view.title.startsWith("Giro"), "giri");
  const oldTurn = six[0].s.view.phaseId;
  let i = 0, victim = null;
  while (six[0].s.view.title.startsWith("Giro")) {
    const now = six[0].s.view.phaseId, sp = six.find((p) => has(p.s.view, "clue"));
    if (i === 3) { // Chi sta parlando perde il collegamento e torna con il suo posto.
      victim = sp; const token = sp.token; sp.ws.terminate(); await until(() => six.some((p) => p !== sp && p.s.seats.find((x) => x.id === sp.id)?.online === false), "assenza");
      const back = client(code, { token }); await until(() => back.s?.view, "rientro"); assert.equal(back.id, sp.id); assert(has(back.s.view, "clue")); six[six.indexOf(sp)] = back; i++; continue;
    }
    if (i === 5) { sp.act({ k: "clue", v: " PAROLAA " }); await until(() => sp.errs.includes("DUPLICATE_CLUE"), "doppione"); }
    const m = { t: "act", phase: now, a: { k: "clue", v: "parola" + "abcdefghilmnopq"[i] } };
    sp.send(m); sp.send(m); i++;
    await until(() => six.every((p) => p.s.view.phaseId !== now), "turno");
  }
  const rows = six[0].s.view.blocks.find((b) => b.t === "clues").rows;
  assert.equal(rows.length, 12);
  assert(!JSON.stringify(imp[0].s).includes(`"${word}"`));
  console.log("ok  Impostore: 12 indizi, rientro a metà turno, doppio invio ignorato");
  six[1].send({ t: "act", phase: oldTurn, a: { k: "clue", v: "tardi" } });
  await until(() => six[1].errs.includes("STALE_PHASE"), "fase vecchia");
  six[0].send({ t: "pause" });
  await until(() => six.every((p) => p.s.paused), "pausa");
  assert(!JSON.stringify(six[2].s.view).includes(word));
  six[0].send({ t: "resume" });
  await until(() => six.every((p) => !p.s.paused), "ripresa");
  six[0].act({ k: "next" });
  await until(() => six.every((p) => choose(p.s.view)), "voto");
  const impName = six[0].s.seats.find((x) => x.id === (imp[0].id)).name;
  const impNow = six.find((p) => p.id === imp[0].id);
  six.forEach((p) => p.act({ k: "vote", v: p === impNow ? choose(p.s.view).options[0].id : impNow.id }));
  await until(() => has(impNow.s.view, "guess"), "tentativo");
  impNow.act({ k: "guess", v: word.toUpperCase() });
  await until(() => six.every((p) => p.s.view.ended), "fine");
  assert.equal(six[0].s.view.blocks[0].text, "Vince l'impostore");
  console.log("ok  Impostore scoperto,", impName, "indovina e vince. Punti:", six[0].s.seats.map((x) => x.score).join(" "));
},
async conduzione() {
  const { P: six } = await room(6);
  six[1].send({ t: "start", gid: "G02" });
  await until(() => six[1].errs.includes("NOT_HOST"), "solo chi conduce");
  const hostBefore = six[0].s.host;
  six[0].ws.terminate();
  await until(() => six[1].s.host !== hostBefore, "passaggio di conduzione", 25000);
  console.log("ok  chi conduce sparisce: dopo 15 secondi passa a", six[1].s.seats.find((x) => x.id === six[1].s.host).name);
  const h = six.find((p) => p.id === six[1].s.host);
  h.send({ t: "start", gid: "G02" });
  await until(() => h.errs.includes("TOO_FEW"), "troppo pochi");
},
async lupi() {
  const { P: vil } = await room(7), h = vil[0];
  h.send({ t: "start", gid: "G02", opts: { cue: "private" } });
  await until(() => vil.every((p) => p.s.view), "Lupi");
  vil.forEach((p) => p.act({ k: "ack" }));
  let cues = 0, nights = 0;
  const t0 = Date.now(), lim = process.argv[4] === "lungo" ? 900000 : 50000;
  let last = "";
  while (!h.s.view.ended && Date.now() - t0 < lim) {
    const v = h.s.view;
    if (v.phaseId !== last) {
      last = v.phaseId;
      await wait(80);
      if (v.title.startsWith("Notte")) { nights++; const awake = vil.filter((p) => p.s.view.cue).length; cues += awake; assert(awake < 7, "vibrano tutti"); assert.equal(new Set(vil.filter((p) => p.s.view.cover?.label === "Apri il pannello").map((p) => JSON.stringify(p.s.view.blocks))).size, 1); }
      for (const p of vil) { const c = choose(p.s.view); if (c) p.act({ k: c.k, v: c.options[Math.floor(Math.random() * c.options.length)].id }); else if (has(p.s.view, "ready")) p.act({ k: "ready" }); }
    }
    await wait(50);
  }
  assert(nights > 0 && cues > 0);
  console.log("ok  Lupi in 7:", nights, "finestre notturne,", cues, "richiami privati,", h.s.view.ended ? h.s.view.blocks[0].text : "in corso a " + h.s.view.title);
},
async seconda() {
  // Quattro tavoli insieme: ognuno prova un gioco della seconda ondata.
  const btn = (p, label) => [...p.s.view.blocks, ...(p.s.view.cover?.blocks ?? [])].flatMap((b) => (b.t === "buttons" ? b.items : [])).find((i) => i.label.startsWith(label))?.act;
  const text = (p) => JSON.stringify(p.s.view);
  const start = async (P, gid, opts) => { P[0].send({ t: "start", gid, opts }); await until(() => P.every((p) => p.s.view?.game === gid), gid); };
  const domanda = async () => {
    const { P } = await room(6), h = P[0];
    await start(P, "G07");
    P.forEach((p, i) => p.act({ k: "ans", v: `risposta ${i}` }));
    await until(() => P.every((p) => p.s.view.title === "Le risposte"), "risposte");
    await until(() => btn(h, "Vai al voto"), "discussione", 12000);
    h.act({ k: "next" });
    await until(() => P.every((p) => choose(p.s.view)), "voto");
    P.forEach((p, i) => p.act({ k: "vote", v: i === 1 ? P[0].id : P[1].id }));
    await until(() => P.every((p) => p.s.view.ended), "fine di Domanda sbagliata");
    console.log("ok  Domanda sbagliata in 6:", h.s.view.blocks[0].text);
  };
  const gregge = async () => {
    const { P } = await room(12), h = P[0];
    await start(P, "G28");
    for (let r = 0; r < 20 && !h.s.view.ended; r++) {
      const id = h.s.view.phaseId;
      P.forEach((p, i) => p.act({ k: "ans", v: i < 9 ? "Fragola" : i < 11 ? "fragole" : "kiwi" }));
      await until(() => h.s.view.phaseId !== id, "risposte raccolte");
      while (btn(h, "Sì, unisci")) { const f = h.s.view.phaseId, x = btn(h, "Sì, unisci").v; h.act(btn(h, "Sì, unisci")); await until(() => h.s.view.phaseId !== f || btn(h, "Sì, unisci")?.v !== x, "unione"); }
      await until(() => btn(h, "Prossima domanda"), "punti");
      const f = h.s.view.phaseId;
      h.act({ k: "next" });
      await until(() => P.every((p) => p.s.view.phaseId !== f), "domanda dopo");
    }
    assert(h.s.view.ended);
    console.log("ok  Il gregge in 12:", h.s.view.blocks[1].text);
  };
  const missioni = async () => {
    const { code, P } = await room(5), h = P[0];
    await start(P, "G36", { h: "1" });
    const late = client(code, { name: "Ritardataria" });
    await until(() => late.s?.view?.cover, "chi arriva tardi gioca");
    P[1].act({ k: "ui", v: "2" });
    await until(() => choose(P[1].s.view), "testimone");
    P[1].act({ k: "done", v: late.id });
    late.act({ k: "ui", v: "acc" });
    await until(() => choose(late.s.view)?.k === "who", "bersaglio");
    late.act({ k: "who", v: P[2].id });
    await until(() => has(late.s.view, "sus"), "descrizione");
    late.act({ k: "sus", v: "Ha fatto partire un applauso" });
    await until(() => btn(P[2], "Sì, quello facile"), "accusa ricevuta");
    assert(!text(P[3]).includes("applauso") || P[3].s.view.cover.blocks[0].items.some((i) => i.name.includes("applauso")));
    P[2].act(btn(P[2], "Sì, quello facile"));
    await until(() => text(P[2]).includes("Ti hanno scoperto"), "ammissione registrata");
    // Il testimone conferma mentre si gioca ancora: alla chiusura non resta nulla da aspettare.
    await until(() => btn(late, "Sì, confermo"), "conferma");
    late.act(btn(late, "Sì, confermo"));
    await until(() => !btn(late, "Sì, confermo"), "conferma registrata");
    h.act({ k: "close" });
    await until(() => [...P, late].every((p) => p.s.view.ended), "fine di Missioni");
    const pts = Object.fromEntries(h.s.seats.map((x) => [x.name, x.score]));
    assert.deepEqual([pts["Gio 2"], pts.Ritardataria], [3, 1]);
    console.log("ok  Missioni segrete: una persona arrivata tardi gioca, testimonia e accusa");
  };
  const scambi = async () => {
    const { P } = await room(6), h = P[0];
    await start(P, "G08", { cue: "private" });
    P.forEach((p) => p.act({ k: "ack" }));
    let last = "", n = 0;
    const t0 = Date.now(), seen = [];
    while (n < 2 && Date.now() - t0 < 45000) {
      if (h.s.view.phaseId !== last && h.s.view.title.startsWith("Notte")) {
        last = h.s.view.phaseId; n++;
        await until(() => P.every((p) => p.s.view.phaseId === last), "stessa fase");
        seen.push(P.filter((p) => p.s.view.cue).length);
        assert.equal(new Set(P.map((p) => JSON.stringify(p.s.view.blocks))).size, 1);
        for (const p of P) { const c = choose(p.s.view); if (c) p.act({ k: c.k, v: c.options[0].id }); }
      }
      await wait(40);
    }
    assert.equal(n, 2);
    console.log("ok  Notte di scambi in 6: due fasi, telefoni chiamati", seen.join(" e "));
  };
  await Promise.all([domanda(), gregge(), missioni(), scambi()]);
},
async sesta() {
  const start = async (P, gid, opts) => { P[0].send({ t: "start", gid, opts }); await until(() => P.every((p) => p.s.view?.game === gid), gid); };
  const step = async (P, f) => { const id = P[0].s.view.phaseId; f(); await until(() => P.every((p) => p.s.view.phaseId !== id), "fase dopo " + P[0].s.view.title); };
  const occhio = async () => {
    const { P } = await room(12), h = P[0];
    await start(P, "G32", { n: "5" });
    P[3].act({ k: "est", v: "boh" }); await until(() => P[3].errs.includes("BAD_NUMBER"), "numero non valido");
    for (let q = 0; q < 5; q++) {
      await step(P, () => P.forEach((p, i) => p.act({ k: "est", v: String(10 ** (i % 6)) })));
      await step(P, () => P.forEach((p) => p.act({ k: "bet", v: choose(p.s.view).options[0].id })));
      await step(P, () => h.act({ k: "next" }));
    }
    assert(h.s.view.ended); console.log("ok  A occhio in 12:", h.s.view.blocks[0].text);
  };
  const codice = async () => {
    const { P } = await room(6), h = P[0];
    await start(P, "G16"); await step(P, () => h.act({ k: "next" }));
    const board = (p) => p.s.view.blocks.find((b) => b.t === "board").cells;
    assert.equal(P.filter((p) => board(p).every((c) => c.c)).length, 2); assert.equal(P.filter((p) => board(p).every((c) => !c.c)).length, 4);
    const cap = P.find((p) => has(p.s.view, "clue")), dead = board(cap).findIndex((c) => c.c === "dead");
    cap.act({ k: "clue", v: "zzz" }); await until(() => has(cap.s.view, "num"), "quante parole");
    await step(P, () => cap.act({ k: "num", v: "1" }));
    const mate = P.find((p) => p.s.view.blocks.some((b) => b.t === "board" && b.k)); mate.act({ k: "word", v: String(dead) });
    await until(() => P.every((p) => p.s.view.ended), "parola nera"); console.log("ok  Parole in codice in 6: i colori solo ai capitani, la nera chiude la partita");
  };
  const contagio = async () => {
    const { P } = await room(12), h = P[0];
    await start(P, "G38"); await step(P, () => h.act({ k: "next" }));
    const num = (p) => JSON.stringify(p.s.view.blocks).match(/Il tuo numero: (\d+)/)[1], n = P.map(num);
    assert.equal(new Set(n).size, 12);
    await step(P, () => { P.forEach((p, i) => p.act({ k: "meet", v: n[i ^ 1] })); });
    const ill = P.filter((p) => JSON.stringify(p.s.view.cover).includes('"title":"Infetto"')).length;
    assert.equal(ill, 2); console.log("ok  Contagio in 12: sei incontri, gli infetti passano da uno a due");
  };
  await Promise.all([occhio(), codice(), contagio()]);
},
};
assert(parts[part], "Parte sconosciuta: " + part);
await parts[part]();
process.exit(0);
