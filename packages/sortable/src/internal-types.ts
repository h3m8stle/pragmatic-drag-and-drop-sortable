import type {
  dropTargetForElements,
  ElementDragPayload,
  ElementEventBasePayload,
} from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { DragLocation, Input, Position } from "@atlaskit/pragmatic-drag-and-drop/types";

export type Layout = "vertical" | "horizontal" | "grid" | "flow";

export type PreviewLayout = "expanded" | "stacked";

export type Rect = Position & { width: number; height: number };

/**
 * Where items go when the dragged items are moved.
 *
 * A `finishIndex` is a position in the list without the dragged items.
 */
export type Arrangement = {
  /** Position of an item after moving the dragged items to `finishIndex` */
  getPosition: (index: number, finishIndex: number) => Position;
  /** Position of an item when nothing has moved */
  getRestPosition: (index: number) => Position;
  /** How far apart two positions are, in the directions that matter */
  getDistance: (a: Position, b: Position) => number;
};

/** Arranges the items at `rects`. `others` and `dragged` are indexes of `rects`. */
export type CreateArrangement = (args: {
  rects: Rect[];
  others: number[];
  dragged: number[];
  /** Asks the browser for the positions of all items, in the given order */
  measureOrder: (order: number[]) => Position[];
}) => Arrangement;

type DropTargetArgs = Parameters<typeof dropTargetForElements>[0];

export type SortablePayload = ElementEventBasePayload & {
  /** Where the item was, in the sortable that it was dragged from */
  startIndex: number;
  /** Where all dragged items were. The same as `[startIndex]` for a single item */
  startIndexes: number[];
  /**
   * Where the item is now, in the sortable that it was dropped on. When there are
   * several dragged items, this is the position in the list without those items.
   */
  finishIndex: number;
};

export type SortableFeedbackArgs = {
  /** The child of the sortable */
  element: HTMLElement;
  input: Input;
  source: ElementDragPayload;
};

export type VirtualArgs = {
  /** Number of items, including those that are not rendered */
  getCount: () => number;
  /** Position of an item, relative to the content of the container */
  getRect: (index: number) => Rect;
  /** Index of a rendered child */
  getIndex: (element: HTMLElement) => number;
};

export type SortableArgs = Omit<DropTargetArgs, "element"> & {
  /**
   * The container. Its direct children are sorted when they are dragged,
   * they need to be a `draggable()`.
   *
   * The container becomes a drop target, and accepts all arguments of
   * `dropTargetForElements()`. By default it is sticky, and can only
   * be dropped on by its own children. Use `canDrop()` to also accept
   * the children of other sortables, and return `"copy"` from
   * `getDropEffect()` to leave the original where it is.
   */
  element: HTMLElement;
  /**
   * How the children are laid out. By default, this is found out from where they are
   * when a drag starts.
   *
   * - `"vertical"`: one column, children can have different heights
   * - `"horizontal"`: one row, children can have different widths
   * - `"grid"`: rows and columns, all children need to have the same size
   * - `"flow"`: any flex or grid container, such as wrapping tags or a grid with
   *   children that span several cells. Every possible position is measured when a
   *   drag starts, which gets slow with more than about 100 children
   */
  layout?: Layout;
  /**
   * The children that move together with the dragged one, such as a selection, or
   * everything below an item in a tree. Defaults to only the dragged child.
   */
  getDraggedItems?: (args: SortableFeedbackArgs) => HTMLElement[];
  /**
   * How several dragged items look during the drag.
   *
   * - `"expanded"`: next to each other, the way that they will be dropped
   * - `"stacked"`: behind the dragged item, with the number of items. They come
   *   apart when they are dropped
   */
  getPreviewLayout?: (args: SortableFeedbackArgs & { count: number }) => PreviewLayout;
  /** Return `true` for a child that other children can't be moved past. */
  getIsPinned?: (args: SortableFeedbackArgs) => boolean;
  /**
   * For lists that only render the visible children. The dragged child can be
   * removed while it is out of view, except when it is moved with the keyboard.
   */
  virtual?: VirtualArgs;
  /** Called during the drag, while an item is over this sortable. */
  onSort?: (args: SortablePayload & { previews: HTMLElement[] }) => void;
  /**
   * A child was dropped in a new position, and has finished moving there.
   *
   * Update your data here. The DOM needs to be updated before the next paint.
   */
  onReorder?: (args: SortablePayload) => void;
  /**
   * A child of another sortable was dropped here, and has finished moving.
   *
   * Update your data here, for both sortables. The DOM needs to be updated
   * before the next paint.
   */
  onInsert?: (args: SortablePayload) => void;
  /**
   * An item was dropped here and has finished moving, also when it is still in
   * the same position. Not called when the drag is cancelled.
   */
  onSettle?: (args: SortablePayload) => void;
};

export type Announcement = {
  type: "lift" | "move" | "drop" | "cancel";
  source: ElementDragPayload;
  /** The sortable that the item is in */
  element: HTMLElement;
  /** Position of the item, starting at 1 */
  position: number;
  /** Number of items in the sortable, with the moved ones */
  count: number;
  /** The sortable that the item was in before it was picked up */
  startElement: HTMLElement;
  /** Position of the item before it was picked up, starting at 1 */
  startPosition: number;
};

export type GetAnnouncement = (args: Announcement) => string;

export type SortableKeyboardArgs = {
  /** The same element as `sortableForElements()` */
  element: HTMLElement;
  /**
   * Whether Space or Enter picks up an item. By default, the item itself has to be
   * focused. Use this when your items have a button as drag handle.
   */
  canLift?: (args: { element: HTMLElement; target: HTMLElement }) => boolean;
  /** Data of the item. Use the same function as for its `draggable()`. */
  getInitialData?: (args: { element: HTMLElement }) => Record<string, unknown>;
  /**
   * Text for screen readers. By default it is in English, and uses the
   * `aria-label` of items and lists, or the first line of text of an item.
   */
  getAnnouncement?: (args: Announcement) => string;
};

export type Sortable = SortableArgs &
  Required<Pick<SortableArgs, "canDrop" | "getDropEffect" | "getIsSticky">> & {
    observer: MutationObserver;
  };

/**
 * - `"rest"`: nothing has moved
 * - `"away"`: the dragged items have left, and the others have closed the gap
 * - a number: the dragged items are at this position
 */
export type AreaState = "rest" | "away" | number;

/** A sortable that takes part in the current drag */
export type Area = {
  sortable: Sortable;
  isHome: boolean;
  /**
   * Resting positions, relative to the content of the container. Items that come
   * from another sortable have the last positions.
   */
  rects: Rect[];
  others: number[];
  dragged: number[];
  /** Index of the item under the pointer */
  sourceIndex: number;
  /** The one that was asked for, or found out */
  layout: Layout;
  arrangement: Arrangement;
  /** The first and last allowed `finishIndex` */
  range: { min: number; max: number };
  state: AreaState;
  /** Rendered children, with their index and their own inline styles */
  elements: Map<HTMLElement, { index: number; restoreStyles: () => void }>;
  /** Height of the container, with and without the dragged items */
  heights: { with: number; without: number };
  isTall: boolean;
  /** Own inline styles of the container */
  inlineHeight: string;
  inlineTransition: string;
};

export type Session = {
  source: ElementDragPayload;
  input: Input;
  /** Only available when the item is moved with the keyboard, or from a menu */
  withoutPointer?: {
    initial: DragLocation;
    /** Where the focused element is in the item, `null` when the focus is elsewhere */
    focusPath: number | null;
    getAnnouncement: () => GetAnnouncement | undefined;
  };
  /** Untouched copies of the dragged items */
  templates: HTMLElement[];
  /** Follows the pointer, and contains the previews */
  layer: HTMLElement;
  previews: HTMLElement[];
  /** Shows the number of items, when the previews are stacked */
  count: HTMLElement | null;
  /** Where the item was grabbed, relative to its top left corner */
  grab: Position;
  duration: number;
  home: Area;
  over: Area;
  /** By element, a sortable can be registered again during a drag */
  areas: Map<HTMLElement, Area>;
  /** Only available once the item was dropped */
  finish?: () => void;
  /** Removes event listeners that are only needed during the session */
  cleanup?: () => void;
};
