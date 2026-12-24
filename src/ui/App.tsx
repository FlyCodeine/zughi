import { useEffect, useState } from "react";
import { GAMES } from "../core/games";
import { GuidePage } from "./Guide";
import { Home } from "./Home";
import { LocalSetup } from "./Local";
import { Room } from "./Room";

export type Plan = { n: number; one: boolean; mins: number };
const load = (): Plan => { try { return { n: 6, one: false, mins: 30, ...JSON.parse(localStorage.getItem("piano") ?? "{}") }; } catch { return { n: 6, one: false, mins: 30 }; } };

export function App() {
  const [path, setPath] = useState(location.pathname), [plan, set] = useState(load), [first, setFirst] = useState<string>();
  useEffect(() => { const f = () => setPath(location.pathname); addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  const go = (p: string, gid?: string) => { history.pushState(null, "", p); setFirst(gid); setPath(p); scrollTo(0, 0); };
  const home = () => go("/");
  const setPlan = (p: Plan) => { set(p); localStorage.setItem("piano", JSON.stringify(p)); };
  const room = path.match(/^\/t\/([a-z]{4})\/?$/i), local = path.match(/^\/g\/(G\d\d)(\/gioca)?\/?$/);
  if (room) return <Room key={room[1]} code={room[1].toUpperCase()} first={first} home={home} />;
  if (local?.[2] && GAMES[local[1]]?.modes.one) return <LocalSetup key={local[1]} gid={local[1]} n={Math.max(3, plan.n)} home={home} back={() => go(`/g/${local[1]}`)} />;
  if (local && GAMES[local[1]]) return <GuidePage key={local[1]} gid={local[1]} n={plan.n} one={plan.one} home={home} go={go} />;
  return <Home plan={plan} setPlan={setPlan} go={go} />;
}
