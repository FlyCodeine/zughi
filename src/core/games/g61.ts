import { line } from "../testi";
import { duelGame } from "./duello";

export const g61 = duelGame({
  id: "G61", max: 12, seconds: 120, final: true,
  how: [
    "Ognuno riceve due domande e risponde con la battuta migliore che gli viene.",
    "Ogni domanda arriva a due persone. Le risposte si sfidano senza nome e gli altri votano.",
    "Un punto a voto, due in più a chi li prende tutti. Nella seconda manche vale tutto doppio.",
    "Nel gran finale la domanda è uguale per tutti e ogni voto vale tre punti.",
  ],
  options: [
    { id: "tono", label: "Umorismo", choices: [{ v: "nero", label: "Nero" }, { v: "misto", label: "Misto" }, { v: "leggero", label: "Leggero" }], def: "nero" },
    { id: "manche", label: "Manche prima del finale", choices: [{ v: "1", label: "Una" }, { v: "2", label: "Due" }], def: "2", help: "In più di sei ne basta una." },
  ],
  rounds: (g) => Number(g.opts.manche),
  question: (g, ctx) => ctx.draw(g.opts.tono === "nero" || (g.opts.tono === "misto" && ctx.rnd(2)) ? "G61-2" : "G61-1").text,
  field: (_g, _p, n) => ({ t: "input", k: "ans", label: n ? `Risposta ${n} di 2` : "La tua risposta finale", confirm: "Consegna", max: 90, auto: true, long: true }),
  read: (_g, _p, _i, v) => line(v, 90),
});
