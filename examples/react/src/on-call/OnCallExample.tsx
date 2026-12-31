import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { drivers as initialDrivers } from "@examples/shared/data/on-call";
import { useState } from "react";
import { DragHandle } from "../shared/DragHandle";
import { MoveMenu } from "../shared/MoveMenu";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const OnCallExample = () => {
  const [drivers, setDrivers] = useState(initialDrivers);

  return (
    <main className="page-narrow">
      <h1>Who to call when a driver is sick</h1>
      <p className="page-hint">We call from the top of the list down.</p>
      <div className="on-call-scroll">
        <table className="on-call-table">
          <thead>
            <tr>
              <th>
                <span className="on-call-hidden">Move</span>
              </th>
              <th>Driver</th>
              <th>Depot</th>
              <th>Lines</th>
              <th className="on-call-number">Answered</th>
              <th>
                <span className="on-call-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <Sortable
            tag="tbody"
            args={{
              onReorder: ({ startIndex, finishIndex }) =>
                setDrivers(reorder({ list: drivers, startIndex, finishIndex })),
            }}
          >
            {drivers.map(({ name, depot, lines, answered }, index) => (
              <SortableItem key={name} tag="tr" aria-label={name} hasHandle>
                <td className="on-call-move">
                  <DragHandle label={name} />
                </td>
                <td className="on-call-name">{name}</td>
                <td>{depot}</td>
                <td>{lines}</td>
                <td className="on-call-number">{answered}</td>
                <td className="on-call-actions">
                  <MoveMenu label={name} index={index} count={drivers.length} />
                </td>
              </SortableItem>
            ))}
          </Sortable>
        </table>
      </div>
    </main>
  );
};
