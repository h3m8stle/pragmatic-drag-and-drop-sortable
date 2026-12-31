import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";
import type {
  Area,
  AreaState,
  Layout,
  Rect,
  Session,
  Sortable,
  VirtualArgs,
} from "../internal-types.ts";
import { getContainer, getLayout } from "../layouts/get-layout.ts";
import { layouts } from "../layouts/layouts.ts";
import { getContentOrigin } from "../shared/get-content-origin.ts";
import { easing } from "../shared/motion.ts";
import { warn } from "../shared/warn.ts";
import { toTranslate } from "../shared/to-translate.ts";
import { appendRects } from "./append-rects.ts";
import { getChildren, measure, measureOrder } from "./measure.ts";

type CreateAreaArgs = Pick<Session, "source" | "input" | "templates" | "duration"> & {
  sortable: Sortable;
  /** The dragged items. Only needed for the sortable they come from. */
  items?: HTMLElement[];
  /** Sizes of the dragged items. Only needed for other sortables. */
  sizes?: Rect[];
  /** Position of the item under the pointer in the dragged items */
  sourcePlace: number;
};

function getIndex({ virtual }: Sortable, child: HTMLElement, index: number) {
  return virtual ? virtual.getIndex(child) : index;
}

function getBottom(rects: Rect[]) {
  return Math.max(...rects.map(({ y, height }) => y + height));
}

function resolveLayout({ element, layout, virtual }: Sortable, rects: Rect[]): Layout {
  const resolved = layout ?? getLayout(rects, getContainer(element));
  if (resolved !== "flow") return resolved;
  if (virtual) {
    warn("Virtual lists with several columns need items of the same size", { element });
    return "grid";
  }
  if (!/flex|grid/.test(getComputedStyle(element).display)) {
    warn("Items of different sizes can only wrap in flex and grid containers", { element });
  }
  return resolved;
}

/** Adds copies of the dragged items, to let the browser tell where they would go. */
function measureWithCopies<Result>(
  { element, observer }: Sortable,
  templates: HTMLElement[],
  run: () => Result,
): Result {
  const copies = templates.map((item) => item.cloneNode(true) as HTMLElement);
  element.append(...copies);
  const result = run();
  copies.forEach((copy) => copy.remove());
  observer.takeRecords();
  return result;
}

/** Items can't be moved past a pinned one. */
function getRange(
  { sortable, isHome, others, sourceIndex, elements }: Area,
  args: Pick<Session, "source" | "input">,
) {
  const range = { min: 0, max: others.length };
  if (!sortable.getIsPinned) return range;

  const pinned = new Set<number>();
  elements.forEach(({ index }, element) => {
    if (sortable.getIsPinned?.({ ...args, element })) pinned.add(index);
  });

  if (isHome) {
    others.forEach((index, place) => {
      if (!pinned.has(index)) return;
      if (index < sourceIndex) range.min = place + 1;
      else range.max = Math.min(range.max, place);
    });
    return range;
  }

  // Everything moves when an item is added, except for what is pinned to an edge
  while (range.min < others.length && pinned.has(others[range.min])) range.min++;
  while (range.max > range.min && pinned.has(others[range.max - 1])) range.max--;
  return range;
}

type Indexes = Pick<Area, "others" | "dragged">;

type Measurements = Pick<Area, "rects" | "layout" | "arrangement" | "heights">;

function arrange(
  sortable: Sortable,
  rects: Rect[],
  { others, dragged }: Indexes,
  layout = resolveLayout(sortable, rects),
) {
  const arrangement = layouts[layout]({
    rects,
    others,
    dragged,
    measureOrder: (order) => measureOrder(sortable.element, order),
  });
  return { rects, layout, arrangement };
}

function getVirtualRects({ getCount, getRect }: VirtualArgs) {
  return Array.from({ length: getCount() }, (_, index) => getRect(index));
}

/** Height of the container once the items have closed the gap. */
function getHeightWithout(
  element: HTMLElement,
  { rects, others, arrangement }: Pick<Area, "rects" | "others" | "arrangement">,
) {
  const { height } = element.getBoundingClientRect();
  const nextBottom = others.length
    ? getBottom(
        others.map((index) => ({
          ...rects[index],
          y: rects[index].y + getOffset({ arrangement, others }, index, "away").y,
        })),
      )
    : rects[0].y;
  // The content can be higher than the container, when the container scrolls
  const contentHeight = element.scrollHeight + height - element.clientHeight;
  return Math.min(height, contentHeight - (getBottom(rects) - nextBottom));
}

/** For the sortable that the dragged items come from. */
function measureHome(sortable: Sortable, indexes: Indexes): Measurements {
  const { element, virtual } = sortable;
  const { height } = element.getBoundingClientRect();
  const arranged = arrange(
    sortable,
    virtual ? getVirtualRects(virtual) : measure(element),
    indexes,
  );
  const without = getHeightWithout(element, { ...arranged, others: indexes.others });
  return { ...arranged, heights: { with: height, without } };
}

/** For other sortables, with the dragged items at the end. */
function measureOther(
  sortable: Sortable,
  indexes: Indexes,
  { templates, sizes }: { templates: HTMLElement[]; sizes: Rect[] },
): Measurements {
  const { element, virtual } = sortable;
  const { height } = element.getBoundingClientRect();
  if (!virtual) {
    return measureWithCopies(sortable, templates, () => {
      const rects = measure(element);
      const heights = { with: element.getBoundingClientRect().height, without: height };
      return { ...arrange(sortable, rects, indexes), heights };
    });
  }

  const current = getVirtualRects(virtual);
  const layout = resolveLayout(sortable, current);
  const rects = appendRects(current, sizes, layout);
  const added = getBottom(rects) - (current.length ? getBottom(current) : 0);
  return {
    ...arrange(sortable, rects, indexes, layout),
    heights: { with: height + added, without: height },
  };
}

export function createArea({
  sortable,
  items,
  sizes = [],
  sourcePlace,
  templates,
  source,
  input,
  duration,
}: CreateAreaArgs): Area {
  const { element, virtual } = sortable;
  const isHome = Boolean(items);
  const children = getChildren(element);
  const count = virtual ? virtual.getCount() : children.length;

  const dragged = items
    ? items.map((item) => getIndex(sortable, item, children.indexOf(item)))
    : templates.map((_, place) => count + place);
  const others = Array.from({ length: count }, (_, index) => index).filter(
    (index) => !dragged.includes(index),
  );
  const indexes = { others, dragged };

  const area: Area = {
    ...(isHome
      ? measureHome(sortable, indexes)
      : measureOther(sortable, indexes, { templates, sizes })),
    sortable,
    isHome,
    others,
    dragged,
    sourceIndex: dragged[sourcePlace],
    range: { min: 0, max: others.length },
    state: "rest",
    elements: new Map(),
    isTall: isHome,
    inlineHeight: element.style.height,
    inlineTransition: element.style.transition,
  };

  syncElements(area, duration);
  // Needs to know the index of every element
  area.range = getRange(area, { source, input });
  return area;
}

/** How far an item is moved away from its resting position. */
export function getOffset(
  { arrangement, others }: Pick<Area, "arrangement" | "others">,
  index: number,
  state: AreaState,
): Position {
  if (state === "rest") return { x: 0, y: 0 };
  const from = arrangement.getRestPosition(index);
  const to = arrangement.getPosition(
    index,
    // The gap is closed by moving the dragged items to the end
    state === "away" ? others.length : state,
  );
  return { x: to.x - from.x, y: to.y - from.y };
}

/** Where an item goes, relative to the content of the container. */
export function getTarget(area: Area, index: number, state = area.state): Rect {
  const rect = area.rects[index];
  const offset = getOffset(area, index, state);
  return { ...rect, x: rect.x + offset.x, y: rect.y + offset.y };
}

/** Where the item under the pointer goes, relative to the viewport. */
export function getSourceTarget(area: Area): Rect {
  const origin = getContentOrigin(area.sortable.element);
  const target = getTarget(area, area.sourceIndex);
  return { ...target, x: origin.x + target.x, y: origin.y + target.y };
}

/** The position that brings the item closest to `position`. */
export function findFinishIndex(area: Area, position: Position) {
  const { range, sourceIndex, arrangement } = area;
  let closest = range.min;
  let shortest = Infinity;
  for (let index = range.min; index <= range.max; index++) {
    const target = getTarget(area, sourceIndex, index);
    const distance = arrangement.getDistance(target, position);
    if (distance < shortest) {
      shortest = distance;
      closest = index;
    }
  }
  return closest;
}

/** The position that is the same as not moving at all. */
export function getStartPlace({ others, sourceIndex }: Area) {
  return others.filter((index) => index < sourceIndex).length;
}

function applyState(area: Area) {
  const { isHome, state, dragged, elements } = area;
  elements.forEach(({ index }, element) => {
    element.style.translate = toTranslate(getOffset(area, index, state));

    const isDragged = isHome && dragged.includes(index);
    element.toggleAttribute("data-sortable-placeholder", isDragged);
    // Not `visibility`, the item has to keep focus when it is moved with the keyboard
    if (isDragged) element.style.opacity = state === "away" ? "0" : "";
  });
}

/** Virtual lists add and remove children while they scroll. */
export function syncElements(area: Area, duration: number) {
  const { sortable, elements } = area;
  const children = getChildren(sortable.element);
  const rendered = new Set(children);
  elements.forEach((_, child) => {
    if (!rendered.has(child)) elements.delete(child);
  });

  children.forEach((child, place) => {
    const index = getIndex(sortable, child, place);
    const known = elements.get(child);
    if (known) {
      known.index = index;
      return;
    }
    const { translate, transition, opacity } = child.style;
    elements.set(child, {
      index,
      restoreStyles: () => Object.assign(child.style, { translate, transition, opacity }),
    });
    child.style.transition = `translate ${duration}ms ${easing}`;
  });
  applyState(area);
}

function setHeight(area: Area, isTall: boolean, duration: number) {
  if (area.isTall === isTall) return;
  area.isTall = isTall;

  const { element } = area.sortable;
  const computed = getComputedStyle(element);
  const spacing =
    computed.boxSizing === "border-box"
      ? 0
      : parseFloat(computed.paddingTop) +
        parseFloat(computed.paddingBottom) +
        parseFloat(computed.borderTopWidth) +
        parseFloat(computed.borderBottomWidth);

  // `auto` can't be animated, so the current height has to be applied first
  element.style.height = `${element.getBoundingClientRect().height - spacing}px`;
  void element.offsetHeight;
  element.style.transition = `height ${duration}ms ${easing}`;
  const height = isTall ? area.heights.with : area.heights.without;
  element.style.height = `${height - spacing}px`;
}

export function setState(area: Area, state: AreaState, duration: number) {
  if (state === area.state) return;
  area.state = state;
  const hasDragged = area.isHome ? state !== "away" : typeof state === "number";
  setHeight(area, hasDragged, duration);
  applyState(area);
}

/** Puts everything back without animating. Returns a function for the last step. */
export function resetArea(area: Area) {
  const { sortable, elements, inlineHeight, inlineTransition } = area;
  const { style } = sortable.element;
  style.transition = "none";
  style.height = inlineHeight;
  elements.forEach((_, element) => {
    element.removeAttribute("data-sortable-placeholder");
    element.style.transition = "none";
    element.style.translate = "none";
    element.style.opacity = "";
  });

  return () => {
    style.transition = inlineTransition;
    elements.forEach(({ restoreStyles }) => restoreStyles());
  };
}
