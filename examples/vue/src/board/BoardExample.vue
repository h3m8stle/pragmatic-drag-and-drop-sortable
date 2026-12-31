<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { ref } from "vue";
import { reorderMany } from "pragmatic-drag-and-drop-sortable/util/reorder-many";
import type { SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import { people, type PersonId } from "@examples/shared/data/people";
import PersonAvatar from "../shared/PersonAvatar.vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";
import BoardColumn from "./BoardColumn.vue";
import { createColumns, getOtherLists, type ColumnData } from "@examples/shared/data/board";

const columns = ref(createColumns());
const team = Object.keys(people) as PersonId[];

const isStacked = ref(true);
const selected = ref(new Set<string>());
const select = (cardId: string, event: MouseEvent) => {
  const isAdding = event.ctrlKey || event.metaKey || event.shiftKey;
  const next = new Set(isAdding ? selected.value : []);
  if (isAdding && !next.delete(cardId)) next.add(cardId);
  selected.value = next;
};

const reorderCards = (column: ColumnData, { startIndexes, finishIndex }: SortablePayload) => {
  column.cards = reorderMany({ list: column.cards, startIndexes, finishIndex });
};

const moveCards = (column: ColumnData, { source, startIndexes, finishIndex }: SortablePayload) => {
  const from = columns.value.find(({ id }) => id === source.data.columnId);
  if (!from) return;
  const cards = startIndexes.map((index) => from.cards[index]);
  from.cards = from.cards.filter((card) => !cards.includes(card));
  column.cards.splice(finishIndex, 0, ...cards);
};
</script>

<template>
  <main class="board-page">
    <div class="board-intro">
      <div>
        <h1>Night Bus app</h1>
        <p class="board-sprint">
          Sprint 14, 3 to 14 February. Ctrl-click cards to move several at once.
        </p>
      </div>
      <div class="board-options">
        <label class="board-stack">
          <input v-model="isStacked" type="checkbox" />
          Stack cards while dragging
        </label>
        <div class="board-team">
          <PersonAvatar v-for="person in team" :key="person" :person="person" />
        </div>
      </div>
    </div>
    <Sortable
      class="board"
      is-scrollable
      @reorder="columns = reorder({ list: columns, ...$event })"
    >
      <SortableItem
        v-for="column in columns"
        :key="column.id"
        class="board-lane"
        :data="{ type: 'column' }"
      >
        <BoardColumn
          :column="column"
          :selected="selected"
          :is-stacked="isStacked"
          :other-lists="getOtherLists(columns, column.id)"
          @reorder="reorderCards(column, $event)"
          @insert="moveCards(column, $event)"
          @select="select"
        />
      </SortableItem>
    </Sortable>
  </main>
</template>
