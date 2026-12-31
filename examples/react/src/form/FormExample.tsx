import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { createField, fields as initialFields, kinds, type Kind } from "@examples/shared/data/form";
import { useState } from "react";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const FormExample = () => {
  const [fields, setFields] = useState(initialFields);

  return (
    <main className="page-narrow">
      <h1>Lost and found form</h1>
      <p className="page-hint">
        Drag a field type into the form. You can use each of them more than once.
      </p>
      <div className="form-editor">
        {/* Kinds are copied to the form, and can't be sorted themselves */}
        <Sortable className="form-kinds" args={{ canDrop: () => false }}>
          {Object.entries(kinds).map(([kind, { name, example }]) => (
            <SortableItem key={kind} className="form-kind" data={{ type: "kind", kind }}>
              <span className="form-label">{name}</span>
              <span className="form-input">{example}</span>
            </SortableItem>
          ))}
        </Sortable>
        <Sortable
          className="form-fields"
          args={{
            canDrop: ({ source }) => source.data.type === "field" || source.data.type === "kind",
            getDropEffect: ({ source }) => (source.data.type === "kind" ? "copy" : "move"),
            onReorder: ({ startIndex, finishIndex }) =>
              setFields(reorder({ list: fields, startIndex, finishIndex })),
            onInsert: ({ source, finishIndex }) =>
              setFields(fields.toSpliced(finishIndex, 0, createField(source.data.kind as Kind))),
          }}
        >
          {fields.map(({ id, kind, label }) => (
            <SortableItem key={id} className="form-field" data={{ type: "field" }}>
              <span className="form-label">{label}</span>
              <span className="form-input">{kinds[kind].example}</span>
            </SortableItem>
          ))}
        </Sortable>
      </div>
    </main>
  );
};
