import type { CreateArrangement } from "../internal-types.ts";
import { getDistance } from "../shared/get-distance.ts";

/** Anything that flex or grid can do. The browser is asked for every position. */
export const flow: CreateArrangement = ({ rects, others, dragged, measureOrder }) => {
  const positions = Array.from({ length: others.length + 1 }, (_, finishIndex) =>
    measureOrder([...others.slice(0, finishIndex), ...dragged, ...others.slice(finishIndex)]),
  );

  return {
    getPosition: (index, finishIndex) => positions[finishIndex][index],
    getRestPosition: (index) => rects[index],
    getDistance,
  };
};
