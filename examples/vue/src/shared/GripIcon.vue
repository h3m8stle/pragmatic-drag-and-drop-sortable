<template>
  <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
    <circle
      v-for="i in 6"
      :key="i"
      :cx="i % 2 ? 2 : 8"
      :cy="2 + Math.floor((i - 1) / 2) * 6"
      r="1.5"
    />
  </svg>
</template>
