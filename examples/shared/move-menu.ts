import { moveSortableItem } from "pragmatic-drag-and-drop-sortable/move-sortable-item";

export type MoveAction = {
  label: string;
  finishIndex: number;
  /** `aria-label` of another list */
  list?: string;
};

/** Leaves out what would not change anything */
export const getMoveActions = ({
  index,
  count,
  lists = [],
}: {
  index: number;
  count: number;
  lists?: string[];
}): MoveAction[] => [
  ...(index > 0
    ? [
        { label: "Move to top", finishIndex: 0 },
        { label: "Move up", finishIndex: index - 1 },
      ]
    : []),
  ...(index < count - 1
    ? [
        { label: "Move down", finishIndex: index + 1 },
        { label: "Move to bottom", finishIndex: count - 1 },
      ]
    : []),
  ...lists.map((list) => ({ label: `Move to ${list}`, finishIndex: 0, list })),
];

export const runMoveAction = (menu: HTMLElement, { finishIndex, list }: MoveAction) => {
  // Gives the focus back to the button, which is where it stays after the move
  menu.hidePopover();
  moveSortableItem({
    item: menu.closest<HTMLElement>("[draggable]")!,
    finishIndex,
    destination: list
      ? document.querySelector<HTMLElement>(`ul[aria-label="${list}"]`)!
      : undefined,
  });
};

/** Puts the menu below its button, or above when there is no space */
export const placeMenu = (menu: HTMLElement, button: HTMLElement) => {
  if (!menu.matches(":popover-open")) {
    delete menu.dataset.isPlaced;
    return;
  }
  const { top, bottom, right } = button.getBoundingClientRect();
  const fitsBelow = bottom + menu.offsetHeight + 12 < window.innerHeight;
  menu.style.top = `${fitsBelow ? bottom + 4 : top - menu.offsetHeight - 4}px`;
  menu.style.left = `${Math.max(8, right - menu.offsetWidth)}px`;
  menu.dataset.isPlaced = "";
  window.addEventListener("scroll", () => menu.hidePopover(), { capture: true, once: true });
};
