import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";

export function toTranslate({ x, y }: Position) {
  return `${x}px ${y}px`;
}
