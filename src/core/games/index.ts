import type { Game } from "../types";
import { g01 } from "./g01";
import { g02 } from "./g02";
import { g03 } from "./g03";
import { g06 } from "./g06";
import { g22 } from "./g22";
import { g23 } from "./g23";
import { g24 } from "./g24";
import { g33 } from "./g33";

export const GAMES: Record<string, Game> = Object.fromEntries([g01, g02, g03, g06, g22, g23, g24, g33].map((g) => [g.id, g]));
