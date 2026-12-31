import type { Layout, Rect } from "../internal-types.ts";

/**
 * Adds items to the end of a virtual list, which can't be measured because they are not
 * part of it yet. They continue in the direction of the layout, with the same gaps.
 */
export function appendRects(rects: Rect[], sizes: Rect[], layout: Layout): Rect[] {
  const result = [...rects];
  const [first, second] = rects;

  if (layout === "grid" && first) {
    const columns = rects.filter(({ y }) => Math.abs(y - first.y) < 1).length;
    const nextRow = rects[columns];
    const rowHeight = nextRow ? nextRow.y - first.y : first.height;
    sizes.forEach(() => {
      const place = result.length;
      const y = first.y + Math.floor(place / columns) * rowHeight;
      result.push({ ...first, x: rects[place % columns].x, y });
    });
    return result;
  }

  const isRow = layout === "horizontal";
  const [point, size] = isRow ? (["x", "width"] as const) : (["y", "height"] as const);
  const gap = second ? second[point] - first[point] - first[size] : 0;
  sizes.forEach(({ width, height }) => {
    const last = result.at(-1);
    result.push(
      last
        ? { ...last, [point]: last[point] + last[size] + gap, [size]: isRow ? width : height }
        : { x: 0, y: 0, width, height },
    );
  });
  return result;
}
