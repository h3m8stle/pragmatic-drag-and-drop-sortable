/**
 * Moves several items at once, and keeps their order.
 *
 * Accepts the `startIndexes` and `finishIndex` of `onReorder()`. The original
 * array is not modified.
 */
export function reorderMany<Value>({
  list,
  startIndexes,
  finishIndex,
}: {
  list: Value[];
  startIndexes: number[];
  finishIndex: number;
}): Value[] {
  const moving = new Set(startIndexes);
  const result = list.filter((_, index) => !moving.has(index));
  result.splice(finishIndex, 0, ...list.filter((_, index) => moving.has(index)));
  return result;
}
