<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { sortableForElements } from "pragmatic-drag-and-drop-sortable/element";
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import ListItem from "./ListItem.vue";

const items = ref(["Apple", "Banana", "Cherry"]);
const listRef = useTemplateRef<HTMLElement>("listRef");
let cleanup: (() => void) | undefined;

onMounted(() => {
  cleanup = sortableForElements({
    element: listRef.value!,
    onReorder: ({ startIndex, finishIndex }) => {
      items.value = reorder({ list: items.value, startIndex, finishIndex });
    },
  });
});
onBeforeUnmount(() => cleanup?.());
</script>

<template>
  <ul ref="listRef">
    <ListItem v-for="item in items" :key="item">{{ item }}</ListItem>
  </ul>
</template>
