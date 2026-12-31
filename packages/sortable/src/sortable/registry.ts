import type { DragLocation } from "@atlaskit/pragmatic-drag-and-drop/types";
import type { Sortable, SortableKeyboardArgs } from "../internal-types.ts";

export const registry = new Map<Element, Sortable>();

// By element, it can be registered again while an item is moved
export const keyboardRegistry = new Map<HTMLElement, SortableKeyboardArgs>();

export function getSortable({ dropTargets }: DragLocation) {
  // Another drop target can be nested in a sortable, the innermost one wins
  return dropTargets[0] && registry.get(dropTargets[0].element);
}
