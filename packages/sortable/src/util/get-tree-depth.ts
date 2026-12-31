/**
 * The closest depth that is possible for an item in a flat list of tree items.
 *
 * An item can be at most one level deeper than the item above it, and not less
 * deep than the item below it, which would otherwise lose its parent.
 */
export function getTreeDepth({
  depths,
  finishIndex,
  depth,
}: {
  /** Depths of the list, without the dragged items */
  depths: number[];
  finishIndex: number;
  /** The wanted depth */
  depth: number;
}): number {
  const min = depths[finishIndex] ?? 0;
  const max = finishIndex > 0 ? depths[finishIndex - 1] + 1 : 0;
  return Math.max(min, Math.min(max, depth));
}
