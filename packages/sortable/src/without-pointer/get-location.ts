import type {
  ElementDragPayload,
  ElementEventBasePayload,
} from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { DragLocation, Input } from "@atlaskit/pragmatic-drag-and-drop/types";
import type { Session, Sortable } from "../internal-types.ts";

export function getCenter(element: Element): Input {
  const { left, top, width, height } = element.getBoundingClientRect();
  const clientX = left + width / 2;
  const clientY = top + height / 2;
  return {
    altKey: false,
    button: 0,
    buttons: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    clientX,
    clientY,
    pageX: clientX + window.scrollX,
    pageY: clientY + window.scrollY,
  };
}

/** Describes the current position in the same way as a drag with the pointer. */
export function getLocation(
  { element, getData, getDropEffect }: Sortable,
  source: ElementDragPayload,
): DragLocation {
  const input = getCenter(element);
  const args = { element, input, source };
  return {
    input,
    dropTargets: [
      {
        element,
        data: getData?.(args) ?? {},
        dropEffect: getDropEffect(args),
        isActiveDueToStickiness: false,
      },
    ],
  };
}

export function getPayload({ source, over, withoutPointer }: Session): ElementEventBasePayload {
  const current = getLocation(over.sortable, source);
  const { dropTargets } = current;
  return {
    source,
    location: { initial: withoutPointer?.initial ?? current, current, previous: { dropTargets } },
  };
}
