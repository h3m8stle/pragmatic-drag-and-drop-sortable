<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { createField, fields as initialFields, kinds, type Kind } from "@examples/shared/data/form";
import type { SortableArgs, SortablePayload } from "pragmatic-drag-and-drop-sortable/element";
import { ref } from "vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const fields = ref([...initialFields]);

const addField = ({ source, finishIndex }: SortablePayload) => {
  fields.value.splice(finishIndex, 0, createField(source.data.kind as Kind));
};

// Kinds are copied to the form, and can't be sorted themselves
const kindsArgs: Partial<SortableArgs> = { canDrop: () => false };
const fieldsArgs: Partial<SortableArgs> = {
  canDrop: ({ source }) => source.data.type === "field" || source.data.type === "kind",
  getDropEffect: ({ source }) => (source.data.type === "kind" ? "copy" : "move"),
};
</script>

<template>
  <main class="page-narrow">
    <h1>Lost and found form</h1>
    <p class="page-hint">
      Drag a field type into the form. You can use each of them more than once.
    </p>
    <div class="form-editor">
      <Sortable class="form-kinds" :args="kindsArgs">
        <SortableItem
          v-for="({ name, example }, kind) in kinds"
          :key="kind"
          class="form-kind"
          :data="{ type: 'kind', kind }"
        >
          <span class="form-label">{{ name }}</span>
          <span class="form-input">{{ example }}</span>
        </SortableItem>
      </Sortable>
      <Sortable
        class="form-fields"
        :args="fieldsArgs"
        @reorder="fields = reorder({ list: fields, ...$event })"
        @insert="addField"
      >
        <SortableItem
          v-for="{ id, kind, label } in fields"
          :key="id"
          class="form-field"
          :data="{ type: 'field' }"
        >
          <span class="form-label">{{ label }}</span>
          <span class="form-input">{{ kinds[kind].example }}</span>
        </SortableItem>
      </Sortable>
    </div>
  </main>
</template>
