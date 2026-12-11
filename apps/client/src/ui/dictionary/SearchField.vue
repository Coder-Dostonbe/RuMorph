<script setup lang="ts">
// The dictionary's search box: a magnifier, the query, and a clear button once something is typed.
// Escape clears it too. Focus brings a soft cyan glow. The search itself stays with the page.
import { ref } from "vue";
import { useI18n } from "../../i18n";

const model = defineModel<string>({ required: true });
defineProps<{ placeholder: string; label: string; lang?: string }>();
const m = useI18n();
const input = ref<HTMLInputElement | null>(null);

function clear(): void {
  model.value = "";
  input.value?.focus();
}

function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape" && model.value) {
    e.preventDefault();
    e.stopPropagation();
    clear();
  }
}
</script>

<template>
  <div class="search-field" :class="{ filled: model !== '' }">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round">
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </svg>
    <input ref="input" v-model="model" class="field" type="search" autocomplete="off" spellcheck="false" maxlength="60"
      enterkeyhint="search" :lang="lang" :placeholder="placeholder" :aria-label="label" @keydown="onKey" />
    <Transition name="clear">
      <button v-if="model !== ''" type="button" class="clear" :aria-label="m.dictionary.clearSearch" @click="clear">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"
          stroke-linecap="round">
          <path d="M7 7l10 10M17 7 7 17" />
        </svg>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.search-field {
  position: relative;
  display: flex;
  align-items: center;
  min-height: var(--target);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: color-mix(in srgb, var(--surface-2) 70%, transparent);
  transition: border-color var(--dur-2) var(--ease), background var(--dur-2) var(--ease);
}
/* The focus glow is its own layer, so only its opacity animates. */
.search-field::after {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--cyan) 16%, transparent), 0 0 18px color-mix(in srgb, var(--accent) 22%, transparent);
  opacity: 0;
  transition: opacity var(--dur-2) var(--ease);
  pointer-events: none;
}
.search-field:hover {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border-strong));
}
.search-field:focus-within {
  border-color: var(--cyan);
  background: var(--surface);
}
.search-field:focus-within::after {
  opacity: 1;
}
.icon {
  flex: none;
  width: 1.1rem;
  height: 1.1rem;
  margin-left: 0.85rem;
  color: var(--muted);
  transition: color var(--dur-2) var(--ease);
}
.search-field:focus-within .icon,
.filled .icon {
  color: var(--cyan);
}
.field {
  flex: 1;
  min-width: 0;
  align-self: stretch;
  padding: 0 0.7rem;
  border: 0;
  background: none;
  color: var(--text);
  font: inherit;
  outline: none;
}
/* On a narrow screen a long hint ends in an ellipsis instead of being cut mid-word. */
.field::placeholder {
  color: var(--muted);
  opacity: 0.85;
  text-overflow: ellipsis;
}
.field:placeholder-shown {
  text-overflow: ellipsis;
}
.field::-webkit-search-cancel-button {
  appearance: none;
}
.clear {
  flex: none;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin-right: 0.35rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--muted) 16%, transparent);
  color: var(--text);
  cursor: pointer;
  transition: background var(--dur-1) var(--ease), transform var(--dur-1) var(--ease);
}
.clear:hover {
  background: color-mix(in srgb, var(--cyan) 26%, transparent);
}
.clear:active {
  transform: scale(0.9);
}
.clear svg {
  width: 0.85rem;
  height: 0.85rem;
}
.clear-enter-active,
.clear-leave-active {
  transition: opacity var(--dur-1) var(--ease), transform var(--dur-1) var(--ease);
}
.clear-enter-from,
.clear-leave-to {
  opacity: 0;
  transform: scale(0.7);
}
@media (pointer: coarse) {
  .clear {
    width: var(--target);
    height: var(--target);
    margin-right: 0;
    background: none;
  }
}
</style>
