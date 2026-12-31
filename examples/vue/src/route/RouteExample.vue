<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { stops as initialStops } from "@examples/shared/data/route";
import type { SortableArgs } from "pragmatic-drag-and-drop-sortable/element";
import { ref } from "vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const stops = ref(initialStops);
const isTerminal = (index: number) => index === 0 || index === stops.value.length - 1;

const args: Partial<SortableArgs> = {
  getIsPinned: ({ element }) => element.hasAttribute("data-terminal"),
};
</script>

<template>
  <main class="page-narrow">
    <h1>Line N4</h1>
    <p class="page-hint">Drag stops to change the route. The first and last stop are fixed.</p>
    <Sortable class="route" :args="args" @reorder="stops = reorder({ list: stops, ...$event })">
      <SortableItem
        v-for="(stop, index) in stops"
        :key="stop"
        class="route-stop"
        :is-locked="isTerminal(index)"
        :data-terminal="isTerminal(index) ? '' : undefined"
      >
        {{ stop }}
      </SortableItem>
    </Sortable>
  </main>
</template>
