<script setup lang="ts">
import { getMoveActions, placeMenu, runMoveAction } from "@examples/shared/move-menu";
import { computed, useId, useTemplateRef } from "vue";

const props = defineProps<{
  label: string;
  index: number;
  count: number;
  /** Other lists that the item can be moved to */
  lists?: string[];
}>();

const id = useId();
const buttonRef = useTemplateRef<HTMLElement>("buttonRef");
const menuRef = useTemplateRef<HTMLElement>("menuRef");
const actions = computed(() => getMoveActions(props));
</script>

<template>
  <button
    ref="buttonRef"
    class="move-menu-button"
    type="button"
    :popovertarget="id"
    :aria-label="`Move ${label} to`"
    @click.stop
  >
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle v-for="x in [3, 8, 13]" :key="x" :cx="x" cy="8" r="1.5" />
    </svg>
  </button>
  <div
    :id="id"
    ref="menuRef"
    popover
    class="move-menu"
    @toggle="placeMenu(menuRef!, buttonRef!)"
    @click.stop
  >
    <button
      v-for="action in actions"
      :key="action.label"
      class="move-menu-action"
      type="button"
      @click="runMoveAction(menuRef!, action)"
    >
      {{ action.label }}
    </button>
  </div>
</template>
