<script setup lang="ts">
import { files, flatten, moveEntries, updatePreviews } from "@examples/shared/data/files";
import { getBranch, INDENT } from "@examples/shared/data/pages";
import type { SortableArgs } from "pragmatic-drag-and-drop-sortable/element";
import { computed, shallowRef } from "vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

// Nested, and only flat to show it
const entries = shallowRef(files);
const rows = computed(() => flatten(entries.value));

const args: Partial<SortableArgs> = {
  // Everything in a folder moves along
  getDraggedItems: ({ element }) => getBranch(rows.value, element),
  onSort: (payload) => updatePreviews(rows.value, payload),
  // Not `onReorder`, the depth can change without moving up or down
  onSettle: (payload) => (entries.value = moveEntries(rows.value, payload)),
};
</script>

<template>
  <main class="page-narrow">
    <h1>Shared files</h1>
    <p class="page-hint">
      Drag to move a file or a folder, and to the side to put it in the folder above it. Files can't
      contain anything.
    </p>
    <Sortable class="files" :args="args">
      <SortableItem
        v-for="{ entry, depth } in rows"
        :key="entry.name"
        class="files-item"
        :style="{ '--depth': depth, '--indent': `${INDENT}px` }"
      >
        <div class="files-row" :class="{ 'files-row--folder': entry.children }">
          {{ entry.name }}
        </div>
      </SortableItem>
    </Sortable>
  </main>
</template>
