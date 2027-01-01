import type { SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import { getTreeDepth } from "pragmatic-drag-and-drop-sortable/util/get-tree-depth";
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";

export const INDENT = 26;

/** A tree is a flat list, where every page has a depth */
export type Page = { title: string; depth: number };

export const pages: Page[] = [
  { title: "Driving at night", depth: 0 },
  { title: "Before you leave", depth: 1 },
  { title: "Checking the lights", depth: 2 },
  { title: "Checking the doors", depth: 2 },
  { title: "Breaks and rest", depth: 1 },
  { title: "Passengers", depth: 0 },
  { title: "Tickets and fares", depth: 1 },
  { title: "When someone needs help", depth: 1 },
  { title: "Medical emergencies", depth: 2 },
  { title: "Lost children", depth: 2 },
  { title: "Phone numbers", depth: 0 },
];

/** The rows of a page and everything below it */
export const getBranch = (list: { depth: number }[], row: HTMLElement) => {
  const rows = Array.from(row.parentElement!.children) as HTMLElement[];
  const start = rows.indexOf(row);
  const { depth } = list[start];
  const next = list.findIndex((item, index) => index > start && item.depth <= depth);
  return rows.slice(start, next === -1 ? undefined : next);
};

/** How many levels the page moves, going by how far it is dragged to the side */
const getDepthChange = (
  list: Page[],
  { location, startIndex, startIndexes, finishIndex }: SortablePayload,
) => {
  const { depth } = list[startIndex];
  const distance = location.current.input.clientX - location.initial.input.clientX;
  const rest = list.filter((_, index) => !startIndexes.includes(index));
  const next = getTreeDepth({
    depths: rest.map((page) => page.depth),
    finishIndex,
    depth: depth + Math.round(distance / INDENT),
  });
  return next - depth;
};

/** Shows the new depth in the elements that follow the pointer */
export const updatePreviews = (
  list: Page[],
  payload: SortablePayload & { previews: HTMLElement[] },
) => {
  const change = getDepthChange(list, payload);
  payload.previews.forEach((preview, place) => {
    const { depth } = list[payload.startIndexes[place]];
    preview.style.setProperty("--depth", String(depth + change));
  });
};

export const movePages = (list: Page[], payload: SortablePayload) => {
  const { startIndexes, finishIndex } = payload;
  const change = getDepthChange(list, payload);
  const moved = list.map((page, index) =>
    startIndexes.includes(index) ? { ...page, depth: page.depth + change } : page,
  );
  return reorderMany({ list: moved, startIndexes, finishIndex });
};
