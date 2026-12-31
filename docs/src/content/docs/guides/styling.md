---
title: Styling
description: Style the dragged item, the place where it will go, and the number on a stack.
---

<div class="lead">
  Three attributes are all there is to style. Nothing has a look of its own, so it always fits your design.
</div>

| Attribute                   | Element                                                             |
| --------------------------- | ------------------------------------------------------------------- |
| `data-sortable-preview`     | The copy that follows the pointer                                   |
| `data-sortable-placeholder` | The original item. It moves to where the item will be dropped       |
| `data-sortable-count`       | The number of items, on the corner of a [stack](../multiple-items/) |

## Lift the preview

```css
[data-sortable-preview] {
  box-shadow: 0 12px 24px rgb(0 0 0 / 35%);
}
```

The preview is in `<body>`. Selectors such as `.list .item` don't match there, and CSS variables that you set on
the list are not available.

## Show where it goes

Leave a gap:

```css
[data-sortable-placeholder] {
  opacity: 0;
}
```

Or keep a faint copy in place:

```css
[data-sortable-placeholder] {
  opacity: 0.3;
}
```

The placeholder is hidden while the item is over another list. That list only shows a gap.

## Motion

Nothing is animated for people who prefer reduced motion. You don't have to do anything for that.
