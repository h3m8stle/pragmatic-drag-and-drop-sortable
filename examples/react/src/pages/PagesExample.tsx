import {
  getBranch,
  INDENT,
  movePages,
  pages as initialPages,
  updatePreviews,
} from "@examples/shared/data/pages";
import { useState, type CSSProperties } from "react";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const PagesExample = () => {
  const [pages, setPages] = useState(initialPages);

  return (
    <main className="page-narrow">
      <h1>Driver handbook</h1>
      <p className="page-hint">
        Drag a page up or down to move it, and to the side to put it inside of another page.
      </p>
      <Sortable
        className="pages"
        args={{
          // Pages below the dragged page move along
          getDraggedItems: ({ element }) => getBranch(pages, element),
          onSort: (payload) => updatePreviews(pages, payload),
          // Not `onReorder`, the depth can change without moving up or down
          onSettle: (payload) => setPages(movePages(pages, payload)),
        }}
      >
        {pages.map(({ title, depth }) => (
          <SortableItem
            key={title}
            className="pages-item"
            style={{ "--depth": depth, "--indent": `${INDENT}px` } as CSSProperties}
          >
            <div className={depth === 0 ? "pages-row pages-row--top" : "pages-row"}>{title}</div>
          </SortableItem>
        ))}
      </Sortable>
    </main>
  );
};
