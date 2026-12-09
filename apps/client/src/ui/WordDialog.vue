<script setup lang="ts">
// A word opened from a list: a window over the page (the same on Windows and Android).
// Closes with its button, the Escape key or a click outside it.
import { onBeforeUnmount, onMounted, ref } from "vue";

const emit = defineEmits<{ close: [] }>();
const box = ref<HTMLElement | null>(null);

function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") emit("close");
}

onMounted(() => {
  document.addEventListener("keydown", onKey);
  document.body.style.overflow = "hidden";
  box.value?.focus();
});
onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
});
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @click.self="emit('close')">
      <div ref="box" class="dialog" role="dialog" aria-modal="true" tabindex="-1">
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: max(4vh, var(--status-h, 0px)) 1rem max(4vh, var(--nav-inset, 0px));
  background: var(--scrim);
  overflow-y: auto;
  animation: scrim-in var(--dur-2) var(--ease);
}
.dialog {
  width: min(820px, 100%);
  outline: none;
  /* Opens rising a little out of the page; short, and only opacity and transform change. */
  animation: dialog-in var(--dur-3) var(--ease-out);
}
@keyframes scrim-in {
  from {
    opacity: 0;
  }
}
@keyframes dialog-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.98);
  }
}
/* Cards are a little translucent on the page; over other content the window must be solid to read. */
.dialog :deep(.card) {
  background: linear-gradient(180deg, rgb(255 255 255 / 3%), transparent 42%), var(--surface);
  box-shadow: var(--shadow-3);
}
@media (max-width: 600px) {
  .backdrop {
    /* Full screen on a phone, but below the status bar and above the gesture bar. */
    padding: var(--status-h, 0px) 0 0;
    align-items: stretch;
  }
  .dialog {
    min-height: 100%;
  }
  .dialog :deep(.card) {
    min-height: 100%;
    border-radius: 0;
    padding-bottom: calc(1rem + var(--nav-inset, 0px));
  }
}
</style>
