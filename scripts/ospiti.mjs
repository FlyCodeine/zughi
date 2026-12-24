// Ospiti finti per provare l'interfaccia: node scripts/ospiti.mjs SIGLA [quanti] [secondi]
import WebSocket from "ws";
const [code, n = 5, secs = 240] = process.argv.slice(2);
const names = ["Marta", "Luca", "Anna", "Nico", "Giulia", "Leo", "Sara", "Teo", "Irene", "Dario", "Bea", "Ugo"];
for (let i = 0; i < n; i++) {
  const ws = new WebSocket(`ws://localhost:8787/api/rooms/${code}/ws`);
  let last = "";
  ws.on("open", () => ws.send(JSON.stringify({ t: "hello", name: names[i] ?? `Ospite ${i}` })));
  ws.on("message", (d) => {
    const m = JSON.parse(d), v = m.s?.view;
    if (m.t !== "state" || !v || v.ended || v.phaseId === last) return;
    last = v.phaseId;
    setTimeout(() => {
      const b = [...v.blocks, ...(v.cover?.blocks ?? [])].find((b) => (b.t === "choose" && !b.decoy) || b.t === "input" || b.t === "buttons");
      if (!b) return;
      const a = b.t === "choose" ? { k: b.k, v: b.options[Math.floor(Math.random() * b.options.length)].id } : b.t === "input" ? { k: b.k, v: "parola" + "abcdefghilmnopqrstuvz"[Math.floor(Math.random() * 20)] + "aeiou"[i % 5] } : b.items[0].act;
      ws.send(JSON.stringify({ t: "act", phase: v.phaseId, a }));
    }, 700 + 250 * i);
  });
}
setTimeout(() => process.exit(0), secs * 1000);
