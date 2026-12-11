<script setup lang="ts">
// The app's message line (app/toast.ts): a small card that rises from the bottom edge, above the
// phone's bottom bar, and leaves by itself. Read out politely by screen readers.
import { hideToast, toast } from "../../app/toast";
import { useI18n } from "../../i18n";
import AppIcon from "../AppIcon.vue";

const m = useI18n();
</script>

<template>
  <div class="toast-host" role="status" aria-live="polite">
    <Transition name="toast">
      <div v-if="toast" :key="toast.id" class="toast" :class="toast.tone">
        <span class="dot" aria-hidden="true" />
        <span class="text">{{ toast.text }}</span>
        <button type="button" class="close" :aria-label="m.analyze.close" @click="hideToast">
          <AppIcon name="close" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: 50%;
  bottom: calc(1.25rem + var(--toast-offset, 0px));
  z-index: 300;
  width: min(92vw, 30rem);
  transform: translateX(-50%);
  pointer-events: none;
}
.toast {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.65rem 0.5rem 0.65rem 0.95rem;
  border-radius: var(--radius);
  border: 1px solid var(--card-border);
  background: var(--surface-3);
  color: var(--text);
  box-shadow: var(--shadow-3);
  font-size: var(--fs-sm);
  pointer-events: auto;
}
.dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
}
.ok .dot { background: var(--ok); }
.warn .dot { background: var(--warn); }
.err .dot { background: var(--err); }
.text {
  flex: 1;
  min-width: 0;
}
.close {
  flex: none;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}
.close:hover {
  background: var(--surface-2);
  color: var(--text);
}
.close :deep(.icon) {
  width: 1rem;
  height: 1rem;
}
.toast-enter-active {
  transition: opacity var(--dur-2) var(--ease), transform var(--dur-3) var(--ease-out);
}
.toast-leave-active {
  transition: opacity var(--dur-2) var(--ease), transform var(--dur-2) var(--ease);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}
</style>
