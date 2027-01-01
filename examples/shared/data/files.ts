import type { SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import { getTreeDepth } from "pragmatic-drag-and-drop-sortable/util/get-tree-depth";
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";
import { INDENT } from "./pages";

/** Only folders have `children`, nothing can be put inside of a file */
export type Entry = { name: string; children?: Entry[] };

/** An entry in the list that is shown */
export type Row = { entry: Entry; depth: number };

export const files: Entry[] = [
  {
    name: "Timetables",
    children: [
      { name: "Weekdays.pdf" },
      { name: "Weekend.pdf" },
      { name: "Holidays", children: [{ name: "New Year.pdf" }, { name: "Summer.pdf" }] },
    ],
  },
  { name: "Network map.png" },
  { name: "Photos", children: [{ name: "Depot.jpg" }, { name: "New bus.jpg" }] },
  { name: "Archive", children: [] },
  { name: "Contacts.txt" },
];

/** From nested entries to a flat list */
export const flatten = (entries: Entry[], depth = 0): Row[] =>
  entries.flatMap((entry) => [{ entry, depth }, ...flatten(entry.children ?? [], depth + 1)]);

/** And back. The original entries are not modified. */
export const nest = (rows: Row[]): Entry[] => {
  const root: Entry[] = [];
  // The list that entries of every depth are added to
  const lists = [root];
  for (const { entry, depth } of rows) {
    const copy = entry.children ? { ...entry, children: [] } : entry;
    lists[depth].push(copy);
    if (copy.children) lists[depth + 1] = copy.children;
  }
  return root;
};

/** How many levels the entry moves, going by how far it is dragged to the side */
const getDepthChange = (
  rows: Row[],
  { location, startIndex, startIndexes, finishIndex }: SortablePayload,
) => {
  const { depth } = rows[startIndex];
  const distance = location.current.input.clientX - location.initial.input.clientX;
  const wanted = depth + Math.round(distance / INDENT);
  const rest = rows.filter((_, index) => !startIndexes.includes(index));
  const above = rest[finishIndex - 1];
  const next = getTreeDepth({
    depths: rest.map((row) => row.depth),
    finishIndex,
    // Next to a file, but never inside of it
    depth: above && !above.entry.children ? Math.min(wanted, above.depth) : wanted,
  });
  return next - depth;
};

/** Shows the new depth in the elements that follow the pointer */
export const updatePreviews = (
  rows: Row[],
  payload: SortablePayload & { previews: HTMLElement[] },
) => {
  const change = getDepthChange(rows, payload);
  payload.previews.forEach((preview, place) => {
    const { depth } = rows[payload.startIndexes[place]];
    preview.style.setProperty("--depth", String(depth + change));
  });
};

export const moveEntries = (rows: Row[], payload: SortablePayload): Entry[] => {
  const { startIndexes, finishIndex } = payload;
  const change = getDepthChange(rows, payload);
  const moved = rows.map((row, index) =>
    startIndexes.includes(index) ? { ...row, depth: row.depth + change } : row,
  );
  return nest(reorderMany({ list: moved, startIndexes, finishIndex }));
};
