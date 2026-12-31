<script setup lang="ts">
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import { itemData } from "@examples/shared/item-data";

const props = withDefaults(
  defineProps<{ tag?: string; data?: Record<string, unknown>; isLocked?: boolean }>(),
  { tag: "li", data: undefined },
);

const itemRef = useTemplateRef<HTMLElement>("itemRef");
const isFocusable = ref(false);
let cleanup: (() => void) | undefined;

onMounted(() => {
  const element = itemRef.value!;
  const dragHandle = element.querySelector("[data-handle]");
  const getInitialData = () => ({ ...props.data });
  isFocusable.value = !dragHandle && !props.isLocked;
  itemData.set(element, getInitialData);
  cleanup = draggable({
    element,
    dragHandle: dragHandle ?? undefined,
    canDrag: () => !props.isLocked,
    getInitialData,
  });
});

onBeforeUnmount(() => cleanup?.());
</script>

<template>
  <component :is="tag" ref="itemRef" :tabindex="isFocusable ? 0 : undefined"><slot /></component>
</template>
