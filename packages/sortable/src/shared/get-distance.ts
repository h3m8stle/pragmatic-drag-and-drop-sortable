import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";

export function getDistance(a: Position, b: Position) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
