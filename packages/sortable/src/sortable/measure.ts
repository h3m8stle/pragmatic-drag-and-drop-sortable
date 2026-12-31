import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";
import type { Rect } from "../internal-types.ts";
import { getContentOrigin } from "../shared/get-content-origin.ts";

export function getChildren(element: HTMLElement) {
  return Array.from(element.children) as HTMLElement[];
}

/** Positions of the children, relative to the content of the container. */
export function measure(element: HTMLElement): Rect[] {
  const origin = getContentOrigin(element);
  return getChildren(element).map((child) => {
    const { left, top, width, height } = child.getBoundingClientRect();
    return { x: left - origin.x, y: top - origin.y, width, height };
  });
}

/**
 * Positions of the children if they had another order. The DOM is not changed,
 * and this is never painted.
 */
export function measureOrder(element: HTMLElement, order: number[]): Position[] {
  const children = getChildren(element);
  const { scrollTop, scrollLeft } = element;
  const saved = children.map(({ style }) => [style.order, style.transition]);

  // `transition: all` also applies to `order`
  children.forEach(({ style }) => {
    style.transition = "none";
  });
  order.forEach((index, place) => {
    children[index].style.order = String(place);
  });
  const positions = measure(element);

  children.forEach(({ style }, index) => {
    style.order = saved[index][0];
  });
  void element.offsetHeight;
  children.forEach(({ style }, index) => {
    style.transition = saved[index][1];
  });
  element.scrollTo({ top: scrollTop, left: scrollLeft, behavior: "instant" });
  return positions;
}
