import type { ColumnData } from "@examples/shared/data/board";
import type { SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import type { MouseEvent } from "react";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";
import { BoardCard } from "./BoardCard";

type BoardColumnProps = {
  column: ColumnData;
  selected: Set<string>;
  isStacked: boolean;
  otherLists: string[];
  onReorder: (payload: SortablePayload) => void;
  onInsert: (payload: SortablePayload) => void;
  onSelect: (cardId: string, event: MouseEvent) => void;
};

export const BoardColumn = ({
  column,
  selected,
  isStacked,
  otherLists,
  onReorder,
  onInsert,
  onSelect,
}: BoardColumnProps) => {
  const { id, title, limit, cards } = column;
  return (
    <section className="board-column" aria-label={title}>
      <header
        className="board-column-header"
        data-handle=""
        tabIndex={0}
        role="button"
        aria-label={`Move ${title}`}
      >
        <h2 className="board-column-title">{title}</h2>
        <span className="board-column-count">
          {cards.length}
          {limit && ` of ${limit}`}
        </span>
      </header>
      <Sortable
        className="board-column-cards"
        aria-label={title}
        isScrollable
        args={{
          canDrop: ({ source }) => {
            if (source.data.type !== "card") return false;
            return source.data.columnId === id || !limit || cards.length < limit;
          },
          getPreviewLayout: () => (isStacked ? "stacked" : "expanded"),
          // The whole selection moves, when the dragged card is part of it
          getDraggedItems: ({ element, source }) =>
            selected.has(source.data.cardId as string)
              ? Array.from(element.parentElement!.querySelectorAll<HTMLElement>("[data-selected]"))
              : [element],
          onReorder,
          onInsert,
        }}
      >
        {cards.map((card, index) => (
          <SortableItem
            key={card.id}
            className="board-column-card"
            data-selected={selected.has(card.id) ? "" : undefined}
            data={{ type: "card", columnId: id, cardId: card.id }}
            onClick={(event) => onSelect(card.id, event)}
          >
            <BoardCard card={card} index={index} count={cards.length} lists={otherLists} />
          </SortableItem>
        ))}
      </Sortable>
    </section>
  );
};
