import type { Cue } from "../core/types";

const PATTERN: Record<Cue["kind"], number[]> = { NIGHT: [150], TURN: [80], DAWN: [80, 100, 80] };
export const canVibrate = () => typeof navigator.vibrate === "function";
export const vibraPref = {
  get: () => canVibrate() && localStorage.getItem("vibra") === "si",
  set: (on: boolean) => localStorage.setItem("vibra", on ? "si" : "no"),
};

/** Ogni richiamo parte al massimo una volta, solo a schermo visibile e prima della sua scadenza. */
export function makeCue(vibrate: ((p: number[]) => boolean) | undefined, done = new Set<string>()) {
  return (cue: Cue | undefined, s: { now: number; visible: boolean; enabled: boolean }): boolean => {
    if (!cue || !s.enabled || !s.visible || s.now >= cue.expiresAt || done.has(cue.id) || !vibrate) return false;
    done.add(cue.id);
    try { return vibrate(PATTERN[cue.kind]) === true; } catch { return false; }
  };
}
export const signal = makeCue(typeof navigator !== "undefined" && typeof navigator.vibrate === "function" ? (p) => navigator.vibrate(p) : undefined);

/** Tiene acceso lo schermo durante la partita e riprova quando la pagina torna visibile. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null, off = false;
  const ask = async () => {
    if (off || document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
    try { lock = await navigator.wakeLock.request("screen"); if (off) void lock.release(); } catch { /* rifiutato: si gioca lo stesso */ }
  };
  void ask();
  document.addEventListener("visibilitychange", ask);
  return () => { off = true; document.removeEventListener("visibilitychange", ask); void lock?.release().catch(() => {}); };
}

let audio: AudioContext | null = null;
/** Va chiamata da un tocco: i browser bloccano l'audio non richiesto. */
export function unlockAudio() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* senza audio resta il segnale visivo */ }
}
function blip(freq: number, len: number, vol: number, type: OscillatorType = "square") {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime);
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + len);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + len);
}
export const canSpeak = () => typeof speechSynthesis !== "undefined";
/** Legge una frase in italiano. La prima volta deve partire da un tocco, altrimenti l'iPhone la blocca. */
export function speak(text: string) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text), it = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("it"));
  u.lang = "it-IT";
  if (it) u.voice = it;
  u.rate = 0.95;
  speechSynthesis.speak(u);
}
export const hush = () => { if (canSpeak()) speechSynthesis.cancel(); };

export const tickSound = () => blip(900, 0.05, 0.15);
export function boomSound() {
  if (audio) {
    const len = 1.1, buf = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = audio.createBufferSource(), g = audio.createGain();
    s.buffer = buf;
    g.gain.value = 0.9;
    s.connect(g).connect(audio.destination);
    s.start();
    blip(90, 0.9, 0.9, "sawtooth");
  }
  if (canVibrate()) navigator.vibrate([400, 80, 400]);
}
