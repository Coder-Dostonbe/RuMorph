<script setup lang="ts">
// A small sheet over the page: from the bottom edge in the compact layout, a centred dialog
// otherwise. Closes with its button, Escape or a tap outside; focus returns where it was.
import { onBeforeUnmount, onMounted, ref } from "vue";
import { compact } from "../../app/platform";
import { useI18n } from "../../i18n";
import AppIcon from "../AppIcon.vue";

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();
const m = useI18n();
const box = ref<HTMLElement | null>(null);
const titleId = `sheet-${Math.random().toString(36).slice(2, 9)}`;
let returnTo: HTMLElement | null = null;

function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") emit("close");
}

onMounted(() => {
  returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  document.addEventListener("keydown", onKey);
  box.value?.focus();
});
onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKey);
  returnTo?.focus();
});
</script>

<template>
  <Teleport to="body">
    <Transition appear name="sheet">
      <div class="backdrop" :class="{ compact }" @click.self="emit('close')">
        <div ref="box" class="sheet" role="dialog" aria-modal="true" :aria-labelledby="titleId" tabindex="-1">
          <header class="head">
            <h2 :id="titleId">{{ title }}</h2>
            <button type="button" class="btn quiet close" :aria-label="m.common.close" @click="emit('close')">
              <AppIcon name="close" />
            </button>
          </header>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 110;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-4);
  background: var(--scrim);
}
.sheet {
  width: min(460px, 100%);
  max-height: 80vh;
  overflow-y: auto;
  padding: var(--sp-4) var(--sp-5) var(--sp-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-3);
  outline: none;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  margin-bottom: var(--sp-3);
}
.head h2 {
  margin: 0;
}
.close {
  flex: none;
  width: var(--target);
  padding: 0;
  color: var(--muted);
}

.compact {
  align-items: flex-end;
  padding: var(--status-h, 0px) 0 0;
}
.compact .sheet {
  width: 100%;
  max-height: 85%;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  border-bottom: none;
  padding-bottom: calc(var(--sp-5) + var(--nav-inset, 0px));
}
.compact .sheet::before {
  content: "";
  display: block;
  width: 2.5rem;
  height: 4px;
  margin: 0 auto var(--sp-3);
  border-radius: var(--radius-pill);
  background: var(--border-strong);
}

.sheet-enter-active {
  transition: opacity var(--dur-2) var(--ease);
}
.sheet-enter-active .sheet {
  transition: transform var(--dur-3) var(--ease-out), opacity var(--dur-2) var(--ease);
}
.sheet-enter-from {
  opacity: 0;
}
.sheet-enter-from .sheet {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}
.sheet-enter-from.compact .sheet {
  transform: translateY(40%);
}
</style>
