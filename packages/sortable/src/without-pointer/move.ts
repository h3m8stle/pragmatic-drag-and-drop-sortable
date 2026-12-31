import type { Area, Session, Sortable } from "../internal-types.ts";
import { easing } from "../shared/motion.ts";
import { scrollIntoView } from "../shared/scroll-into-view.ts";
import { toTranslate } from "../shared/to-translate.ts";
import { getSourceTarget } from "../sortable/area.ts";
import { getChildren } from "../sortable/measure.ts";
import { getSession, moveHome, moveTo, reportSort } from "../sortable/session.ts";
import { settle } from "../sortable/settle.ts";
import { getLocation, getPayload } from "./get-location.ts";
import { report } from "./report.ts";

/** Position of the focused element in an item, to find it again after a drop */
export function getFocusPath(item: HTMLElement, focused: Element | null) {
  if (!focused || !item.contains(focused)) return null;
  return Array.from(item.querySelectorAll("*")).indexOf(focused);
}

/** Whether the item of the current drag can be moved to a sortable */
export function accepts(sortable: Sortable) {
  const session = getSession();
  if (!session) return false;
  const { source, input } = session;
  return sortable.canDrop({ source, input, element: sortable.element });
}

/** Puts the previews where the item is. */
export function placePreviews({ layer, over, duration }: Session, isAnimated: boolean) {
  layer.style.transition = isAnimated ? `translate ${duration}ms ${easing}` : "none";
  layer.style.translate = toTranslate(getSourceTarget(over));
}

function restoreFocus({ over, home, withoutPointer }: Session) {
  const { sortable, state } = over;
  const place = home.dragged.indexOf(home.sourceIndex);
  const index = typeof state === "number" ? state + place : home.sourceIndex;
  const focusPath = withoutPointer?.focusPath ?? null;
  if (focusPath === null) return;
  // Frameworks have updated the DOM by then
  requestAnimationFrame(() => {
    const children = getChildren(sortable.element);
    const item = sortable.virtual
      ? children.find((child) => sortable.virtual?.getIndex(child) === index)
      : children[index];
    const target = focusPath === -1 ? item : item?.querySelectorAll<HTMLElement>("*")[focusPath];
    target?.focus({ preventScroll: true });
  });
}

/** Moves the item, and scrolls to where it is now. */
export function move(session: Session, area: Area, finishIndex: number) {
  const { dropTargets } = getLocation(area.sortable, session.source);
  moveTo(session, area, finishIndex, dropTargets[0].dropEffect === "copy");
  reportSort(session, getPayload(session));

  placePreviews(session, true);
  scrollIntoView(area.sortable.element, () => getSourceTarget(area));
}

export function drop(session: Session, type: "drop" | "cancel") {
  if (type === "cancel") moveHome(session);
  placePreviews(session, true);
  report(session, type);
  settle(session, getPayload(session), () => restoreFocus(session));
}
