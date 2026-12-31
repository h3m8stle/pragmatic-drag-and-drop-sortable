<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const fps = ref<number | null>(null);
let frame = 0;

onMounted(() => {
  let count = 0;
  let since = performance.now();
  const update = (now: number) => {
    count++;
    if (now - since >= 1000) {
      fps.value = Math.round((count * 1000) / (now - since));
      count = 0;
      since = now;
    }
    frame = requestAnimationFrame(update);
  };
  frame = requestAnimationFrame(update);
});

onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <span class="fps">{{ fps ?? "–" }} fps</span>
</template>
