# Sortable for Pragmatic drag and drop

A community package for [Pragmatic drag and drop](https://atlassian.design/components/pragmatic-drag-and-drop/)
that sorts lists, grids, boards, tables and trees while dragging, with examples for Vue and React.
The other items make room for the dragged one, like in dnd-kit.

**[Documentation and live examples](https://h3m8stle.github.io/pragmatic-drag-and-drop-sortable/)**

## Examples

```sh
bun install
bun run dev:vue
bun run dev:react
```

| Example | Shows                                                                                                           |
| ------- | --------------------------------------------------------------------------------------------------------------- |
| Board   | Cards that move within and between columns, several at once, with a limit per column. Columns can be sorted too |
| Agenda  | A vertical list with different heights and drag handles                                                         |
| Palette | A grid                                                                                                          |
| Route   | Wrapping items with different widths, pinned first and last item                                                |
| Form    | Copying items from a toolbox                                                                                    |
| On call | Table rows                                                                                                      |
| Pages   | A tree                                                                                                          |
| Files   | A tree from nested data, where only folders can contain something                                               |
| Reports | A virtual list with 10,000 items                                                                                |

All of them also work with the keyboard. Board, Agenda, On call and Reports also have a menu to move items.

## Structure

| Folder                           |                                                               |
| -------------------------------- | ------------------------------------------------------------- |
| `packages/sortable`              | The package. It has no framework specific code                |
| `examples/vue`, `examples/react` | The same examples for both frameworks                         |
| `examples/shared`                | Data and styles of the examples                               |
| `e2e`                            | Drags for real in a browser, in both versions of the examples |
| `docs`                           | The documentation, made with Starlight                        |

## Development

| Command                  |                                                                                  |
| ------------------------ | -------------------------------------------------------------------------------- |
| `bun run build`          | Build the package to `packages/sortable/dist`                                    |
| `bun run build:examples` | Build both versions of the examples                                              |
| `bun run dev:docs`       | Documentation, with the examples in it                                           |
| `bun run build:docs`     | Build the documentation to `docs/dist`                                           |
| `bun run lint`           | Oxlint                                                                           |
| `bun run format`         | Oxfmt                                                                            |
| `bun run typecheck`      |                                                                                  |
| `bun run test`           | Unit tests                                                                       |
| `bun run test:browser`   | Browser tests, in the installed Google Chrome. Set `BROWSER=firefox` for Firefox |

## License

[MIT](LICENSE)
