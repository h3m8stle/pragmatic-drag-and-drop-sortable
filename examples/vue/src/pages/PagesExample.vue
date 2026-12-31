<script setup lang="ts">
import {
  getBranch,
  INDENT,
  movePages,
  pages as initialPages,
  updatePreviews,
} from "@examples/shared/data/pages";
import type { SortableArgs } from "pragmatic-drag-and-drop-sortable/element";
import { ref } from "vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const pages = ref(initialPages);

const args: Partial<SortableArgs> = {
  // Pages below the dragged page move along
  getDraggedItems: ({ element }) => getBranch(pages.value, element),
  onSort: (payload) => updatePreviews(pages.value, payload),
  // Not `onReorder`, the depth can change without moving up or down
  onSettle: (payload) => (pages.value = movePages(pages.value, payload)),
};
</script>

<template>
  <main class="page-narrow">
    <h1>Driver handbook</h1>
    <p class="page-hint">
      Drag a page up or down to move it, and to the side to put it inside of another page.
    </p>
    <Sortable class="pages" :args="args">
      <SortableItem
        v-for="{ title, depth } in pages"
        :key="title"
        class="pages-item"
        :style="{ '--depth': depth, '--indent': `${INDENT}px` }"
      >
        <div class="pages-row" :class="{ 'pages-row--top': depth === 0 }">{{ title }}</div>
      </SortableItem>
    </Sortable>
  </main>
</template>
