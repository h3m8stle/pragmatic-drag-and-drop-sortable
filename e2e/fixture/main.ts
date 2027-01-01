import {
  autoScrollForElements,
  autoScrollWindowForElements,
} from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { sortableForElements, type SortableArgs } from "pragmatic-drag-and-drop-sortable/element";
import { sortableKeyboardForElements } from "pragmatic-drag-and-drop-sortable/keyboard";
import { moveSortableItem } from "pragmatic-drag-and-drop-sortable/move-sortable-item";
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";

const get = (id: string) => document.getElementById(id)!;

const place = (item: HTMLElement, list: HTMLElement, index: number) => {
  item.remove();
  list.insertBefore(item, list.children[index] ?? null);
};

const setup = (id: string, group?: string, args: Partial<SortableArgs> = {}) => {
  const list = get(id);
  const sizes = list.dataset.sizes?.split(",") ?? [];
  const prefix = group ? id : "";
  for (let i = 0; i < Number(list.dataset.count); i++) {
    const item = document.createElement("div");
    item.className = "item";
    item.style.setProperty("--size", sizes[i] ?? "0");
    item.innerHTML = id === "row" ? `<b>::</b> <span>${i}</span>` : `<span>${prefix}${i}</span>`;
    item.tabIndex = 0;
    list.append(item);
    draggable({
      element: item,
      dragHandle: item.querySelector("b") ?? undefined,
      canDrag: () => !(id === "row" && i === 4),
      getInitialData: () => ({ group }),
    });
  }
  sortableKeyboardForElements({ element: list, getInitialData: () => ({ group }) });
  return sortableForElements({
    element: list,
    ...(group && { canDrop: ({ source }) => source.data.group === group }),
    onReorder: ({ source, finishIndex }) => place(source.element, list, finishIndex),
    onInsert: ({ source, finishIndex }) => place(source.element, list, finishIndex),
    ...args,
  });
};

setup("grid");
setup("row");
setup("scroll", undefined, { layout: "vertical" });
["a", "b", "empty"].forEach((id) => setup(id, "shared"));
setup("tags", undefined, { layout: "flow" });
setup("wrap");
setup("spans");
get("spans").children[1].setAttribute("style", "--span: 2");
get("spans").children[4].setAttribute("style", "--span: 2");
setup("pinned", undefined, {
  getIsPinned: ({ element }) => ["0", "4"].includes(element.textContent!),
});

// Items of another list stay between the pinned ones
setup("guests", "team");
setup("team", "team", {
  getIsPinned: ({ element }) => ["team0", "team2"].includes(element.textContent!),
});

setup("tools", "form", { canDrop: () => false });
setup("form", "form", {
  getDropEffect: ({ source }) => (source.element.parentElement === get("tools") ? "copy" : "move"),
  onInsert: ({ source, finishIndex, location }) => {
    const copy = source.element.cloneNode(true) as HTMLElement;
    // It still has styles of the drag
    copy.removeAttribute("style");
    copy.querySelector("span")!.textContent =
      `copy (${location.current.dropTargets[0].dropEffect})`;
    get("form").insertBefore(copy, get("form").children[finishIndex] ?? null);
  },
});

const multi = get("multi");
setup("multi", undefined, {
  getPreviewLayout: () => (multi.dataset.isStacked ? "stacked" : "expanded"),
  getDraggedItems: () => [1, 4].map((index) => multi.children[index] as HTMLElement),
  onReorder: ({ startIndexes, finishIndex }) =>
    multi.replaceChildren(
      ...reorderMany({ list: Array.from(multi.children), startIndexes, finishIndex }),
    ),
});

for (let i = 0; i < 4; i++) {
  const row = document.createElement("tr");
  row.innerHTML = `<td><span>${i}</span></td><td>${"wide ".repeat(i + 1)}</td><td>end</td>`;
  get("rows").append(row);
  draggable({ element: row });
}
sortableForElements({
  element: get("rows"),
  onReorder: ({ source, finishIndex }) => place(source.element, get("rows"), finishIndex),
});

// A minimal virtual list with 10,000 items
const HEIGHT = 34;
let data = Array.from({ length: 10_000 }, (_, i) => i);
const rendered = new Map<number, HTMLElement>();
const virtual = get("virtual");
const renderVirtual = () => {
  virtual.style.height = `${data.length * HEIGHT}px`;
  const first = Math.floor(get("viewport").scrollTop / HEIGHT);
  const visible = new Set(data.slice(Math.max(0, first - 2), first + 10));
  rendered.forEach((element, item) => {
    if (visible.has(item)) return;
    element.remove();
    rendered.delete(item);
  });
  visible.forEach((item) => {
    let element = rendered.get(item);
    if (!element) {
      element = document.createElement("div");
      element.className = "item";
      element.innerHTML = `<span>${item}</span>`;
      rendered.set(item, element);
      virtual.append(element);
      draggable({ element });
    }
    const index = data.indexOf(item);
    element.dataset.index = String(index);
    element.style.top = `${index * HEIGHT}px`;
  });
};
renderVirtual();
get("viewport").addEventListener("scroll", renderVirtual);
sortableForElements({
  element: virtual,
  virtual: {
    getCount: () => data.length,
    getRect: (index) => ({ x: 0, y: index * HEIGHT, width: 200, height: HEIGHT }),
    getIndex: (element) => Number(element.dataset.index),
  },
  onReorder: ({ startIndexes, finishIndex }) => {
    data = reorderMany({ list: data, startIndexes, finishIndex });
    (window as any).firstItems = data.slice(0, 400);
    renderVirtual();
  },
});
autoScrollForElements({ element: get("viewport") });

// Wrappers can pass on arguments that were not set
setup("plain", undefined, {
  canDrop: undefined,
  getIsSticky: undefined,
  getDropEffect: undefined,
});

// Dropping an item outside of the list cancels the drag
setup("strict", undefined, { getIsSticky: () => false });

// Can't be sorted, because `sortableForElements()` is missing
get("unsorted").innerHTML = `<div class="item" tabindex="0"><span>0</span></div>`;
sortableKeyboardForElements({ element: get("unsorted") });

// Keeps track of the callbacks
const calls: string[] = [];
const removeEvents = setup("events", undefined, {
  onSort: () => {
    if (calls.at(-1) !== "sort") calls.push("sort");
  },
  onReorder: ({ source, startIndex, finishIndex }) => {
    calls.push(`reorder ${startIndex} ${finishIndex}`);
    place(source.element, get("events"), finishIndex);
  },
  onSettle: ({ finishIndex }) => calls.push(`settle ${finishIndex}`),
});
Object.assign(window, {
  calls,
  removeEvents,
  moveItem: (from: string, index: number, finishIndex: number, to = from) =>
    moveSortableItem({
      item: get(from).children[index] as HTMLElement,
      destination: get(to),
      finishIndex,
      getAnnouncement: ({ type, position, count }) => `custom ${type} ${position}/${count}`,
    }),
});

// Virtual lists with a single row
["shelf", "shelf-other"].forEach((id) => {
  const shelf = get(id);
  for (let i = 0; i < 4; i++) {
    const element = document.createElement("div");
    element.className = "item";
    element.innerHTML = `<span>${i}</span>`;
    element.dataset.index = String(i);
    element.style.left = `${i * 70}px`;
    shelf.append(element);
    draggable({ element, getInitialData: () => ({ group: "shelf" }) });
  }
  sortableForElements({
    element: shelf,
    canDrop: ({ source }) => source.data.group === "shelf",
    onInsert: ({ finishIndex }) => (shelf.dataset.inserted = String(finishIndex)),
    virtual: {
      getCount: () => 4,
      getRect: (index) => ({ x: index * 70, y: 0, width: 60, height: 40 }),
      getIndex: (element) => Number(element.dataset.index),
    },
  });
});

autoScrollForElements({ element: get("scroll") });
autoScrollWindowForElements();
dropTargetForElements({
  element: get("trash"),
  onDrop: () => (get("trash").textContent = "Dropped"),
});

// Registers again whenever something is dragged, like a framework that re-renders
const again = get("again");
let count = 0;
let cleanupAgain = () => {};
const registerAgain = () => {
  cleanupAgain();
  const version = ++count;
  cleanupAgain = combine(
    sortableForElements({
      element: again,
      onSort: registerAgain,
      onReorder: ({ source, finishIndex }) => {
        again.dataset.isLatest = String(version === count);
        place(source.element, again, finishIndex);
      },
    }),
    sortableKeyboardForElements({ element: again }),
  );
};
for (let i = 0; i < 4; i++) {
  const item = document.createElement("div");
  item.className = "item";
  item.tabIndex = 0;
  item.innerHTML = `<span>${i}</span>`;
  again.append(item);
  draggable({ element: item });
}
registerAgain();

get("open").addEventListener("click", () => (get("dialog") as HTMLDialogElement).showModal());
setup("modal");

// An item that is not a direct child
const wrapped = document.createElement("div");
wrapped.innerHTML = `<div class="item" id="nested"><span>nested</span></div>`;
get("wrapped").append(wrapped);
sortableForElements({ element: get("wrapped") });
draggable({ element: get("nested") });
