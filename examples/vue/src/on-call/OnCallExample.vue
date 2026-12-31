<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { drivers as initialDrivers } from "@examples/shared/data/on-call";
import { ref } from "vue";
import DragHandle from "../shared/DragHandle.vue";
import MoveMenu from "../shared/MoveMenu.vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const drivers = ref(initialDrivers);
</script>

<template>
  <main class="page-narrow">
    <h1>Who to call when a driver is sick</h1>
    <p class="page-hint">We call from the top of the list down.</p>
    <div class="on-call-scroll">
      <table class="on-call-table">
        <thead>
          <tr>
            <th><span class="on-call-hidden">Move</span></th>
            <th>Driver</th>
            <th>Depot</th>
            <th>Lines</th>
            <th class="on-call-number">Answered</th>
            <th><span class="on-call-hidden">Actions</span></th>
          </tr>
        </thead>
        <Sortable tag="tbody" @reorder="drivers = reorder({ list: drivers, ...$event })">
          <SortableItem
            v-for="(driver, index) in drivers"
            :key="driver.name"
            tag="tr"
            :aria-label="driver.name"
          >
            <td class="on-call-move"><DragHandle :label="driver.name" /></td>
            <td class="on-call-name">{{ driver.name }}</td>
            <td>{{ driver.depot }}</td>
            <td>{{ driver.lines }}</td>
            <td class="on-call-number">{{ driver.answered }}</td>
            <td class="on-call-actions">
              <MoveMenu :label="driver.name" :index="index" :count="drivers.length" />
            </td>
          </SortableItem>
        </Sortable>
      </table>
    </div>
  </main>
</template>
