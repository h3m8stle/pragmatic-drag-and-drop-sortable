import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { createColumns, getOtherLists, type CardData } from "@examples/shared/data/board";
import { people, type PersonId } from "@examples/shared/data/people";
import type { SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";
import { useState, type MouseEvent } from "react";
import { PersonAvatar } from "../shared/PersonAvatar";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";
import { BoardColumn } from "./BoardColumn";

const team = Object.keys(people) as PersonId[];

export const BoardExample = () => {
  const [columns, setColumns] = useState(createColumns);
  const [isStacked, setIsStacked] = useState(true);
  const [selected, setSelected] = useState(new Set<string>());

  const select = (cardId: string, event: MouseEvent) => {
    const isAdding = event.ctrlKey || event.metaKey || event.shiftKey;
    const next = new Set(isAdding ? selected : []);
    if (isAdding && !next.delete(cardId)) next.add(cardId);
    setSelected(next);
  };

  const updateCards = (update: (cards: CardData[], columnId: string) => CardData[]) =>
    setColumns(columns.map((column) => ({ ...column, cards: update(column.cards, column.id) })));

  const reorderCards = (columnId: string, { startIndexes, finishIndex }: SortablePayload) =>
    updateCards((list, id) =>
      id === columnId ? reorderMany({ list, startIndexes, finishIndex }) : list,
    );

  const moveCards = (columnId: string, { source, startIndexes, finishIndex }: SortablePayload) => {
    const from = columns.find(({ id }) => id === source.data.columnId);
    if (!from) return;
    const moved = startIndexes.map((index) => from.cards[index]);
    updateCards((list, id) => {
      if (id === columnId) return list.toSpliced(finishIndex, 0, ...moved);
      return id === from.id ? list.filter((card) => !moved.includes(card)) : list;
    });
  };

  return (
    <main className="board-page">
      <div className="board-intro">
        <div>
          <h1>Night Bus app</h1>
          <p className="board-sprint">
            Sprint 14, 3 to 14 February. Ctrl-click cards to move several at once.
          </p>
        </div>
        <div className="board-options">
          <label className="board-stack">
            <input
              type="checkbox"
              checked={isStacked}
              onChange={(event) => setIsStacked(event.target.checked)}
            />
            Stack cards while dragging
          </label>
          <div className="board-team">
            {team.map((person) => (
              <PersonAvatar key={person} person={person} />
            ))}
          </div>
        </div>
      </div>
      <Sortable
        className="board"
        isScrollable
        args={{
          onReorder: ({ startIndex, finishIndex }) =>
            setColumns(reorder({ list: columns, startIndex, finishIndex })),
        }}
      >
        {columns.map((column) => (
          <SortableItem key={column.id} className="board-lane" data={{ type: "column" }} hasHandle>
            <BoardColumn
              column={column}
              selected={selected}
              isStacked={isStacked}
              otherLists={getOtherLists(columns, column.id)}
              onReorder={(payload) => reorderCards(column.id, payload)}
              onInsert={(payload) => moveCards(column.id, payload)}
              onSelect={select}
            />
          </SortableItem>
        ))}
      </Sortable>
    </main>
  );
};
