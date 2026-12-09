<script setup lang="ts">
// The dictionary's letter column. A small glass drop sits behind the letter of the section being
// read and slides when it changes. A mouse over the column magnifies the letters near it, like the
// sidebar; a finger can slide along it (each letter jumps at once, with a big letter in the middle
// of the screen). Letters with no words are shown but disabled.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { format, useI18n } from "../../i18n";
import { reducedMotion } from "../motion";
import { magnification } from "../nav/magnify";

const props = defineProps<{ letters: string[]; present: Set<string>; current: string | null }>();
/** `instant`: the finger is sliding, so the list must follow without a smooth scroll. */
const emit = defineEmits<{ jump: [letter: string, instant: boolean] }>();
const m = useI18n();

const nav = ref<HTMLElement | null>(null);
const buttons = new Map<string, HTMLElement>();
const sliding = ref(false);
const drop = ref<{ top: number; height: number } | null>(null);

function setButton(letter: string, el: unknown): void {
  if (el instanceof HTMLElement) buttons.set(letter, el);
  else buttons.delete(letter);
}

/** Puts the glass drop on the current letter (it is measured, since the letters share the height). */
function place(): void {
  const el = props.current ? buttons.get(props.current) : undefined;
  drop.value = el && props.present.has(props.current!) ? { top: el.offsetTop, height: el.offsetHeight } : null;
}
watch(() => [props.current, props.letters, props.present], () => void nextTick(place));

let resizer: ResizeObserver | null = null;
onMounted(() => {
  place();
  if (nav.value && typeof ResizeObserver !== "undefined") {
    resizer = new ResizeObserver(place);
    resizer.observe(nav.value);
  }
});

// Mouse magnification: each letter gets --mag (0-1) from its distance to the pointer.
const finePointer = typeof window !== "undefined" ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;
let pointerY: number | null = null;
let frame = 0;

function applyMags(): void {
  frame = 0;
  if (pointerY === null) return;
  const items = props.letters.map((l) => buttons.get(l));
  const height = items.find(Boolean)?.offsetHeight ?? 0;
  const mags = magnification(pointerY, items.map((b) => (b ? b.offsetTop + b.offsetHeight / 2 : -1e6)), height, reducedMotion.value);
  items.forEach((b, i) => b?.style.setProperty("--mag", String(mags[i] ?? 0)));
}

function clearMags(): void {
  pointerY = null;
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  buttons.forEach((b) => b.style.removeProperty("--mag"));
}

onBeforeUnmount(() => {
  resizer?.disconnect();
  clearMags();
});

// A finger sliding along the column.
function letterAt(x: number, y: number): string | null {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-letter]")?.dataset.letter ?? null;
}

function onDown(e: PointerEvent): void {
  if (e.pointerType === "mouse") return;
  sliding.value = true;
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  slideTo(e);
}

function slideTo(e: PointerEvent): void {
  const letter = letterAt(e.clientX, e.clientY);
  if (letter && letter !== props.current && props.present.has(letter)) emit("jump", letter, true);
}

function onMove(e: PointerEvent): void {
  if (sliding.value) {
    slideTo(e);
    return;
  }
  if (e.pointerType !== "mouse" || !finePointer?.matches || !nav.value) return;
  pointerY = e.clientY - nav.value.getBoundingClientRect().top;
  if (!frame) frame = requestAnimationFrame(applyMags);
}

function onUp(): void {
  sliding.value = false;
}
</script>

<template>
  <nav ref="nav" class="index" :aria-label="m.dictionary.alphabet" @pointerdown="onDown" @pointermove="onMove"
    @pointerup="onUp" @pointercancel="onUp" @pointerleave="clearMags">
    <span v-if="drop" class="drop" aria-hidden="true"
      :style="{ transform: `translateY(${drop.top}px)`, height: `${drop.height}px` }" />
    <button v-for="l in letters" :key="l" :ref="(el) => setButton(l, el)" type="button" class="letter"
      :class="{ off: !present.has(l), current: current === l }" :data-letter="l" :disabled="!present.has(l)"
      :aria-current="current === l ? 'true' : undefined" :aria-label="format(m.dictionary.jumpTo, { letter: l })"
      @click="emit('jump', l, false)">
      <span class="glyph">{{ l }}</span>
    </button>
  </nav>
  <div v-if="sliding && current" class="bubble" aria-hidden="true">{{ current }}</div>
</template>

<style scoped>
.index {
  position: sticky;
  top: 0.5rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: calc(100dvh - 9rem);
  max-height: 46rem;
  min-height: 16rem;
  padding: 0.3rem 0;
  border-radius: var(--radius-pill);
  border: 1px solid var(--card-border);
  background:
    linear-gradient(180deg, rgb(255 255 255 / 5%), transparent 30%),
    color-mix(in srgb, var(--surface) 82%, transparent);
  box-shadow: var(--card-shadow);
  touch-action: none;
  user-select: none;
}

/* The glass drop behind the current letter. */
.drop {
  position: absolute;
  top: 0;
  left: 3px;
  right: 3px;
  border-radius: var(--radius-pill);
  border: 1px solid color-mix(in srgb, var(--cyan) 55%, transparent);
  background:
    radial-gradient(90% 70% at 35% 15%, rgb(255 255 255 / 30%), transparent 60%),
    color-mix(in srgb, var(--cyan) 20%, transparent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--cyan) 30%, transparent);
  transition: transform var(--dur-3) var(--ease-out), height var(--dur-2) var(--ease);
  pointer-events: none;
}

.letter {
  position: relative;
  flex: 1 1 0;
  display: grid;
  place-items: center;
  min-height: 0;
  max-height: 1.6rem;
  min-width: 1.9rem;
  padding: 0 0.3rem;
  border: 0;
  background: none;
  color: var(--accent);
  font: inherit;
  font-size: clamp(0.6rem, 1.9dvh, 0.82rem);
  font-weight: var(--fw-bold);
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
}
/* Magnified towards the list, like a dock: only the glyph moves, so the column never changes size. */
.glyph {
  display: block;
  transform: translateX(calc(var(--mag, 0) * -0.35rem)) scale(calc(1 + var(--mag, 0) * 0.5));
  transform-origin: right center;
  transition: transform var(--dur-1) var(--ease), color var(--dur-1) var(--ease);
}
.letter:hover:not(:disabled) .glyph {
  color: var(--cyan);
}
.letter.current .glyph {
  color: var(--text);
}
.letter.off {
  color: var(--muted);
  opacity: 0.45;
  cursor: default;
}
.letter:focus-visible {
  outline: 2px solid var(--cyan);
  outline-offset: -2px;
  border-radius: var(--radius-pill);
}

.bubble {
  position: fixed;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 20;
  min-width: 4.5rem;
  padding: 0.6rem 0.9rem;
  border-radius: var(--radius);
  border: 1px solid color-mix(in srgb, var(--cyan) 50%, transparent);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  box-shadow: var(--shadow-3);
  color: var(--text);
  font-size: 2.2rem;
  font-weight: var(--fw-bold);
  text-align: center;
  pointer-events: none;
}
</style>
