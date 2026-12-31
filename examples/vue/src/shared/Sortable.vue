<script setup lang="ts">
import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import {
  sortableForElements,
  type SortableArgs,
  type SortablePayload,
} from "pragmatic-drag-and-drop-sortable/element";
import { sortableKeyboardForElements } from "pragmatic-drag-and-drop-sortable/keyboard";
import { itemData } from "@examples/shared/item-data";

const props = withDefaults(
  defineProps<{
    tag?: string;
    isScrollable?: boolean;
    /** Any other argument of `sortableForElements()` */
    args?: Partial<SortableArgs>;
  }>(),
  { tag: "ul", args: undefined },
);

const emit = defineEmits<{
  reorder: [payload: SortablePayload];
  insert: [payload: SortablePayload];
}>();

const listRef = useTemplateRef<HTMLElement>("listRef");
let cleanup: (() => void) | undefined;

onMounted(() => {
  const element = listRef.value!;
  cleanup = combine(
    sortableForElements({
      element,
      onReorder: (payload) => emit("reorder", payload),
      onInsert: (payload) => emit("insert", payload),
      ...props.args,
    }),
    sortableKeyboardForElements({
      element,
      canLift: ({ element: item, target }) => {
        const handle = item.querySelector("[data-handle]");
        return target === (handle ?? item);
      },
      getInitialData: ({ element: item }) => itemData.get(item)?.() ?? {},
    }),
    props.isScrollable ? autoScrollForElements({ element }) : () => {},
  );
});

onBeforeUnmount(() => cleanup?.());
</script>

<template>
  <component :is="tag" ref="listRef"><slot /></component>
</template>
