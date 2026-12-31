import type { CreateArrangement, Layout } from "../internal-types.ts";
import { flow } from "./flow.ts";
import { grid } from "./grid.ts";
import { horizontal, vertical } from "./list.ts";

export const layouts: Record<Layout, CreateArrangement> = {
  vertical,
  horizontal,
  grid,
  flow,
};
