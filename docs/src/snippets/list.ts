import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { sortableForElements } from "pragmatic-drag-and-drop-sortable/element";

const list = document.querySelector<HTMLElement>("#list")!;

// Call this when the list is removed
export const cleanup = combine(
  ...Array.from(list.children, (item) => draggable({ element: item as HTMLElement })),
  sortableForElements({
    element: list,
    onReorder: ({ source, finishIndex }) => {
      source.element.remove();
      list.insertBefore(source.element, list.children[finishIndex] ?? null);
    },
  }),
);
