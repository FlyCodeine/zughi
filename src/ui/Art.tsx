/** I quattro semi delle carte italiane, uno per famiglia di giochi. */
export type Suit = "spade" | "bastoni" | "coppe" | "denari";
export const SUIT: Record<string, Suit> = { ruoli: "spade", parole: "bastoni", compagnia: "coppe", bluff: "denari", gruppi: "denari", nuovi: "denari" };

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

export function Icon({ name }: { name: "back" | "close" | "menu" | "check" | "eye" | "cover" | "minus" | "plus" | "off" }) {
  const p: Record<string, string> = {
    back: "M15 5 L8 12 L15 19", close: "M6 6 L18 18 M18 6 L6 18", menu: "M5 7 H19 M5 12 H19 M5 17 H19", check: "M5 12.5 L10 17.5 L19 7",
    eye: "M2.5 12 C6 6 18 6 21.5 12 C18 18 6 18 2.5 12 Z M12 9.2 A2.8 2.8 0 1 0 12 14.8 A2.8 2.8 0 1 0 12 9.2", cover: "M3 10 C7 16 17 16 21 10 M6 14 L4.5 16.5 M12 15 V18 M18 14 L19.5 16.5",
    minus: "M6 12 H18", plus: "M6 12 H18 M12 6 V18", off: "M4 4 L20 20 M8.5 15.5 A5 5 0 0 1 15.5 15.5 M5.5 12 A9 9 0 0 1 10 9.4 M14.5 9.6 A9 9 0 0 1 18.5 12",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="icon" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={p[name]} /></svg>;
}
