import type { CreateArrangement } from "../internal-types.ts";
import { getDistance } from "../shared/get-distance.ts";

/** Rows and columns. All items need to have the same size. */
export const grid: CreateArrangement = ({ rects, others, dragged }) => {
  const otherPlaces = new Map(others.map((index, place) => [index, place]));
  const draggedPlaces = new Map(dragged.map((index, place) => [index, place]));

  return {
    getPosition: (index, finishIndex) => {
      const place = otherPlaces.get(index);
      if (place === undefined) {
        return rects[finishIndex + draggedPlaces.get(index)!];
      }
      return rects[place >= finishIndex ? place + dragged.length : place];
    },
    getRestPosition: (index) => rects[index],
    getDistance,
  };
};
