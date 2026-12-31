import type { Layout, Rect } from "../internal-types.ts";

/** Whether every item starts after the previous one. They can overlap a little. */
function isInLine(rects: Rect[], point: "x" | "y", size: "width" | "height") {
  return rects.every((rect, index) => {
    const previous = rects[index - 1];
    if (!previous) return true;
    const overlap = previous[point] + previous[size] - rect[point];
    return overlap <= Math.min(previous[size], rect[size]) / 4;
  });
}

function isSame(rects: Rect[], size: "width" | "height") {
  return rects.every((rect) => Math.abs(rect[size] - rects[0][size]) < 1);
}

type Container = {
  /** Whether items are next to each other, as long as there is space */
  isRow: boolean;
  /** Whether it can have several rows and columns */
  canWrap: boolean;
};

export function getContainer(element: HTMLElement): Container {
  const { display, flexDirection, flexWrap, gridTemplateColumns } = getComputedStyle(element);
  if (display.includes("flex")) {
    return { isRow: flexDirection.startsWith("row"), canWrap: flexWrap !== "nowrap" };
  }
  // The computed value has the size of every column
  const columns = display.includes("grid") ? gridTemplateColumns.match(/[\d.]+px/g) : null;
  const hasColumns = columns !== null && columns.length > 1;
  return { isRow: hasColumns, canWrap: hasColumns };
}

/**
 * Finds out how items are laid out, from where they are.
 *
 * When the container can wrap, items of different sizes can be below each other now, and
 * next to each other in another order. Only the browser knows where those would go.
 */
export function getLayout(rects: Rect[], { isRow, canWrap }: Container): Layout {
  if (rects.length <= 1) return isRow ? "horizontal" : "vertical";
  if (isInLine(rects, "y", "height") && (!canWrap || isSame(rects, "width"))) return "vertical";
  if (isInLine(rects, "x", "width") && (!canWrap || isSame(rects, "height"))) return "horizontal";
  return isSame(rects, "width") && isSame(rects, "height") ? "grid" : "flow";
}
