<script setup lang="ts">
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";

const itemRef = useTemplateRef<HTMLElement>("itemRef");
let cleanup: (() => void) | undefined;

onMounted(() => {
  cleanup = draggable({ element: itemRef.value! });
});
onBeforeUnmount(() => cleanup?.());
</script>

<template>
  <li ref="itemRef"><slot /></li>
</template>
