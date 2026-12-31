import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";

/** Top left corner of the content, relative to the viewport */
export function getContentOrigin(element: HTMLElement): Position {
  const { left, top } = element.getBoundingClientRect();
  return { x: left - element.scrollLeft, y: top - element.scrollTop };
}
