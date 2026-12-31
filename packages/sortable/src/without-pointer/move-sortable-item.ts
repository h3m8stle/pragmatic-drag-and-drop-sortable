import type { ElementDragPayload } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { GetAnnouncement } from "../internal-types.ts";
import { warn } from "../shared/warn.ts";
import { keyboardRegistry, registry } from "../sortable/registry.ts";
import { getArea, getSession, start } from "../sortable/session.ts";
import { getCenter, getLocation } from "./get-location.ts";
import { drop, getFocusPath, move } from "./move.ts";

export type MoveSortableItemArgs = {
  /** A child of a `sortableForElements()` */
  item: HTMLElement;
  /** The new position, in the list without the item */
  finishIndex: number;
  /** Another sortable to move the item to. It has to accept the item in `canDrop()` */
  destination?: HTMLElement;
  /**
   * Data of the item. Defaults to `getInitialData()` of the
   * `sortableKeyboardForElements()` on the same list.
   */
  data?: Record<string, unknown>;
  /** Text for screen readers, in English by default */
  getAnnouncement?: GetAnnouncement;
};

/**
 * Moves an item without dragging it, for actions such as "Move to top". The same
 * callbacks are called as for a drag, the change is announced to screen readers, and
 * the focus stays on the same element of the item.
 *
 * Returns `false` when the item can't be moved there.
 */
export function moveSortableItem({
  item,
  finishIndex,
  destination,
  data,
  getAnnouncement,
}: MoveSortableItemArgs): boolean {
  const element = item.parentElement;
  const sortable = element && registry.get(element);
  const target = destination ? registry.get(destination) : sortable;
  if (!sortable || !target) {
    warn("`moveSortableItem()` needs an item and a destination that are sortable", {
      item,
      destination,
    });
    return false;
  }

  // Something else is being dragged
  const active = getSession();
  if (active && !active.finish) return false;
  active?.finish?.();

  const keyboardArgs = keyboardRegistry.get(element);
  const source: ElementDragPayload = {
    element: item,
    dragHandle: null,
    data: data ?? keyboardArgs?.getInitialData?.({ element: item }) ?? {},
  };
  const input = getCenter(item);
  if (!target.canDrop({ element: target.element, input, source })) return false;

  const session = start({
    sortable,
    source,
    input,
    withoutPointer: {
      initial: getLocation(sortable, source),
      focusPath: getFocusPath(item, document.activeElement),
      getAnnouncement: () => getAnnouncement ?? keyboardArgs?.getAnnouncement,
    },
  });
  const area = getArea(session, target);
  const { min, max } = area.range;
  move(session, area, Math.max(min, Math.min(max, finishIndex)));
  drop(session, "drop");
  return true;
}
