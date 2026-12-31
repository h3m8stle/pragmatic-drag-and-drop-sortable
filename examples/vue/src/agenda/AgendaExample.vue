<script setup lang="ts">
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { getSchedule, topics as initialTopics } from "@examples/shared/data/agenda";
import { computed, ref } from "vue";
import DragHandle from "../shared/DragHandle.vue";
import MoveMenu from "../shared/MoveMenu.vue";
import PersonAvatar from "../shared/PersonAvatar.vue";
import Sortable from "../shared/Sortable.vue";
import SortableItem from "../shared/SortableItem.vue";

const topics = ref(initialTopics);
const agenda = computed(() => getSchedule(topics.value));
</script>

<template>
  <main class="agenda-page">
    <h1>Weekly planning</h1>
    <p class="agenda-when">
      Tuesday, {{ agenda.startsAt }} to {{ agenda.endsAt }}. Drag a topic, and the times follow.
    </p>
    <Sortable class="agenda" @reorder="topics = reorder({ list: topics, ...$event })">
      <SortableItem
        v-for="(topic, index) in agenda.schedule"
        :key="topic.id"
        class="agenda-topic"
        :aria-label="topic.title"
      >
        <DragHandle class="agenda-handle" :label="topic.title" />
        <time class="agenda-time">{{ topic.startsAt }}</time>
        <div class="agenda-body">
          <h2 class="agenda-title">{{ topic.title }}</h2>
          <p v-if="topic.notes" class="agenda-notes">{{ topic.notes }}</p>
        </div>
        <span class="agenda-minutes">{{ topic.minutes }} min</span>
        <PersonAvatar :person="topic.person" />
        <MoveMenu :label="topic.title" :index="index" :count="topics.length" />
      </SortableItem>
    </Sortable>
  </main>
</template>
