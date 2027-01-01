<script setup lang="ts">
import { autoScrollWindowForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import AgendaExample from "./agenda/AgendaExample.vue";
import BoardExample from "./board/BoardExample.vue";
import FilesExample from "./files/FilesExample.vue";
import FormExample from "./form/FormExample.vue";
import OnCallExample from "./on-call/OnCallExample.vue";
import PagesExample from "./pages/PagesExample.vue";
import PaletteExample from "./palette/PaletteExample.vue";
import ReportsExample from "./reports/ReportsExample.vue";
import RouteExample from "./route/RouteExample.vue";
import FpsCounter from "./shared/FpsCounter.vue";

const examples = {
  board: { name: "Board", component: BoardExample },
  agenda: { name: "Agenda", component: AgendaExample },
  palette: { name: "Palette", component: PaletteExample },
  route: { name: "Route", component: RouteExample },
  form: { name: "Form", component: FormExample },
  "on-call": { name: "On call", component: OnCallExample },
  pages: { name: "Pages", component: PagesExample },
  files: { name: "Files", component: FilesExample },
  reports: { name: "Reports", component: ReportsExample },
};
type ExampleId = keyof typeof examples;

const readHash = (): ExampleId => {
  const id = location.hash.slice(1);
  return id in examples ? (id as ExampleId) : "board";
};

const current = ref(readHash());
const component = computed(() => examples[current.value].component);
const onHashChange = () => (current.value = readHash());

let cleanup: (() => void) | undefined;
onMounted(() => {
  window.addEventListener("hashchange", onHashChange);
  cleanup = autoScrollWindowForElements();
});
onBeforeUnmount(() => {
  window.removeEventListener("hashchange", onHashChange);
  cleanup?.();
});
</script>

<template>
  <div class="app">
    <header class="app-bar">
      <nav class="app-tabs" aria-label="Examples">
        <a
          v-for="(example, id) in examples"
          :key="id"
          :href="`#${id}`"
          class="app-tab"
          :aria-current="id === current ? 'page' : undefined"
        >
          {{ example.name }}
        </a>
      </nav>
      <FpsCounter />
    </header>
    <component :is="component" />
  </div>
</template>
