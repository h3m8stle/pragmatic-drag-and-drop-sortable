import { describe, expect, test } from "bun:test";
import type { Layout, Rect } from "../src/internal-types";
import { getLayout } from "../src/layouts/get-layout";
import { layouts } from "../src/layouts/layouts";
import { appendRects } from "../src/sortable/append-rects";
import { getTreeDepth } from "../src/util/get-tree-depth";
import { reorderMany } from "../src/util/reorder-many";

const sizes = [120, 40, 80, 50, 100];
const all = [0, 1, 2, 3, 4];

/** Positions of the items by index, for a given order */
const place = (order: number[], getRect: (place: number, offset: number, item: number) => Rect) => {
  const rects: Rect[] = [];
  let offset = 0;
  order.forEach((item, i) => {
    rects[item] = getRect(i, offset, item);
    offset += sizes[item] + 8;
  });
  return rects;
};

const real: Record<Layout, (order: number[]) => Rect[]> = {
  vertical: (order) => place(order, (_, y, item) => ({ x: 0, y, width: 100, height: sizes[item] })),
  horizontal: (order) =>
    place(order, (_, x, item) => ({ x, y: 0, width: sizes[item], height: 100 })),
  grid: (order) =>
    place(order, (i) => ({
      x: (i % 2) * 108,
      y: Math.floor(i / 2) * 108,
      width: 100,
      height: 100,
    })),
  // Stands in for the browser: two columns, with a height that depends on the item
  flow: (order) =>
    place(order, (i, offset, item) => ({
      x: (i % 2) * 108,
      y: offset,
      width: 100,
      height: sizes[item],
    })),
};

const selections = [[0], [2], [4], [1, 2], [0, 3], [1, 2, 4], all];

describe.each(Object.keys(layouts) as Layout[])("%s", (layout) => {
  test.each(selections.map((dragged) => ({ dragged })))(
    "moving $dragged matches the real layout",
    ({ dragged }) => {
      const others = all.filter((index) => !dragged.includes(index));
      const arrangement = layouts[layout]({
        rects: real[layout](all),
        others,
        dragged,
        measureOrder: real[layout],
      });

      for (let finishIndex = 0; finishIndex <= others.length; finishIndex++) {
        const expected = real[layout](
          reorderMany({ list: all, startIndexes: dragged, finishIndex }),
        );
        for (const index of all) {
          const rest = real[layout](all)[index];
          const from = arrangement.getRestPosition(index);
          const to = arrangement.getPosition(index, finishIndex);
          expect({ x: rest.x + to.x - from.x, y: rest.y + to.y - from.y }).toEqual({
            x: expected[index].x,
            y: expected[index].y,
          });
        }
      }
    },
  );
});

test("reorderMany keeps the order of the moved items", () => {
  const list = ["a", "b", "c", "d", "e"];
  expect(reorderMany({ list, startIndexes: [1, 3], finishIndex: 0 })).toEqual([
    "b",
    "d",
    "a",
    "c",
    "e",
  ]);
  expect(reorderMany({ list, startIndexes: [0], finishIndex: 4 })).toEqual([
    "b",
    "c",
    "d",
    "e",
    "a",
  ]);
  expect(list).toEqual(["a", "b", "c", "d", "e"]);
});

test("getTreeDepth stays within the items around it", () => {
  const depths = [0, 1, 1, 0];
  const get = (finishIndex: number, depth: number) => getTreeDepth({ depths, finishIndex, depth });
  expect(get(0, 3)).toBe(0);
  expect(get(1, 0)).toBe(1);
  expect(get(2, 5)).toBe(2);
  expect(get(3, -1)).toBe(0);
  expect(get(3, 2)).toBe(2);
  expect(get(4, 9)).toBe(1);
});

const makeRect = (x: number, y: number, width: number, height: number): Rect => ({
  x,
  y,
  width,
  height,
});
const column = { isRow: false, canWrap: false };
const row = { isRow: true, canWrap: false };
const wrapping = { isRow: true, canWrap: true };

describe("getLayout", () => {
  test("one column, one row, and a grid", () => {
    expect(getLayout(real.vertical(all), column)).toBe("vertical");
    expect(getLayout(real.horizontal(all), row)).toBe("horizontal");
    expect(getLayout(real.grid(all), wrapping)).toBe("grid");
  });

  test("items of different sizes that wrap", () => {
    const tags = [makeRect(0, 0, 60, 30), makeRect(66, 0, 30, 30), makeRect(0, 36, 80, 30)];
    expect(getLayout(tags, wrapping)).toBe("flow");
  });

  test("a single item", () => {
    const item = [makeRect(0, 0, 100, 40)];
    expect(getLayout(item, column)).toBe("vertical");
    expect(getLayout(item, row)).toBe("horizontal");
  });

  test("items that overlap a little", () => {
    const avatars = [0, 32, 64].map((x) => makeRect(x, 0, 40, 40));
    expect(getLayout(avatars, row)).toBe("horizontal");
  });

  test("one row with items that are aligned to the bottom", () => {
    const items = [makeRect(0, 0, 50, 100), makeRect(58, 80, 50, 20)];
    expect(getLayout(items, row)).toBe("horizontal");
  });

  test("one item on every row, that could be next to each other in another order", () => {
    const rows = [40, 90, 40].map((width, index) => makeRect(0, index * 36, width, 30));
    expect(getLayout(rows, column)).toBe("vertical");
    expect(getLayout(rows, wrapping)).toBe("flow");
  });
});

describe("appendRects", () => {
  const size = [makeRect(0, 0, 50, 20)];

  test("continues a column or a row", () => {
    const rows = [0, 38].map((y) => makeRect(0, y, 100, 30));
    expect(appendRects(rows, size, "vertical").at(-1)).toEqual(makeRect(0, 76, 100, 20));
    const columns = [0, 70].map((x) => makeRect(x, 0, 60, 40));
    expect(appendRects(columns, size, "horizontal").at(-1)).toEqual(makeRect(140, 0, 50, 40));
  });

  test("continues a grid, also on a new row", () => {
    const cells = [0, 1, 2].map((i) => makeRect((i % 2) * 70, Math.floor(i / 2) * 50, 60, 40));
    expect(appendRects(cells, [...size, ...size], "grid").slice(3)).toEqual([
      makeRect(70, 50, 60, 40),
      makeRect(0, 100, 60, 40),
    ]);
  });

  test("an empty list", () => {
    expect(appendRects([], [...size, ...size], "vertical")).toEqual([
      makeRect(0, 0, 50, 20),
      makeRect(0, 20, 50, 20),
    ]);
  });
});
