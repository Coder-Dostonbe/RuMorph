<script setup lang="ts">
// The dictionary's RU <-> UZ switch: a round glass button. The lit side is the language that is
// searched and shown first; the bright arrow points from it to the translation. A press flips the
// direction (the interface language is not touched). The caption beside it says the direction in words.
import { computed } from "vue";
import { flip, type Direction } from "../../dictionary/direction";
import { format, useI18n } from "../../i18n";

const props = defineProps<{ modelValue: Direction }>();
const emit = defineEmits<{ "update:modelValue": [dir: Direction] }>();
const m = useI18n();

const label = computed(() => (props.modelValue === "ru_uz" ? m.value.dictionary.dirRuUz : m.value.dictionary.dirUzRu));
</script>

<template>
  <div class="dir-switch" :class="modelValue">
    <button type="button" class="orb" :aria-label="format(m.dictionary.swapDirection, { now: label })"
      @click="emit('update:modelValue', flip(modelValue))">
      <span class="blob" aria-hidden="true" />
      <span class="code ru" lang="ru" aria-hidden="true">RU</span>
      <svg class="arrows" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round">
        <path class="fwd" d="M4 8.5h15M15 4.5l4 4-4 4" />
        <path class="back" d="M20 15.5H5M9 11.5l-4 4 4 4" />
      </svg>
      <span class="code uz" lang="uz" aria-hidden="true">UZ</span>
    </button>
    <div class="caption" aria-live="polite">
      <span class="caption-title">{{ m.dictionary.direction }}</span>
      <Transition name="dir-label" mode="out-in">
        <strong :key="modelValue" class="caption-value">{{ label }}</strong>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.dir-switch {
  --side: 1.2rem;
  display: inline-flex;
  align-items: center;
  gap: 0.85rem;
}

/* The glass: a tinted lens with a light from above, a faint warm bounce below and a thin cyan rim. */
.orb {
  position: relative;
  flex: none;
  width: 4.6rem;
  height: 4.6rem;
  padding: 0;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--cyan) 34%, transparent);
  background:
    radial-gradient(110% 80% at 30% 8%, rgb(255 255 255 / 24%), transparent 50%),
    radial-gradient(80% 60% at 50% 112%, color-mix(in srgb, var(--amber) 18%, transparent), transparent 62%),
    linear-gradient(160deg, color-mix(in srgb, var(--accent) 26%, transparent),
      color-mix(in srgb, var(--cyan) 10%, transparent) 55%, color-mix(in srgb, var(--surface) 70%, transparent));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 30%),
    inset 0 -10px 18px color-mix(in srgb, var(--text) 8%, transparent),
    0 8px 22px rgb(2 8 20 / 26%);
  color: var(--text);
  font: inherit;
  cursor: pointer;
  transition: transform var(--dur-1) var(--ease), border-color var(--dur-2) var(--ease);
}
/* The hover glow is its own layer, so only its opacity changes. */
.orb::after {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--cyan) 10%, transparent), 0 0 22px color-mix(in srgb, var(--cyan) 26%, transparent);
  opacity: 0;
  transition: opacity var(--dur-2) var(--ease);
  pointer-events: none;
}
.orb:hover {
  border-color: color-mix(in srgb, var(--cyan) 60%, transparent);
}
.orb:hover::after {
  opacity: 1;
}
.orb:active {
  transform: scale(0.95);
}
.orb:focus-visible {
  outline: 2px solid var(--cyan);
  outline-offset: 3px;
}

/* The small glass drop behind the language that is searched; it slides to the other side. */
.blob {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1.95rem;
  height: 1.95rem;
  margin: -0.975rem 0 0 -0.975rem;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--cyan) 55%, transparent);
  background:
    radial-gradient(90% 70% at 35% 15%, rgb(255 255 255 / 32%), transparent 60%),
    color-mix(in srgb, var(--cyan) 20%, transparent);
  box-shadow: 0 0 12px color-mix(in srgb, var(--cyan) 32%, transparent);
  transform: translateX(calc(-1 * var(--side)));
  transition: transform var(--dur-3) var(--ease-out);
}
.uz_ru .blob {
  transform: translateX(var(--side));
}

.code {
  position: absolute;
  left: 50%;
  top: 50%;
  font-size: 0.78rem;
  font-weight: var(--fw-bold);
  letter-spacing: 0.03em;
  line-height: 1;
  color: var(--muted);
  transform: translate(-50%, -50%) translateX(var(--x));
  transition: color var(--dur-2) var(--ease);
}
.code.ru {
  --x: calc(-1 * var(--side));
}
.code.uz {
  --x: var(--side);
}
.ru_uz .code.ru,
.uz_ru .code.uz {
  color: var(--text);
}

/* Two arrows; the bright one points from the searched language to the translation. Half a turn flips it. */
.arrows {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0.95rem;
  height: 0.95rem;
  margin: -0.475rem 0 0 -0.475rem;
  transition: transform var(--dur-3) var(--ease-in-out);
}
.uz_ru .arrows {
  transform: rotate(180deg);
}
.arrows .fwd {
  color: var(--cyan);
}
.arrows .back {
  opacity: 0.4;
}

.caption {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
}
.caption-title {
  font-size: var(--fs-xs);
  color: var(--muted);
}
.caption-value {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}
.dir-label-enter-active,
.dir-label-leave-active {
  transition: opacity var(--dur-1) var(--ease), transform var(--dur-1) var(--ease);
}
.dir-label-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.dir-label-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
