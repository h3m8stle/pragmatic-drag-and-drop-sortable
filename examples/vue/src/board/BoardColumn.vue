<script setup lang="ts">
import type { SortableArgs, SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";
import BoardCard from "./BoardCard.vue";
import type { ColumnData } from "@examples/shared/data/board";

const props = defineProps<{
  column: ColumnData;
  selected: Set<string>;
  isStacked: boolean;
  otherLists: string[];
}>();
defineEmits<{
  reorder: [payload: SortablePayload];
  insert: [payload: SortablePayload];
  select: [cardId: string, event: MouseEvent];
}>();

const args: Partial<SortableArgs> = {
  canDrop: ({ source }) => {
    if (source.data.type !== "card") return false;
    const { id, limit, cards } = props.column;
    return source.data.columnId === id || !limit || cards.length < limit;
  },
  getPreviewLayout: () => (props.isStacked ? "stacked" : "expanded"),
  // The whole selection moves, when the dragged card is part of it
  getDraggedItems: ({ element, source }) =>
    props.selected.has(source.data.cardId as string)
      ? Array.from(element.parentElement!.querySelectorAll<HTMLElement>("[data-selected]"))
      : [element],
};
</script>

<template>
  <section class="board-column" :aria-label="column.title">
    <header
      class="board-column-header"
      data-handle
      tabindex="0"
      role="button"
      :aria-label="`Move ${column.title}`"
    >
      <h2 class="board-column-title">{{ column.title }}</h2>
      <span class="board-column-count"
        >{{ column.cards.length
        }}<template v-if="column.limit"> of {{ column.limit }}</template></span
      >
    </header>
    <Sortable
      class="board-column-cards"
      :aria-label="column.title"
      is-scrollable
      :args="args"
      @reorder="$emit('reorder', $event)"
      @insert="$emit('insert', $event)"
    >
      <SortableItem
        v-for="(card, index) in column.cards"
        :key="card.id"
        class="board-column-card"
        :data-selected="selected.has(card.id) ? '' : undefined"
        :data="{ type: 'card', columnId: column.id, cardId: card.id }"
        @click="$emit('select', card.id, $event)"
      >
        <BoardCard :card="card" :index="index" :count="column.cards.length" :lists="otherLists" />
      </SortableItem>
    </Sortable>
  </section>
</template>
