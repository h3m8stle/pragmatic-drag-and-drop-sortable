import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { columnOptions, paints as initialPaints } from "@examples/shared/data/palette";
import { useState, type CSSProperties } from "react";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const PaletteExample = () => {
  const [paints, setPaints] = useState(initialPaints);
  const [columns, setColumns] = useState(5);

  return (
    <main className="palette-page">
      <div className="palette-intro">
        <div>
          <h1>Paint for the workshop</h1>
          <p className="palette-hint">Drag colours next to each other to compare them.</p>
        </div>
        <fieldset className="palette-sizes">
          <legend className="palette-legend">Columns</legend>
          {columnOptions.map((size) => (
            <label key={size} className="palette-size">
              <input
                type="radio"
                name="columns"
                checked={size === columns}
                onChange={() => setColumns(size)}
              />
              {size}
            </label>
          ))}
        </fieldset>
      </div>
      <Sortable
        className="palette"
        style={{ "--columns": columns } as CSSProperties}
        args={{
          onReorder: ({ startIndex, finishIndex }) =>
            setPaints(reorder({ list: paints, startIndex, finishIndex })),
        }}
      >
        {paints.map(({ name, color }) => (
          <SortableItem key={name} className="palette-paint">
            <div className="palette-color" style={{ background: color }} />
            <h2 className="palette-name">{name}</h2>
          </SortableItem>
        ))}
      </Sortable>
    </main>
  );
};
