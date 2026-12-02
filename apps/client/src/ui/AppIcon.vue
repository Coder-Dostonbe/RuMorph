<script setup lang="ts">
// Line icons drawn on a 24 × 24 grid; colour follows the text colour.
import type { IconName } from "../app/nav";

defineProps<{ name: IconName }>();
</script>

<template>
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round">
    <template v-if="name === 'home'">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9v11h13V9" />
      <path d="M10 20v-6h4v6" />
    </template>
    <template v-else-if="name === 'collapse' || name === 'expand'">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M9 4.5v15" />
      <path :d="name === 'collapse' ? 'm15.5 9.5-2.5 2.5 2.5 2.5' : 'm13 9.5 2.5 2.5-2.5 2.5'" />
    </template>
    <template v-else-if="name === 'flame'">
      <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.4-5.3 3.6-7.6.4 1.6 1.3 2.7 2.4 3.2-.2-2.8.8-5.6 3-7.4.2 3 1.6 4.6 2.9 6.4 1 1.4 1.6 2.9 1.6 4.8 0 3.9-2.9 6.8-7 6.8z" />
      <path d="M12 21c-1.6 0-2.8-1.1-2.8-2.7 0-1.5 1.1-2.4 1.8-3.4.9 1.2 2.2 1.6 2.9 2.9.3.5.4.9.4 1.4 0 1-1 1.8-2.3 1.8z" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="M6 6l12 12M18 6 6 18" />
    </template>
    <template v-else-if="name === 'shield'">
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z" />
      <path d="m9 12 2 2 4-4" />
    </template>
    <template v-else-if="name === 'search'">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </template>
    <template v-else-if="name === 'book'">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
      <path d="M8 7h8M8 11h6" />
    </template>
    <template v-else-if="name === 'cards'">
      <rect x="3" y="6" width="14" height="15" rx="2" />
      <path d="M7 3h12a2 2 0 0 1 2 2v13" />
    </template>
    <template v-else-if="name === 'grammar'">
      <path d="M4 20 9.5 4h1L16 20" />
      <path d="M6.2 14h7.6" />
      <path d="M17 9h4M19 7v4" />
    </template>
    <template v-else-if="name === 'tests'">
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="m8 9 1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H17M14.5 15.5H17" />
    </template>
    <template v-else-if="name === 'spell'">
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
      <path d="M14 20h6" />
    </template>
    <template v-else-if="name === 'reading'">
      <path d="M2.5 5.5C5 4.5 8.5 4.5 12 6.5c3.5-2 7-2 9.5-1V19c-2.5-1-6-1-9.5 1-3.5-2-7-2-9.5-1z" />
      <path d="M12 6.5V20" />
    </template>
    <template v-else-if="name === 'calendar'">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </template>
    <template v-else-if="name === 'grid'">
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </template>
    <template v-else-if="name === 'user'">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </template>
    <template v-else-if="name === 'settings'">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </template>
    <template v-else>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </template>
  </svg>
</template>

<style scoped>
.icon {
  width: 1.25rem;
  height: 1.25rem;
  flex: none;
}
</style>
