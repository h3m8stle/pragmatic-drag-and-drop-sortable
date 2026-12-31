import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { stops as initialStops } from "@examples/shared/data/route";
import { useState } from "react";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const RouteExample = () => {
  const [stops, setStops] = useState(initialStops);

  return (
    <main className="page-narrow">
      <h1>Line N4</h1>
      <p className="page-hint">
        Drag stops to change the route. The first and last stop are fixed.
      </p>
      <Sortable
        className="route"
        args={{
          getIsPinned: ({ element }) => element.hasAttribute("data-terminal"),
          onReorder: ({ startIndex, finishIndex }) =>
            setStops(reorder({ list: stops, startIndex, finishIndex })),
        }}
      >
        {stops.map((stop, index) => {
          const isTerminal = index === 0 || index === stops.length - 1;
          return (
            <SortableItem
              key={stop}
              className="route-stop"
              isLocked={isTerminal}
              data-terminal={isTerminal ? "" : undefined}
            >
              {stop}
            </SortableItem>
          );
        })}
      </Sortable>
    </main>
  );
};
