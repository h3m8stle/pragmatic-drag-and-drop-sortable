import type { ElementDragPayload } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { CleanupFn } from "@atlaskit/pragmatic-drag-and-drop/types";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { once } from "@atlaskit/pragmatic-drag-and-drop/utils/once";
import type { SortableKeyboardArgs } from "../internal-types.ts";
import { warn } from "../shared/warn.ts";
import { getChildren } from "../sortable/measure.ts";
import { keyboardRegistry, registry } from "../sortable/registry.ts";
import { end, getSession, moveHome, start } from "../sortable/session.ts";
import { getCenter, getLocation } from "../without-pointer/get-location.ts";
import { accepts, drop, getFocusPath, move, placePreviews } from "../without-pointer/move.ts";
import { report } from "../without-pointer/report.ts";
import { getMove } from "./get-move.ts";

function getActiveSession(element: HTMLElement) {
  const session = getSession();
  const isActive =
    session?.withoutPointer && !session.finish && session.home.sortable.element === element;
  return isActive ? session : null;
}

function lift(
  { element, getInitialData }: SortableKeyboardArgs,
  item: HTMLElement,
  target: HTMLElement,
) {
  const sortable = registry.get(element);
  if (!sortable) {
    warn("`sortableKeyboardForElements()` needs a `sortableForElements()` on the same element", {
      element,
    });
    return;
  }
  getSession()?.finish?.();

  const source: ElementDragPayload = {
    element: item,
    dragHandle: null,
    data: getInitialData?.({ element: item }) ?? {},
  };
  const session = start({
    sortable,
    source,
    input: getCenter(item),
    withoutPointer: {
      initial: getLocation(sortable, source),
      focusPath: getFocusPath(item, target),
      getAnnouncement: () => keyboardRegistry.get(element)?.getAnnouncement,
    },
  });

  const onScroll = () => placePreviews(session, false);
  const onFocusOut = () => {
    if (getActiveSession(element) !== session) return;
    moveHome(session);
    report(session, "cancel");
    end();
  };
  window.addEventListener("scroll", onScroll, true);
  item.addEventListener("focusout", onFocusOut);
  session.cleanup = () => {
    window.removeEventListener("scroll", onScroll, true);
    item.removeEventListener("focusout", onFocusOut);
  };
  report(session, "lift");
}

/**
 * Sorts the children of a `sortableForElements()` with the keyboard: Space or Enter
 * to pick up an item, the arrow keys to move it, Space or Enter to drop it, and
 * Escape to cancel. The same callbacks are called as when dragging.
 *
 * Items, or their handles, need to be focusable.
 */
export function sortableKeyboardForElements(args: SortableKeyboardArgs): CleanupFn {
  const { element, canLift = ({ target, element: item }) => target === item } = args;

  function onKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    const isDrop = key === " " || key === "Enter";
    const session = getActiveSession(element);

    if (!session) {
      const target = event.target as HTMLElement;
      const item = getChildren(element).find((child) => child.contains(target));
      if (!isDrop || event.repeat || !item || !canLift({ element: item, target })) return;
      event.preventDefault();
      lift(args, item, target);
      return;
    }

    if (key.startsWith("Arrow")) {
      const next = getMove(session, key, accepts);
      if (next) {
        move(session, next.area, next.finishIndex);
        report(session, "move");
      }
    } else if (isDrop) drop(session, "drop");
    else if (key === "Escape") drop(session, "cancel");
    else if (key !== "Tab") return;
    event.preventDefault();
  }

  keyboardRegistry.set(element, args);
  element.addEventListener("keydown", onKeyDown);

  return once(
    combine(
      () => element.removeEventListener("keydown", onKeyDown),
      () => {
        if (keyboardRegistry.get(element) === args) keyboardRegistry.delete(element);
        // Frameworks clean up and register again in one go
        queueMicrotask(() => {
          if (!keyboardRegistry.has(element) && getActiveSession(element)) end();
        });
      },
    ),
  );
}
