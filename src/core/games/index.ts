import type { Game } from "../types";
import { g01 } from "./g01";
import { g02 } from "./g02";
import { g03 } from "./g03";
import { g04 } from "./g04";
import { g05 } from "./g05";
import { g06 } from "./g06";
import { g07 } from "./g07";
import { g08 } from "./g08";
import { g13 } from "./g13";
import { g15 } from "./g15";
import { g22 } from "./g22";
import { g23 } from "./g23";
import { g24 } from "./g24";
import { g28 } from "./g28";
import { g33 } from "./g33";
import { g36 } from "./g36";

export const GAMES: Record<string, Game> = Object.fromEntries([g01, g02, g03, g04, g05, g06, g07, g08, g13, g15, g22, g23, g24, g28, g33, g36].map((g) => [g.id, g]));
