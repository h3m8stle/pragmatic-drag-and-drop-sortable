import type { Position } from "@atlaskit/pragmatic-drag-and-drop/types";
import type { CreateArrangement } from "../internal-types.ts";

/** Items in a single column or row. They can have different sizes. */
function makeList({
  point,
  size,
}: {
  point: "x" | "y";
  size: "width" | "height";
}): CreateArrangement {
  return ({ rects, others, dragged }) => {
    const start = rects[0][point];
    const gap = rects.length > 1 ? rects[1][point] - start - rects[0][size] : 0;

    /** Where every item starts, and at the end, where the next one would start */
    function getStarts(indexes: number[]) {
      const starts = [0];
      indexes.forEach((index, i) => {
        starts.push(starts[i] + rects[index][size] + gap);
      });
      return starts;
    }

    function toPosition(value: number): Position {
      return { x: 0, y: 0, [point]: start + value };
    }

    const restStarts = getStarts(rects.map((_, index) => index));
    const otherStarts = getStarts(others);
    const draggedStarts = getStarts(dragged);
    const draggedSize = draggedStarts[dragged.length];
    const otherPlaces = new Map(others.map((index, place) => [index, place]));
    const draggedPlaces = new Map(dragged.map((index, place) => [index, place]));

    return {
      getPosition: (index, finishIndex) => {
        const place = otherPlaces.get(index);
        if (place === undefined) {
          return toPosition(otherStarts[finishIndex] + draggedStarts[draggedPlaces.get(index)!]);
        }
        return toPosition(otherStarts[place] + (place >= finishIndex ? draggedSize : 0));
      },
      getRestPosition: (index) => toPosition(restStarts[index]),
      getDistance: (a, b) => Math.abs(a[point] - b[point]),
    };
  };
}

export const vertical = makeList({ point: "y", size: "height" });

export const horizontal = makeList({ point: "x", size: "width" });
