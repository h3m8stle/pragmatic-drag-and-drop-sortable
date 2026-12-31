<script setup lang="ts">
import MoveMenu from "../shared/MoveMenu.vue";
import PersonAvatar from "../shared/PersonAvatar.vue";
import { labels, type CardData } from "@examples/shared/data/board";

defineProps<{ card: CardData; index: number; count: number; lists: string[] }>();
</script>

<template>
  <article class="board-card-content">
    <div class="board-card-top">
      <h3 class="board-card-title">{{ card.title }}</h3>
      <MoveMenu :label="card.title" :index="index" :count="count" :lists="lists" />
    </div>
    <div class="board-card-meta">
      <span class="board-card-label" :style="{ color: labels[card.label].color }">{{
        labels[card.label].name
      }}</span>
      <span>{{ card.id }}</span>
      <span v-if="card.due">{{ card.due }}</span>
      <PersonAvatar class="board-card-person" :person="card.person" />
    </div>
  </article>
</template>
