import type { ReactNode } from "react";

/** I quattro semi delle carte italiane, uno per famiglia di giochi. */
export type Suit = "spade" | "bastoni" | "coppe" | "denari";
export const SUIT: Record<string, Suit> = { risate: "coppe", ruoli: "spade", parole: "bastoni", compagnia: "coppe", bluff: "denari", gruppi: "denari", nuovi: "denari", tavolo: "denari" };

export function SuitArt({ suit }: { suit: Suit }) {
  const ink = "var(--ink)";
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="suit" fill="none" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
      {suit === "denari" && (<>
        <circle cx="32" cy="32" r="25" fill="var(--amber)" />
        <circle cx="32" cy="32" r="18" fill="#fff" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M32 15.5 L36 27 L28 27 Z" fill="var(--suit-red)" strokeWidth="1.4" transform={`rotate(${i * 45} 32 32)`} />)}
        <circle cx="32" cy="32" r="7" fill="var(--amber)" />
      </>)}
      {suit === "coppe" && (<>
        <path d="M14 9 H50 C50 27 43 36 32 36 C21 36 14 27 14 9 Z" fill="var(--suit-red)" />
        <path d="M14 9 H50 L48.8 17 H15.2 Z" fill="var(--amber)" />
        <path d="M29 36 H35 V46 H29 Z" fill="var(--amber)" />
        <circle cx="32" cy="41" r="5" fill="var(--suit-blue)" />
        <path d="M19 57 C19 50 25 46 32 46 C39 46 45 50 45 57 Z" fill="var(--suit-red)" />
      </>)}
      {suit === "spade" && (<g transform="rotate(38 32 32)">
        <path d="M32 2 L37 10 V42 H27 V10 Z" fill="var(--suit-blue)" />
        <path d="M32 8 V40" stroke="#fff" strokeWidth="1.8" />
        <path d="M17 42 H47 V47 H17 Z" fill="var(--amber)" />
        <path d="M29 47 H35 V57 H29 Z" fill="var(--suit-red)" />
        <circle cx="32" cy="59" r="3.4" fill="var(--amber)" />
      </g>)}
      {suit === "bastoni" && (<g transform="rotate(-34 32 32)">
        <path d="M27 60 C25 42 21 26 23 11 C24 3 40 3 41 11 C43 26 39 42 37 60 Z" fill="var(--suit-green)" />
        <path d="M24 24 C17 22 14 17 14 12 C20 12 24 16 24 24 Z" fill="var(--amber)" />
        <path d="M40 34 C47 32 50 27 50 22 C44 22 40 26 40 34 Z" fill="var(--amber)" />
        <path d="M30 18 C32 20 34 20 36 18 M29 44 C31 46 34 46 35 44" />
      </g>)}
    </svg>
  );
}

const A = "var(--amber)", R = "var(--suit-red)", B = "var(--suit-blue)", V = "var(--suit-green)", W = "#fff", K = "#10241a", P = "#f6c9a8";

/** Un disegno per gioco, con lo stesso tratto. Il secondo valore è il colore del riquadro. */
const ART: Record<string, [string, ReactNode]> = {
  // Occhiolino
  G01: ["#f7c6c0", <><circle cx="32" cy="33" r="23" fill={P} /><path d="M9 30 C10 12 22 6 32 6 C42 6 54 12 55 30 C46 22 20 20 9 30 Z" fill={K} /><circle cx="23" cy="33" r="3" fill={K} /><path d="M37 34 C40 30 45 30 48 34" /><path d="M22 45 C28 51 38 51 43 43" /></>],
  // Lupo e luna
  G02: ["#c9d3ea", <><circle cx="46" cy="17" r="11" fill={A} /><path d="M12 58 L15 30 L10 14 L23 23 H33 L45 14 L41 31 L52 40 L43 46 L33 46 L38 58 Z" fill="#7b8794" /><circle cx="33" cy="32" r="2.4" fill={A} /><path d="M52 40 L46 40" strokeWidth="4" /></>],
  // Maschera
  G03: ["#d9cdf0", <><path d="M6 20 C18 14 27 17 32 20 C37 17 46 14 58 20 C59 38 48 46 40 44 C35 43 34 38 32 38 C30 38 29 43 24 44 C16 46 5 38 6 20 Z" fill={R} /><path d="M14 28 C18 23 24 25 26 31 C21 34 16 33 14 28 Z M50 28 C46 23 40 25 38 31 C43 34 48 33 50 28 Z" fill={W} /><path d="M10 40 L5 56 M54 40 L59 56" /></>],
  // Benda sugli occhi
  G04: ["#cfe6d6", <><circle cx="30" cy="34" r="22" fill={P} /><path d="M8 27 C20 22 42 22 52 28 L51 39 C40 34 20 34 9 39 Z" fill={B} /><path d="M51 32 L61 25 L58 34 L62 42 L51 36" fill={B} /><path d="M24 48 H36" /></>],
  // Segnaposto
  G05: ["#fbe3a8", <><path d="M4 48 L20 40 L42 47 L60 39 V56 L42 62 L20 56 L4 62 Z" fill={V} /><path d="M20 40 V56 M42 47 V62" /><path d="M32 47 C20 32 17 27 17 20 A15 15 0 0 1 47 20 C47 27 44 32 32 47 Z" fill={R} /><path d="M28 16 C28 10 37 10 37 16 C37 20 32 20 32 25 M32 29 V29.5" stroke={W} strokeWidth="3.4" /></>],
  // Camaleonte
  G06: ["#d6ecc3", <><path d="M4 50 H60" stroke="#7a4b22" strokeWidth="6" /><path d="M12 46 C12 26 26 18 38 20 C40 12 54 14 57 27 C52 33 47 32 43 34 C42 42 38 46 34 46 Z" fill={V} /><circle cx="46" cy="23" r="5" fill={A} /><circle cx="47" cy="23" r="1.6" fill={K} /><path d="M12 46 C2 44 3 30 11 32 C16 33 14 40 10 38" /><path d="M22 28 L26 34 M31 24 L34 31" stroke={A} /></>],
  // Fumetti in disaccordo
  G07: ["#cfe0f7", <><path d="M4 8 H40 V32 H20 L12 41 V32 H4 Z" fill={W} /><path d="M17 16 C17 11 27 11 27 16 C27 20 22 19 22 23 M22 27 V27.5" strokeWidth="3" /><path d="M26 38 H60 V56 H54 V63 L46 56 H26 Z" fill={R} /><path d="M37 42 L48 52 M48 42 L37 52" stroke={W} strokeWidth="3.4" /></>],
  // Due carte che si scambiano
  G08: ["#c4c9e6", <><rect x="7" y="17" width="22" height="32" rx="3" fill={B} transform="rotate(-9 18 33)" /><rect x="35" y="17" width="22" height="32" rx="3" fill={W} transform="rotate(9 46 33)" /><path d="M49 27 A7 7 0 1 0 49 40 A6 6 0 0 1 49 27 Z" fill={A} /><path d="M18 11 C26 3 38 3 45 10 M45 10 L45 3 M45 10 L38 10 M46 55 C38 63 26 63 19 56 M19 56 V63 M19 56 H26" /></>],
  // Bocca chiusa dalla zip
  G13: ["#f9cfd9", <><path d="M6 32 C16 14 26 18 32 23 C38 18 48 14 58 32 C46 50 18 50 6 32 Z" fill={R} /><path d="M8 32 H56" strokeWidth="7" /><path d="M10 32 H54" stroke={A} strokeWidth="3.4" strokeDasharray="2.6 3.6" strokeLinecap="butt" /><path d="M46 28 H53 V44 H46 Z" fill={A} /></>],
  // Cappello con i biglietti
  G15: ["#fce0b5", <><path d="M20 8 L31 5 L35 23 L23 25 Z" fill={W} /><path d="M37 4 L49 9 L43 25 L33 22 Z" fill={A} /><path d="M12 24 H52 L47 53 C40 57 24 57 17 53 Z" fill={K} /><path d="M14 36 H50 L49 43 H15 Z" fill={R} /><ellipse cx="32" cy="25" rx="26" ry="5" fill={K} /></>],
  // Bomba
  G22: ["#ffd0a6", <><circle cx="28" cy="38" r="21" fill={K} /><path d="M36 14 L46 20 L42 27 L32 20 Z" fill="#5a6b62" /><path d="M42 17 C45 9 52 9 54 14" stroke="#7a4b22" strokeWidth="3.4" /><path d="M55 6 V11 M61 12 L56 14 M60 21 L56 17 M49 5 L52 10" stroke={R} strokeWidth="3" /><path d="M16 34 C17 28 21 25 25 25" stroke={W} strokeWidth="3.4" /></>],
  // Mano alzata
  G23: ["#cdebe6", <><path d="M18 60 V46 L8 33 C6 29 11 26 14 30 L19 36 V13 C19 8 26 8 26 13 V30 V8 C26 3 33 3 33 8 V30 V11 C33 6 40 6 40 11 V32 V18 C40 13 47 13 47 18 V44 C47 52 43 54 43 60 Z" fill={P} /><path d="M14 56 H48 V63 H14 Z" fill={B} /></>],
  // Coppa con corona di voti
  G24: ["#fdeaa0", <><path d="M18 8 H46 V22 C46 33 39 38 32 38 C25 38 18 33 18 22 Z" fill={A} /><path d="M18 13 H8 C8 24 13 28 19 28 M46 13 H56 C56 24 51 28 45 28" /><path d="M29 38 H35 V48 H29 Z" fill={A} /><path d="M18 48 H46 V58 H18 Z" fill={R} /><path d="M32 13 L34.6 19 L41 19.5 L36 23.6 L37.6 30 L32 26.6 L26.4 30 L28 23.6 L23 19.5 L29.4 19 Z" fill={W} strokeWidth="1.6" /></>],
  // Pecora
  G28: ["#cdeac0", <><path d="M22 48 V60 M42 48 V60" strokeWidth="5" /><path d="M14 45 C4 43 4 30 13 28 C12 17 25 13 31 19 C38 11 52 16 50 27 C60 30 59 44 49 45 C44 53 34 52 31 48 C27 53 17 52 14 45 Z" fill={W} /><ellipse cx="15" cy="33" rx="8" ry="10" fill={K} /><circle cx="13" cy="31" r="1.8" fill={W} strokeWidth="0" /><path d="M21 26 L28 25" strokeWidth="5" /></>],
  // Due gruppi, il piccolo resta in piedi
  G33: ["#d3daf5", <>{[[8, 44], [18, 40], [28, 44]].map(([x, y]) => <g key={x}><circle cx={x + 2} cy={y - 7} r="5" fill="#9aa7b0" /><path d={`M${x - 5} ${y + 13} C${x - 5} ${y - 3} ${x + 9} ${y - 3} ${x + 9} ${y + 13} Z`} fill="#9aa7b0" /></g>)}<path d="M39 60 H61 V34 H39 Z" fill={A} /><circle cx="50" cy="13" r="6" fill={R} /><path d="M41 34 C41 18 59 18 59 34 Z" fill={R} /><path d="M50 41 V53 M46 45 L50 41" strokeWidth="3" /></>],
  // Busta segreta
  G36: ["#f3d2b3", <><path d="M5 16 H59 V52 H5 Z" fill={W} /><path d="M5 16 L32 37 L59 16" fill="#f4ead8" /><path d="M5 52 L25 32 M59 52 L39 32" /><circle cx="32" cy="38" r="9" fill={R} /><path d="M28.5 38 L31 41 L36 35.5" stroke={W} strokeWidth="3" /></>],
  // Ventaglio di carte con il sette
  G57: ["#b9e3f2", <><rect x="8" y="17" width="25" height="37" rx="4" fill={R} transform="rotate(-20 20 36)" /><rect x="31" y="17" width="25" height="37" rx="4" fill={A} transform="rotate(20 44 36)" /><rect x="18" y="9" width="28" height="42" rx="4" fill={W} /><path d="M25 20 H39 L30 41" stroke={B} strokeWidth="5" /></>],
  // Due fumetti con segni inventati
  G58: ["#f2c79d", <><path d="M8 62 C6 40 10 14 32 5 C54 14 58 40 56 62 Z" fill="#a9754a" /><path d="M20 62 C19 44 22 30 32 25 C42 30 45 44 44 62 Z" fill={K} /><path d="M32 60 C23 60 24 50 30 44 C30 50 34 48 33 41 C41 47 42 60 32 60 Z" fill={A} /><path d="M17 21 L21 16 L24 22 M41 14 V21 M38 17.5 H44 M13 36 A3 3 0 1 0 13.1 36 M49 32 L53 38 M53 32 L49 38" stroke={W} /></>],
  // Traguardo e lumaca in corsa
  G59: ["#ffd3e0", <><path d="M8 4 V34" strokeWidth="3.4" /><path d="M8 5 H36 V21 H8 Z" fill={W} /><path d="M8 5 H15 V10.300 H8 Z M22 5 H29 V10.300 H22 Z M15 10.300 H22 V15.600 H15 Z M29 10.300 H36 V15.600 H29 Z M8 15.600 H15 V21 H8 Z M22 15.600 H29 V21 H22 Z" fill={K} strokeWidth="0" /><path d="M10 58 C10 50 20 50 26 50 H46 C46 42 46 36 51 35 C59 34 60 44 56 52 C54 58 50 59 44 59 Z" fill={A} /><circle cx="30" cy="42" r="14" fill={R} /><path d="M30 42 C30 38 36 39 35 44 C34 49 24 49 23 42 C23 35 32 32 38 37" /><path d="M52 35 L50 26 M56 36 L59 28 M4 46 H10 M2 53 H8" /></>],
  // Foglio, matita e filo del telefono
  G19: ["#d9d2f5", <><rect x="7" y="8" width="38" height="46" rx="3" fill={W} transform="rotate(-6 26 31)" /><path d="M15 40 C15 30 23 26 27 32 C31 38 38 34 37 26" stroke={B} strokeWidth="3.4" /><circle cx="20" cy="21" r="3" fill={K} /><circle cx="31" cy="19" r="3" fill={K} /><path d="M38 52 L52 20 L59 23 L45 55 L37 59 Z" fill={A} /><path d="M52 20 L55 13 L62 16 L59 23 Z" fill={R} /><path d="M37 59 L38 52 L45 55 Z" fill={W} /></>],
  // Foglio piegato a fisarmonica
  G60: ["#c9ecd2", <><path d="M12 6 H48 L54 19 H18 Z" fill={W} /><path d="M18 19 H54 L46 32 H10 Z" fill={A} /><path d="M10 32 H46 L54 45 H18 Z" fill={W} /><path d="M18 45 H54 L46 58 H10 Z" fill={R} /><path d="M22 12.500 H40 M22 25.500 H38 M20 38.500 H40 M22 51.500 H36" strokeWidth="3" /></>],
  // Teschio che ride in un fumetto
  G61: ["#ffd98a", <><path d="M5 6 H59 V46 H34 L22 60 L23 46 H5 Z" fill={W} /><path d="M20 24 C20 14 44 14 44 24 C44 29 42 31 40 32 V38 H24 V32 C22 31 20 29 20 24 Z" fill={K} /><circle cx="27" cy="25" r="3.2" fill={A} stroke="none" /><circle cx="37" cy="25" r="3.2" fill={A} stroke="none" /><path d="M28.500 33 V38 M32 33 V38 M35.500 33 V38" stroke={W} strokeWidth="1.8" /></>],
  // Una carta nera sopra una bianca, con la bara
  G62: ["#e6b8b3", <><rect x="28" y="9" width="28" height="42" rx="4" fill={W} transform="rotate(14 42 30)" /><rect x="9" y="10" width="30" height="45" rx="4" fill={K} /><path d="M20 19 H28 L33 28 L28 47 H20 L15 28 Z" fill={R} stroke={W} /><path d="M24 25 V37 M20 29 H28" stroke={W} strokeWidth="2.800" /></>],
  // Maglietta con una faccia storta
  G63: ["#bfe4ef", <><path d="M21 7 C25 14 39 14 43 7 L60 17 L54 31 L48 28 V58 H16 V28 L10 31 L4 17 Z" fill={R} /><circle cx="26" cy="28" r="4.500" fill={W} /><circle cx="38" cy="26" r="3" fill={W} /><circle cx="27" cy="29" r="1.200" fill={K} /><circle cx="38" cy="26" r="1" fill={K} /><path d="M23 40 C28 48 34 34 42 42" stroke={W} strokeWidth="3.4" /></>],
  // Cravatta e valigetta
  G64: ["#d6dbe2", <><path d="M4 28 H60 V58 H4 Z" fill="#8a5a33" /><path d="M22 28 V20 H42 V28" /><path d="M4 41 H60" /><path d="M27 4 H37 L35 13 L41 42 L32 51 L23 42 L29 13 Z" fill={B} /><path d="M26 25 L38 31 M24.500 34 L39 41" stroke={W} strokeWidth="3" /></>],
  // Tela, tratti di colori diversi e un baffo finto
  G12: ["#ffd9b8", <><path d="M32 4 V10 M14 60 L20 46 M50 60 L44 46" /><rect x="8" y="10" width="48" height="37" rx="3" fill={W} /><path d="M15 38 C18 22 26 18 30 28" stroke={R} strokeWidth="3.600" /><path d="M30 28 C34 38 38 38 40 26" stroke={B} strokeWidth="3.600" /><path d="M40 26 C42 17 48 18 49 24" stroke={V} strokeWidth="3.600" /><circle cx="22" cy="19" r="2.600" fill={A} /></>],
  // Quadrante con la lancetta
  G18: ["#cfe3ff", <><path d="M4 46 A28 28 0 0 1 60 46 Z" fill={B} /><path d="M32 46 L36.900 18.400 A28 28 0 0 1 53.400 28 Z" fill={A} /><path d="M32 46 L41.600 19.700 A28 28 0 0 1 50 24.600 Z" fill={R} /><path d="M4 46 A28 28 0 0 1 60 46 Z" /><path d="M32 46 L45 24" stroke={W} strokeWidth="4.600" /><circle cx="32" cy="46" r="5" fill={K} /></>],
  // Dizionario con il naso lungo
  G20: ["#dff0c4", <><path d="M10 10 C10 6 13 5 16 5 H44 V52 H16 C12 52 10 54 10 57 Z" fill={R} /><path d="M10 57 C10 54 12 52 16 52 H44 V60 H14 C11 60 10 59 10 57 Z" fill={W} /><circle cx="22" cy="22" r="2.400" fill={K} /><circle cx="33" cy="22" r="2.400" fill={K} /><path d="M27 28 H57 A3.500 3.500 0 0 1 57 35 H27 Z" fill={P} /><path d="M21 42 C26 46 31 45 35 41" /></>],
  // Bicchiere rovesciato e due dadi
  G30: ["#f7c9a9", <><path d="M14 40 L20 7 H44 L50 40 Z" fill="#8a5a33" /><path d="M18 18 H46" /><path d="M12 40 H52" strokeWidth="4" /><rect x="8" y="42" width="18" height="18" rx="4" fill={W} /><rect x="34" y="42" width="18" height="18" rx="4" fill={A} /><circle cx="13.500" cy="47.500" r="1.500" fill={K} /><circle cx="20.500" cy="54.500" r="1.500" fill={K} /><circle cx="17" cy="51" r="1.500" fill={K} /><circle cx="43" cy="51" r="3" fill={K} /></>],
  // Martelletto del giudice
  G39: ["#d8cdf0", <><path d="M8 52 H42 V59 H8 Z" fill="#8a5a33" /><path d="M34 27 L58 49 L54 54 L30 32 Z" fill={A} /><path d="M12 25 L31 6 L42 17 L23 36 Z" fill="#8a5a33" /><path d="M8 25 L12 21 L27 36 L23 40 Z M27 6 L31 2 L46 17 L42 21 Z" fill={R} /><path d="M18 45 V49 M28 45 V49" /></>],
  // Tre carte in salita con il numero coperto
  G65: ["#fbe3a4", <><rect x="4" y="36" width="18" height="24" rx="3" fill={W} /><rect x="23" y="22" width="18" height="24" rx="3" fill={A} /><rect x="42" y="8" width="18" height="24" rx="3" fill={R} /><path d="M11 43 L13.500 41 V54" strokeWidth="3" /><path d="M29 30 C29 26 35 26 35 30 C35 33 32 33 32 36" strokeWidth="3" /><circle cx="32" cy="40.500" r="1" fill={K} /><path d="M46.500 15 L49 13 V26" stroke={W} strokeWidth="2.600" /><path d="M53 15 V25" stroke={W} strokeWidth="6" /><path d="M27 58 H52 M46 53 L52 58 L46 63" /></>],
  // Miccia tagliata su un ingranaggio
  G09: ["#cfd6dc", <><path d="M27 8 H37 L38 15 L44 18 L51 15 L56 23 L51 28 V36 L56 41 L51 49 L44 46 L38 49 L37 56 H27 L26 49 L20 46 L13 49 L8 41 L13 36 V28 L8 23 L13 15 L20 18 L26 15 Z" fill={B} /><circle cx="32" cy="32" r="10" fill={W} /><path d="M6 58 L30 34 M36 28 L58 6" stroke={R} strokeWidth="5" /></>],
  // Due porte e una bomba in mezzo
  G10: ["#f4c4b4", <><path d="M4 8 H24 V58 H4 Z" fill={R} /><path d="M40 8 H60 V58 H40 Z" fill={B} /><circle cx="19" cy="34" r="2" fill={A} /><circle cx="45" cy="34" r="2" fill={A} /><path d="M24 22 H38 M38 22 L33 17 M38 22 L33 27 M40 44 H26 M26 44 L31 39 M26 44 L31 49" strokeWidth="3" /></>],
  // Griglia di parole con la casella nera
  G16: ["#cde3d8", <>{[0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => <rect key={`${x}${y}`} x={6 + x * 18} y={8 + y * 17} width="16" height="14" rx="3" fill={[R, W, B, W, K, R, B, R, W][y * 3 + x]} />))}</>],
  // Foglietti uguali cancellati
  G17: ["#fdeaa0", <><rect x="6" y="9" width="34" height="16" rx="3" fill={W} /><rect x="6" y="39" width="34" height="16" rx="3" fill={W} /><path d="M12 17 H34 M12 47 H34" strokeWidth="3" /><path d="M8 24 L38 10 M8 54 L38 40" stroke={R} strokeWidth="4" /><path d="M51 16 L54.500 25 L64 25.500 L56.500 31.500 L59 41 L51 35.500 L43 41 L45.500 31.500 L38 25.500 L47.500 25 Z" fill={A} /></>],
  // Tre fumetti, uno col naso lungo
  G26: ["#d5ecd0", <><circle cx="15" cy="20" r="11" fill={V} /><path d="M10 20 L14 24 L21 16" stroke={W} strokeWidth="3" /><circle cx="15" cy="47" r="11" fill={V} /><path d="M10 47 L14 51 L21 43" stroke={W} strokeWidth="3" /><circle cx="43" cy="33" r="15" fill={P} /><path d="M46 31 H61 A3 3 0 0 1 61 37 H46 Z" fill={P} /><circle cx="39" cy="28" r="2" fill={K} /><circle cx="48" cy="27" r="2" fill={K} /><path d="M36 41 C40 44 44 44 47 41" /></>],
  // Occhio con righello
  G32: ["#c8e4f4", <><path d="M4 24 C16 6 48 6 60 24 C48 42 16 42 4 24 Z" fill={W} /><circle cx="32" cy="24" r="10" fill={B} /><circle cx="32" cy="24" r="4" fill={K} /><path d="M4 46 H60 V59 H4 Z" fill={A} /><path d="M12 46 V52 M20 46 V54 M28 46 V52 M36 46 V54 M44 46 V52 M52 46 V54" /></>],
  // Virus
  G38: ["#dbeeb0", <><path d="M32 4 V14 M32 50 V60 M4 32 H14 M50 32 H60 M12 12 L20 20 M44 44 L52 52 M52 12 L44 20 M20 44 L12 52" strokeWidth="4" /><circle cx="32" cy="32" r="18" fill={V} /><circle cx="25" cy="28" r="3" fill={K} /><circle cx="39" cy="28" r="3" fill={K} /><path d="M24 40 C28 35 36 35 40 40" strokeWidth="3" /></>],
  // Talpa che spunta dal buco
  G40: ["#e8cfae", <><path d="M14 50 V30 C14 12 50 12 50 30 V50 Z" fill="#6b4a3a" /><circle cx="24" cy="30" r="2.500" fill={K} /><circle cx="40" cy="30" r="2.500" fill={K} /><ellipse cx="32" cy="37" rx="6" ry="4.500" fill={P} /><path d="M29 43 H35 V48 H29 Z" fill={W} /><path d="M4 50 C12 42 52 42 60 50 V60 H4 Z" fill="#a9754a" /><path d="M18 48 L16 54 M23 48 V54 M41 48 V54 M46 48 L48 54" stroke={P} strokeWidth="4" /></>],
  // Due facce e manette
  G53: ["#d2d0ee", <><circle cx="17" cy="18" r="12" fill={P} /><circle cx="47" cy="18" r="12" fill={P} /><path d="M12 17 H22 M42 17 H52" strokeWidth="5" /><path d="M14 25 H20 M44 25 L50 23" /><circle cx="18" cy="48" r="10" fill={A} /><circle cx="46" cy="48" r="10" fill={A} /><circle cx="18" cy="48" r="4.500" fill="#d2d0ee" /><circle cx="46" cy="48" r="4.500" fill="#d2d0ee" /><path d="M28 48 H36" strokeWidth="5" strokeDasharray="3 4" /></>],
};

/** Il riquadro illustrato di un gioco. Chi non ha ancora un disegno usa il seme della famiglia. */
export function GameArt({ id, family }: { id: string; family: string }) {
  const a = ART[id];
  if (!a) return <span className="art"><SuitArt suit={SUIT[family]} /></span>;
  return <span className="art" style={{ background: a[0] }}><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke={K} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">{a[1]}</svg></span>;
}
export const DRAWN = Object.keys(ART);

export function Icon({ name }: { name: "back" | "close" | "menu" | "check" | "eye" | "cover" | "minus" | "plus" | "off" | "people" | "clock" | "phone" | "warn" | "no" | "next" | "flag" }) {
  const p: Record<string, string> = {
    back: "M15 5 L8 12 L15 19", close: "M6 6 L18 18 M18 6 L6 18", menu: "M5 7 H19 M5 12 H19 M5 17 H19", check: "M5 12.5 L10 17.5 L19 7",
    eye: "M2.5 12 C6 6 18 6 21.5 12 C18 18 6 18 2.5 12 Z M12 9.2 A2.8 2.8 0 1 0 12 14.8 A2.8 2.8 0 1 0 12 9.2", cover: "M3 10 C7 16 17 16 21 10 M6 14 L4.5 16.5 M12 15 V18 M18 14 L19.5 16.5",
    people: "M8.5 11 A3.2 3.2 0 1 0 8.500 4.600 A3.2 3.2 0 1 0 8.500 11 M2.500 19.500 C2.500 12.500 14.500 12.500 14.500 19.500 M15.500 5 A3 3 0 0 1 15.500 10.800 M17.500 14 C20 14.800 21.500 16.500 21.500 19.500",
    clock: "M12 3.500 A8.500 8.500 0 1 0 12 20.500 A8.500 8.500 0 1 0 12 3.500 M12 7.500 V12.500 L15.500 14.500", phone: "M7.500 3 H16.500 V21 H7.500 Z M11 18 H13", flag: "M6 21 V4 H18 L15 8.500 L18 13 H6", next: "M9 5 L16 12 L9 19",
    warn: "M12 4 L21 19.500 H3 Z M12 10 V14 M12 16.800 V17", no: "M12 3.500 A8.500 8.500 0 1 0 12 20.500 A8.500 8.500 0 1 0 12 3.500 M6 6 L18 18",
    minus: "M6 12 H18", plus: "M6 12 H18 M12 6 V18", off: "M4 4 L20 20 M8.5 15.5 A5 5 0 0 1 15.5 15.5 M5.5 12 A9 9 0 0 1 10 9.4 M14.5 9.6 A9 9 0 0 1 18.5 12",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="icon" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={p[name]} /></svg>;
}
