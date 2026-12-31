<script setup lang="ts">
import GripIcon from "./GripIcon.vue";

defineProps<{ label: string }>();
</script>

<template>
  <span class="drag-handle" data-handle role="button" tabindex="0" :aria-label="`Move ${label}`"
    ><GripIcon
  /></span>
</template>
