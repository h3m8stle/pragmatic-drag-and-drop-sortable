<script setup lang="ts">
import { people, type PersonId } from "@examples/shared/data/people";

defineProps<{ person: PersonId }>();
</script>

<template>
  <span class="avatar" :style="{ background: people[person].color }" :title="people[person].name">
    {{ people[person].initials }}
  </span>
</template>
