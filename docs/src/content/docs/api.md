---
title: API
description: All functions and arguments of the package.
---

<div class="lead">Every function has its own entry point, so you only load what you use.</div>

## `sortableForElements(args)`

```ts
import { sortableForElements } from "pragmatic-drag-and-drop-sortable/element";
```

Sorts the children of `element`. Returns a cleanup function.

| Argument           | Description                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `element`          | The container. Its direct children are sorted                                                   |
| `layout`           | `"vertical"`, `"horizontal"`, `"grid"` or `"flow"`. Optional, see [Layouts](../guides/layouts/) |
| `getDraggedItems`  | The children that move together with the dragged one                                            |
| `getPreviewLayout` | `"expanded"` (default) or `"stacked"`, for several dragged items                                |
| `getIsPinned`      | Return `true` for a child that others can't be moved past                                       |
| `virtual`          | `getCount`, `getRect` and `getIndex`, see [Virtual lists](../guides/virtual-lists/)             |
| `onSort`           | Called during the drag. Also receives `previews`, the elements that follow the pointer          |
| `onReorder`        | An item was moved within this container                                                         |
| `onInsert`         | An item of another sortable was dropped in this container                                       |
| `onSettle`         | An item was dropped here, also when it is still in the same position                            |

It also accepts the arguments of `dropTargetForElements()`: `getData`, `canDrop`, `getDropEffect`,
`getIsSticky`, `onDragEnter` and so on. By default `canDrop` only allows its own children, `getDropEffect`
returns `"move"`, and `getIsSticky` returns `true`.

### Callbacks

`onSort`, `onReorder`, `onInsert` and `onSettle` receive `source` and `location`, like all events of
Pragmatic drag and drop, and:

| Property       | Description                                                      |
| -------------- | ---------------------------------------------------------------- |
| `startIndex`   | Where the item was, in the list that it was dragged from         |
| `startIndexes` | Where all dragged items were                                     |
| `finishIndex`  | Where the item is now, in the list **without** the dragged items |

All but `onSort` are called after the item has finished moving. None of those three are called when the drag
is cancelled.

## `sortableKeyboardForElements(args)`

```ts
import { sortableKeyboardForElements } from "pragmatic-drag-and-drop-sortable/keyboard";
```

Needs a `sortableForElements()` on the same element. Returns a cleanup function. See
[Keyboard](../guides/keyboard/).

| Argument          | Description                                                                      |
| ----------------- | -------------------------------------------------------------------------------- |
| `element`         | The same container as `sortableForElements()`                                    |
| `canLift`         | `({ element, target }) => boolean`. By default the item itself has to be focused |
| `getInitialData`  | `({ element }) => data`. The same data as the `draggable()` of the item          |
| `getAnnouncement` | `(announcement) => string`. Text for screen readers, in English by default       |

An announcement has these properties:

| Property        | Description                                          |
| --------------- | ---------------------------------------------------- |
| `type`          | `"lift"`, `"move"`, `"drop"` or `"cancel"`           |
| `source`        | The item, as in the other callbacks                  |
| `element`       | The sortable that the item is in                     |
| `position`      | Position of the item, starting at 1                  |
| `count`         | Number of items in the sortable, with the moved ones |
| `startElement`  | The sortable that the item was in before             |
| `startPosition` | Position of the item before, starting at 1           |

## `moveSortableItem(args)`

```ts
import { moveSortableItem } from "pragmatic-drag-and-drop-sortable/move-sortable-item";
```

Moves an item without dragging it. Returns `false` when it can't be moved there. See
[Move from a menu](../guides/move-menu/).

| Argument          | Description                                                                       |
| ----------------- | --------------------------------------------------------------------------------- |
| `item`            | A child of a sortable                                                             |
| `finishIndex`     | The new position, in the list without the item                                    |
| `destination`     | Another sortable to move the item to                                              |
| `data`            | Data of the item. Defaults to `getInitialData` of `sortableKeyboardForElements()` |
| `getAnnouncement` | Text for screen readers, in English by default                                    |

## `reorderMany(args)`

```ts
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";

reorderMany({ list: ["a", "b", "c", "d"], startIndexes: [0, 2], finishIndex: 1 });
// ["b", "a", "c", "d"]
```

Moves several items at once, and keeps their order. The original array is not modified. For a single item,
`reorder` of Pragmatic drag and drop does the same.

## `getTreeDepth(args)`

```ts
import { getTreeDepth } from "pragmatic-drag-and-drop-sortable/util/get-tree-depth";

getTreeDepth({ depths: [0, 1, 1], finishIndex: 3, depth: 5 });
// 2
```

The closest depth that is possible for an item in a flat list of tree items. See
[Trees](../guides/trees/).

## Types

`SortableArgs`, `SortablePayload`, `SortableFeedbackArgs`, `VirtualArgs`, `Layout` and `PreviewLayout` are
exported from `/element`, `SortableKeyboardArgs` and `Announcement` from `/keyboard`, and
`MoveSortableItemArgs` from `/move-sortable-item`.
