# pragmatic-drag-and-drop-sortable

A community package for [Pragmatic drag and drop](https://atlassian.design/components/pragmatic-drag-and-drop/)
that sorts lists, grids, boards, tables and trees while dragging. The other items make room for the dragged one,
like in dnd-kit.

**[Documentation and live examples](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/)**

Not an official Atlassian package.

## Install

```sh
npm install pragmatic-drag-and-drop-sortable @atlaskit/pragmatic-drag-and-drop
```

## Usage

```ts
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { sortableForElements } from "pragmatic-drag-and-drop-sortable/element";

const cleanup = combine(
  ...items.map((item) => draggable({ element: item })),
  sortableForElements({
    element: list,
    onReorder: ({ startIndex, finishIndex }) => {
      setData(reorder({ list: data, startIndex, finishIndex }));
    },
  }),
);
```

There is no framework specific code. Register in `onMounted` or `useEffect`, and call the cleanup function
when unmounting. See [Getting started](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/getting-started/) for complete examples with Vue and React.

## Features

- [Lists, rows, grids and wrapping items](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/layouts/), without configuration
- [Move or copy items between lists](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/multiple-lists/)
- [Move several items at once](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/multiple-items/)
- [Trees](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/trees/) and [virtual lists](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/virtual-lists/)
- [Keyboard support](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/keyboard/) and [moving items from a menu](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/guides/move-menu/), with
  announcements for screen readers

See the [API](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/api/) for all arguments, and [How it works](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/how-it-works/) for the limits.

## License

MIT
