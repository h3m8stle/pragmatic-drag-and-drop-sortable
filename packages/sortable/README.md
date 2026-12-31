# pragmatic-drag-and-drop-sortable

An add-on for [Pragmatic drag and drop](https://atlassian.design/components/pragmatic-drag-and-drop/)
that sorts lists, grids, boards, tables and trees while dragging. The other items make room for the dragged one,
like in dnd-kit.

Not an official Atlassian package.

## Install

```sh
npm install pragmatic-drag-and-drop-sortable @atlaskit/pragmatic-drag-and-drop
```

Auto scrolling is optional: `@atlaskit/pragmatic-drag-and-drop-auto-scroll`.

## Usage

```ts
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { sortableForElements } from "pragmatic-drag-and-drop-sortable/element";

const cleanup = combine(
  ...items.map((item) => draggable({ element: item })),
  sortableForElements({
    element: list,
    onReorder: ({ startIndex, finishIndex }) => {
      setData(reorder({ list: data, startIndex, finishIndex }));
    },
  }),
  // Optional, `list` needs to be scrollable
  autoScrollForElements({ element: list }),
);
```

- Items are regular `draggable()`s, with `dragHandle`, `canDrag`, `getInitialData` and so on.
  They need to be direct children of `element`.
- Other drop targets, monitors and add-ons on the page keep working.
- There is no framework specific code. Register in `onMounted` or `useEffect`, and call the cleanup
  function when unmounting. The repository has small wrapper components for
  [Vue](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/tree/main/examples/vue/src/shared) and [React](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/tree/main/examples/react/src/shared).

### Layouts

Lists, rows, grids and wrapping items all work without configuration. The layout is found out from where
the items are when a drag starts. Set `layout` to choose it yourself:

| `layout`       |                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| `"vertical"`   | One column, items can have different heights                                                             |
| `"horizontal"` | One row, items can have different widths                                                                 |
| `"grid"`       | Rows and columns, with items of the same size                                                            |
| `"flow"`       | Any other flex or grid container, such as tags that wrap. Measures every position, see [Limits](#limits) |

### Moving items between lists

Use `canDrop` to accept the items of other sortables, and `onInsert` to update your data.

```ts
draggable({ element: card, getInitialData: () => ({ type: "card", columnId }) });

sortableForElements({
  element: column,
  canDrop: ({ source }) => source.data.type === "card",
  onReorder: ({ startIndex, finishIndex }) => {},
  onInsert: ({ source, startIndex, finishIndex }) => {
    // Move the card at `startIndex` of `source.data.columnId` to `finishIndex` of this column
  },
});
```

An empty list needs a `min-height`, otherwise there is nothing to drop on.

Return `"copy"` from `getDropEffect` to leave the original where it is.

### Moving several items

`getDraggedItems` returns the children that move along, such as a selection. They have to be in the
same list. `reorderMany` updates your data.

```ts
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";

sortableForElements({
  element: list,
  getDraggedItems: ({ element }) => (isSelected(element) ? getSelectedElements() : [element]),
  onReorder: ({ startIndexes, finishIndex }) => {
    setData(reorderMany({ list: data, startIndexes, finishIndex }));
  },
});
```

Return `"stacked"` from `getPreviewLayout` to show them as a stack with the number of items during the
drag, instead of next to each other. They come apart when they are dropped.

### Trees

Render the tree as a flat list where every item has a depth. Return everything below the dragged item
from `getDraggedItems`, and use `getTreeDepth` from `/util/get-tree-depth` to find a depth that is
possible. See the Pages example for
[Vue](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/vue/src/pages/PagesExample.vue) and [React](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/react/src/pages/PagesExample.tsx).

### Virtual lists

Pass `virtual` with `getCount`, `getRect` and `getIndex`. The dragged item can be
removed while it is out of view, except when it is moved with the keyboard. See the Reports example for
[Vue](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/vue/src/reports/ReportsExample.vue) and [React](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/react/src/reports/ReportsExample.tsx).

## Keyboard

Space or Enter picks up an item, the arrow keys move it, also to other lists. Space or Enter drops it, and
Escape cancels. The same callbacks are called as when dragging, and changes are announced to screen readers.

```ts
import { sortableKeyboardForElements } from "pragmatic-drag-and-drop-sortable/keyboard";

combine(
  sortableForElements({ element: list, onReorder }),
  sortableKeyboardForElements({ element: list }),
);
```

| Argument          |                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `element`         | The same container as `sortableForElements()`                                                               |
| `canLift`         | `({ element, target }) => boolean`. By default the item itself has to be focused, use this for drag handles |
| `getInitialData`  | `({ element }) => data`. The same data as the `draggable()` of the item                                     |
| `getAnnouncement` | Text for screen readers, in English by default                                                              |

Items, or their handles, need a `tabindex`. Give items and lists an `aria-label`, it is used in the
announcements.

## Moving items from a menu

Arrow keys don't suit everyone, and some screen readers need a special mode for them. Atlassian
[recommends](https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines)
a menu with actions such as "Move to top" for every item. `moveSortableItem()` does the move: the item
slides to its new position, the same callbacks are called as for a drag, the change is announced, and
the focus stays on the menu button.

```ts
import { moveSortableItem } from "pragmatic-drag-and-drop-sortable/move-sortable-item";

moveToTopButton.addEventListener("click", () => {
  moveSortableItem({ item: card, finishIndex: 0 });
});
```

| Argument          |                                                                                   |
| ----------------- | --------------------------------------------------------------------------------- |
| `item`            | A child of a sortable                                                             |
| `finishIndex`     | The new position, in the list without the item                                    |
| `destination`     | Another sortable to move the item to                                              |
| `data`            | Data of the item. Defaults to `getInitialData` of `sortableKeyboardForElements()` |
| `getAnnouncement` | Text for screen readers, in English by default                                    |

It returns `false` when the item can't be moved there, for example because of `canDrop`. Close your
menu first, so that its button has the focus again. The examples have a `MoveMenu` component for
[Vue](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/vue/src/shared/MoveMenu.vue) and
[React](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/react/src/shared/MoveMenu.tsx).

## `sortableForElements(args): CleanupFn`

| Argument           |                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------- |
| `element`          | The container                                                                          |
| `layout`           | Optional, see [Layouts](#layouts)                                                      |
| `getDraggedItems`  | The children that move together with the dragged one                                   |
| `getPreviewLayout` | `"expanded"` or `"stacked"`, for several dragged items                                 |
| `getIsPinned`      | Return `true` for a child that others can't be moved past                              |
| `virtual`          | For lists that only render the visible children                                        |
| `onSort`           | Called during the drag. Also receives `previews`, the elements that follow the pointer |
| `onReorder`        | An item was moved within this container                                                |
| `onInsert`         | An item of another sortable was dropped in this container                              |
| `onSettle`         | An item was dropped here, also when it is still in the same position                   |
| Everything else    | The arguments of `dropTargetForElements()`: `getData`, `canDrop`, `onDragEnter`, ...   |

The callbacks receive `{ source, location, startIndex, startIndexes, finishIndex }`. `finishIndex` is the
position in the list without the dragged items. All but `onSort` are called after
the drop has settled. Update the DOM before the next paint, with `flushSync()` in React.

The container is a drop target, don't register another one on the same element. By default `canDrop`
only allows its own children, and `getIsSticky` returns `true`.

### React

- Wrap the updates of your state in `flushSync()`, otherwise items can flicker after a drop.
- You can register again after every render, also during a drag. The `element` is the key, like for
  draggables and drop targets. See
  [`Sortable.tsx`](https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable/blob/main/examples/react/src/shared/Sortable.tsx).

## Styling

```css
/* The copy that follows the pointer. It is in <body>, so it does not see CSS variables of the container. */
[data-sortable-preview] {
  box-shadow: 0 12px 24px rgb(0 0 0 / 35%);
}

/* The number of items, on the corner of a stack */
[data-sortable-count] {
  background: green;
}

/* The original item, it moves to where the item will be dropped */
[data-sortable-placeholder] {
  opacity: 0.3;
}
```

The placeholder is hidden while the item is over another list. That list only shows a gap.

## Why items are not drop targets

Reordering in `onDropTargetChange` moves items under the pointer, which triggers `onDropTargetChange`
again. Here, only the container is a drop target. The position comes from measurements taken when the
drag starts, items are shifted with CSS, and the change is reported once, after the drop.

## Limits

- `"flow"` measures every position when a drag starts, which gets slow with more than about 100 items
- With `"flow"`, the container keeps its height during the drag, also when the new order needs fewer or more rows
- Virtual lists with several columns need items of the same size
- Changing the depth in a tree with the keyboard
- Lists from right to left
- Layout changes during a drag, other than scrolling
