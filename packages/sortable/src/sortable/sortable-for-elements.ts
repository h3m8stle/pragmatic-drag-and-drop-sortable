import {
  dropTargetForElements,
  monitorForElements,
  type ElementDragPayload,
} from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { CleanupFn } from "@atlaskit/pragmatic-drag-and-drop/types";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { disableNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/utils/disable-native-drag-preview";
import { preventUnhandled } from "@atlaskit/pragmatic-drag-and-drop/utils/prevent-unhandled";
import { once } from "@atlaskit/pragmatic-drag-and-drop/utils/once";
import type { Sortable, SortableArgs } from "../internal-types.ts";
import { warn } from "../shared/warn.ts";
import { getSortable, registry } from "./registry.ts";
import {
  end,
  getSession,
  handleChange,
  moveHome,
  restoreStyles,
  start,
  trackPointer,
} from "./session.ts";
import { settle } from "./settle.ts";

function checkStructure(element: HTMLElement, dragged: HTMLElement) {
  if (!element.contains(dragged)) return;
  let child = dragged;
  while (child.parentElement && child.parentElement !== element) {
    child = child.parentElement;
    // It belongs to another sortable, or is something else to drag inside of an item
    if (registry.has(child) || child.draggable) return;
  }
  warn("A `draggable` can only be sorted when it is a direct child of the sortable element", {
    element,
    draggable: dragged,
  });
}

/**
 * Sorts the children of an element while they are being dragged. The other children
 * make room for the dragged one. The DOM order is left alone until the drop.
 *
 * @example
 *
 * ```ts
 * combine(
 *   ...items.map((item) => draggable({ element: item })),
 *   sortableForElements({
 *     element: list,
 *     layout: "vertical",
 *     onReorder: ({ startIndex, finishIndex }) => {
 *       setList(reorder({ list, startIndex, finishIndex }));
 *     },
 *   }),
 *   autoScrollForElements({ element: list }),
 * );
 * ```
 */
export function sortableForElements(args: SortableArgs): CleanupFn {
  const { element } = args;

  function isOwnChild({ source }: { source: ElementDragPayload }) {
    if (source.element.parentElement === element) return true;
    // Virtual lists remove the dragged child when it scrolls out of view
    const session = getSession();
    return session?.source.element === source.element && session.home.sortable.element === element;
  }

  const sortable: Sortable = {
    ...args,
    // Not spread before `args`, wrappers can pass `undefined`
    canDrop: args.canDrop ?? isOwnChild,
    // Allows an item to be dropped anywhere in the window
    getIsSticky: args.getIsSticky ?? (() => true),
    getDropEffect: args.getDropEffect ?? (() => "move"),
    observer: new MutationObserver(() => handleChange(sortable)),
  };
  registry.set(element, sortable);
  sortable.observer.observe(element, { childList: true });

  // The element is the key, just like for draggables and drop targets. Registering
  // it again during a drag replaces the arguments, and doesn't end the drag.
  const area = getSession()?.areas.get(element);
  if (area) area.sortable = sortable;

  return once(
    combine(
      // Only the container is a drop target. Children that move under the pointer
      // can't trigger `onDropTargetChange` that way.
      dropTargetForElements(sortable),
      monitorForElements({
        canMonitor: ({ source }) => {
          if (isOwnChild({ source })) return true;
          checkStructure(element, source.element);
          return false;
        },
        onGenerateDragPreview: ({ nativeSetDragImage }) => {
          // Don't make the user wait for the previous drop to settle
          getSession()?.finish?.();
          disableNativeDragPreview({ nativeSetDragImage });
          // Without a native preview there is nothing to animate back when the item is
          // not dropped on a drop target. Browsers would wait for that animation.
          preventUnhandled.start();
        },
        onDragStart: (payload) => {
          const { source, location } = payload;
          // Finishing the previous drop can have moved or removed the item
          if (!isOwnChild({ source })) return;
          const session = start({
            sortable,
            source,
            input: location.initial.input,
          });
          trackPointer(session, payload);
        },
        onDrag: (payload) => {
          const session = getSession();
          if (session) trackPointer(session, payload);
        },
        onDropTargetChange: ({ location }) => {
          const session = getSession();
          // Pressing Escape or leaving the window clears the drop targets
          if (session && !getSortable(location.current)) moveHome(session);
        },
        onDrop: (payload) => {
          const session = getSession();
          if (!session) return;
          // The input is not reliable when a drag is cancelled
          if (payload.location.current.dropTargets.length) {
            trackPointer(session, payload);
          }
          settle(session, payload);
        },
      }),
      () => {
        if (sortable.observer.takeRecords().length) handleChange(sortable);
        sortable.observer.disconnect();
        if (registry.get(element) === sortable) registry.delete(element);
        // Frameworks clean up and register again in one go
        queueMicrotask(() => {
          if (registry.has(element)) return;
          if (getSession()?.areas.has(element)) end();
          restoreStyles();
        });
      },
    ),
  );
}
