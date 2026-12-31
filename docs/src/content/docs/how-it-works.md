---
title: How it works
description: What happens during a drag, and what the package can't do.
---

<div class="lead">You don't need this to use the package. It helps when something behaves differently than you expect.</div>

## What happens during a drag

1. **The drag starts.** All items are measured once, and the layout is recognized from where they are.
2. **The pointer moves.** The closest possible position is found from those measurements. The other items are
   shifted with CSS, and the order of the DOM stays the same.
3. **The item is dropped.** The preview moves into place. Then all styles are removed, and `onReorder` is
   called. Your framework renders the new order in the same frame, so nothing appears to change.

## Why items are not drop targets

The usual way is to make every item a drop target, and to reorder when the pointer enters one. But then items
move under the pointer, which enters another item, which moves again. The list starts to flicker.

Here, only the container is a drop target. Items that move can't trigger anything.

By default, the container only accepts its own children, and is sticky: an item can be dropped anywhere on the
page, and goes to the closest position. Pass `canDrop` or `getIsSticky` to change that.

## Limits

| Situation                     | What to expect                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| Wrapping items, more than 100 | Every position is measured when a drag starts, which gets slow                      |
| Wrapping items                | The container keeps its height during a drag, also if fewer or more rows are needed |
| Virtual lists with columns    | All items need the same size                                                        |
| Trees with the keyboard       | Items can be moved, but their depth can't be changed                                |
| Right to left                 | Not supported                                                                       |
| Layout changes during a drag  | Not followed, except for scrolling                                                  |
