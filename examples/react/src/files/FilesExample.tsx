import { files, flatten, moveEntries, updatePreviews } from "@examples/shared/data/files";
import { getBranch, INDENT } from "@examples/shared/data/pages";
import { useState, type CSSProperties } from "react";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const FilesExample = () => {
  // Nested, and only flat to show it
  const [entries, setEntries] = useState(files);
  const rows = flatten(entries);

  return (
    <main className="page-narrow">
      <h1>Shared files</h1>
      <p className="page-hint">
        Drag to move a file or a folder, and to the side to put it in the folder above it. Files
        can't contain anything.
      </p>
      <Sortable
        className="files"
        args={{
          // Everything in a folder moves along
          getDraggedItems: ({ element }) => getBranch(rows, element),
          onSort: (payload) => updatePreviews(rows, payload),
          // Not `onReorder`, the depth can change without moving up or down
          onSettle: (payload) => setEntries(moveEntries(rows, payload)),
        }}
      >
        {rows.map(({ entry, depth }) => (
          <SortableItem
            key={entry.name}
            className="files-item"
            style={{ "--depth": depth, "--indent": `${INDENT}px` } as CSSProperties}
          >
            <div className={entry.children ? "files-row files-row--folder" : "files-row"}>
              {entry.name}
            </div>
          </SortableItem>
        ))}
      </Sortable>
    </main>
  );
};
