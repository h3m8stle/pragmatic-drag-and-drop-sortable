<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { getRows, reports as initialReports, ROW } from "@examples/shared/data/reports";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from "vue";
import type { SortableArgs } from "pragmatic-drag-and-drop-sortable/element";
import DragHandle from "../shared/DragHandle.vue";
import MoveMenu from "../shared/MoveMenu.vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const reports = shallowRef(initialReports);

const viewportRef = useTemplateRef<HTMLElement>("viewportRef");
const scrollTop = ref(0);
const height = ref(600);
// The dragged report has to stay rendered. It does no harm to keep it afterwards.
const keptId = ref<number | null>(null);

const rows = computed(() =>
  getRows(reports.value, {
    scrollTop: scrollTop.value,
    height: height.value,
    keptId: keptId.value,
  }),
);

const args: Partial<SortableArgs> = {
  virtual: {
    getCount: () => reports.value.length,
    getRect: (index) => ({
      x: 0,
      y: index * ROW,
      width: viewportRef.value!.clientWidth,
      height: ROW - 1,
    }),
    getIndex: (element) => Number(element.dataset.index),
  },
  onSort: ({ startIndex }) => (keptId.value = reports.value[startIndex].id),
};

const observer = new ResizeObserver(([entry]) => (height.value = entry.contentRect.height));
let cleanup: (() => void) | undefined;
onMounted(() => {
  observer.observe(viewportRef.value!);
  cleanup = autoScrollForElements({ element: viewportRef.value! });
});
onBeforeUnmount(() => {
  observer.disconnect();
  cleanup?.();
});
</script>

<template>
  <main class="page-narrow reports-page">
    <h1>Repairs to do</h1>
    <p class="page-hint">
      {{ reports.length.toLocaleString("en") }} reports, the most urgent first. Only the visible
      ones are in the page.
    </p>
    <div
      ref="viewportRef"
      class="reports-viewport"
      @scroll.passive="scrollTop = viewportRef!.scrollTop"
    >
      <Sortable
        class="reports"
        :style="{ height: `${reports.length * ROW}px` }"
        :args="args"
        @reorder="reports = reorder({ list: reports, ...$event })"
      >
        <SortableItem
          v-for="{ id, index, problem, place } in rows"
          :key="id"
          class="reports-report"
          :aria-label="`${problem}, ${place}`"
          :data-index="index"
          :style="{ top: `${index * ROW}px` }"
        >
          <DragHandle :label="`report ${id}`" />
          <span class="reports-problem">{{ problem }}</span>
          <span class="reports-place">{{ place }}</span>
          <span class="reports-id">{{ id }}</span>
          <MoveMenu :label="`report ${id}`" :index="index" :count="reports.length" />
        </SortableItem>
      </Sortable>
    </div>
  </main>
</template>
