<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { columnOptions, paints as initialPaints } from "@examples/shared/data/palette";
import { ref } from "vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const paints = ref(initialPaints);
const columns = ref(5);
</script>

<template>
  <main class="palette-page">
    <div class="palette-intro">
      <div>
        <h1>Paint for the workshop</h1>
        <p class="palette-hint">Drag colours next to each other to compare them.</p>
      </div>
      <fieldset class="palette-sizes">
        <legend class="palette-legend">Columns</legend>
        <label v-for="size in columnOptions" :key="size" class="palette-size">
          <input v-model="columns" type="radio" name="columns" :value="size" />
          {{ size }}
        </label>
      </fieldset>
    </div>
    <Sortable
      class="palette"
      :style="{ '--columns': columns }"
      @reorder="paints = reorder({ list: paints, ...$event })"
    >
      <SortableItem v-for="paint in paints" :key="paint.name" class="palette-paint">
        <div class="palette-color" :style="{ background: paint.color }" />
        <h2 class="palette-name">{{ paint.name }}</h2>
      </SortableItem>
    </Sortable>
  </main>
</template>
