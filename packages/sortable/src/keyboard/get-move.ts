import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";
import type { Area, Session, Sortable } from "../internal-types.ts";
import { getContentOrigin } from "../shared/get-content-origin.ts";
import { getDistance } from "../shared/get-distance.ts";
import { findFinishIndex, getSourceTarget, getStartPlace, getTarget } from "../sortable/area.ts";
import { registry } from "../sortable/registry.ts";
import { getArea } from "../sortable/session.ts";

const directions: Record<string, Position> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

export type Move = { area: Area; finishIndex: number };

/** To the item above or below, for layouts with rows */
function getRowMove(area: Area, direction: Position, current: number) {
  const from = getTarget(area, area.sourceIndex, current);
  let closest: number | null = null;
  let shortest = Infinity;
  for (let index = area.range.min; index <= area.range.max; index++) {
    const to = getTarget(area, area.sourceIndex, index);
    if ((to.y - from.y) * direction.y < 1) continue;
    // The next row comes first, and then the closest column
    const distance = Math.abs(to.y - from.y) * 1000 + Math.abs(to.x - from.x);
    if (distance < shortest) {
      shortest = distance;
      closest = index;
    }
  }
  return closest;
}

function getCenter(element: Element): Position {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** To the closest sortable in a direction that accepts the item */
function getSortableMove(
  session: Session,
  direction: Position,
  accepts: (sortable: Sortable) => boolean,
): Move | null {
  const { over } = session;
  const from = getCenter(over.sortable.element);

  const [closest] = Array.from(registry.values())
    .filter((sortable) => {
      if (sortable === over.sortable || !accepts(sortable)) return false;
      const to = getCenter(sortable.element);
      return (to.x - from.x) * direction.x + (to.y - from.y) * direction.y > 1;
    })
    .sort(
      (a, b) => getDistance(getCenter(a.element), from) - getDistance(getCenter(b.element), from),
    );
  if (!closest) return null;

  // Stay as close as possible to where the item is now
  const target = getSourceTarget(over);
  const area = getArea(session, closest);
  const origin = getContentOrigin(closest.element);
  return {
    area,
    finishIndex: findFinishIndex(area, {
      x: target.x - origin.x,
      y: target.y - origin.y,
    }),
  };
}

/** Where an arrow key moves the item to, or `null` when it can't go there. */
export function getMove(
  session: Session,
  key: string,
  accepts: (sortable: Sortable) => boolean,
): Move | null {
  const direction = directions[key];
  const { over: area } = session;
  const { layout } = area;
  const current = typeof area.state === "number" ? area.state : getStartPlace(area);

  const isAlongList = layout === "vertical" ? direction.y !== 0 : direction.x !== 0;
  let finishIndex: number | null = null;
  if (accepts(area.sortable)) {
    if (isAlongList) finishIndex = current + direction.x + direction.y;
    else if (layout === "grid" || layout === "flow") {
      finishIndex = getRowMove(area, direction, current);
    }
  }

  const { min, max } = area.range;
  if (finishIndex !== null && finishIndex >= min && finishIndex <= max) {
    return { area, finishIndex };
  }
  // The end of a list is not a reason to go to another one
  return isAlongList && accepts(area.sortable)
    ? null
    : getSortableMove(session, direction, accepts);
}
