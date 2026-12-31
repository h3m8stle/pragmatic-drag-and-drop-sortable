import type {
  ElementDragPayload,
  ElementEventBasePayload,
} from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { Input } from "@atlaskit/pragmatic-drag-and-drop/types";
import type { Area, AreaState, Session, Sortable, SortablePayload } from "../internal-types.ts";
import { getContentOrigin } from "../shared/get-content-origin.ts";
import { getDuration } from "../shared/motion.ts";
import { toTranslate } from "../shared/to-translate.ts";
import {
  createArea,
  findFinishIndex,
  getStartPlace,
  resetArea,
  setState,
  syncElements,
} from "./area.ts";
import { getChildren } from "./measure.ts";
import { arrangePreviews, createPreviews, expandPreviews } from "./preview.ts";
import { getSortable } from "./registry.ts";

// There can only be a single drag at a time
let session: Session | null = null;
let flushRestore: (() => void) | null = null;

export function getSession() {
  return session;
}

/** Gives the items of the previous drag their own inline styles back. */
export function restoreStyles() {
  flushRestore?.();
}

export function start({
  sortable,
  source,
  input,
  withoutPointer,
}: {
  sortable: Sortable;
  source: ElementDragPayload;
  input: Input;
  withoutPointer?: Session["withoutPointer"];
}) {
  end();
  restoreStyles();

  const { element } = source;
  const requested = sortable.getDraggedItems?.({ element, input, source });
  const items = getChildren(sortable.element).filter(
    (child) => child === element || requested?.includes(child),
  );
  const sourcePlace = items.indexOf(element);
  const duration = getDuration();
  const templates = items.map((item) => item.cloneNode(true) as HTMLElement);
  const { left, top } = element.getBoundingClientRect();
  const isStacked =
    items.length > 1 &&
    sortable.getPreviewLayout?.({ element, input, source, count: items.length }) === "stacked";
  const { layer, previews, count } = createPreviews({ items, templates, duration, isStacked });
  layer.style.translate = toTranslate({ x: left, y: top });

  const home = createArea({
    sortable,
    items,
    sourcePlace,
    templates,
    source,
    input,
    duration,
  });
  expandPreviews(previews, home);
  // The items of a selection start where they are, and then come together
  void layer.offsetHeight;

  session = {
    source,
    input,
    withoutPointer,
    templates,
    layer,
    previews,
    count,
    grab: { x: input.clientX - left, y: input.clientY - top },
    duration,
    home,
    over: home,
    areas: new Map([[sortable.element, home]]),
  };
  return session;
}

export function getArea(current: Session, sortable: Sortable) {
  const known = current.areas.get(sortable.element);
  if (known) return known;

  const { home, source, input, templates, duration } = current;
  const area = createArea({
    sortable,
    sizes: home.dragged.map((index) => home.rects[index]),
    sourcePlace: home.dragged.indexOf(home.sourceIndex),
    templates,
    source,
    input,
    duration,
  });
  current.areas.set(sortable.element, area);
  return area;
}

export function moveTo(current: Session, area: Area, state: AreaState, isCopy = false) {
  const { over, home, duration } = current;
  if (over !== area && over !== home) setState(over, "rest", duration);
  if (area !== home) setState(home, isCopy ? "rest" : "away", duration);
  current.over = area;
  setState(area, state, duration);
  arrangePreviews(current);
}

export function moveHome(current: Session) {
  moveTo(current, current.home, "rest");
}

export function getSortablePayload(
  { home, over }: Session,
  payload: ElementEventBasePayload,
): SortablePayload {
  return {
    ...payload,
    startIndex: home.sourceIndex,
    startIndexes: home.dragged,
    finishIndex: typeof over.state === "number" ? over.state : getStartPlace(home),
  };
}

export function reportSort(current: Session, payload: ElementEventBasePayload) {
  const { over, previews } = current;
  if (typeof over.state !== "number") return;
  over.sortable.onSort?.({ ...getSortablePayload(current, payload), previews });
}

export function trackPointer(current: Session, payload: ElementEventBasePayload) {
  const { layer, grab } = current;
  const { input, dropTargets } = payload.location.current;
  const position = { x: input.clientX - grab.x, y: input.clientY - grab.y };
  layer.style.translate = toTranslate(position);

  const sortable = getSortable(payload.location.current);
  if (!sortable) {
    moveHome(current);
    return;
  }

  const area = getArea(current, sortable);
  // Reading the origin every time keeps this correct while scrolling
  const origin = getContentOrigin(sortable.element);
  const finishIndex = findFinishIndex(area, {
    x: position.x - origin.x,
    y: position.y - origin.y,
  });
  moveTo(current, area, finishIndex, dropTargets[0].dropEffect === "copy");
  reportSort(current, payload);
}

/** The children of a sortable have changed. */
export function handleChange(sortable: Sortable) {
  const area = session?.areas.get(sortable.element);
  if (!session || !area) return;
  // The measurements are useless once children were added, removed or moved
  if (sortable.virtual) syncElements(area, session.duration);
  else end();
}

/** Removes everything that was added for the drag, without animating. */
export function end() {
  if (!session) return;
  const { layer, areas, cleanup } = session;
  session = null;
  cleanup?.();
  layer.remove();
  const restore = Array.from(areas.values(), resetArea);

  // An item can have its own transitions, such as `transition: all`. Those can
  // only come back after the new order has been painted.
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => flushRestore?.());
  });
  flushRestore = () => {
    cancelAnimationFrame(frame);
    flushRestore = null;
    restore.forEach((run) => run());
  };
}
