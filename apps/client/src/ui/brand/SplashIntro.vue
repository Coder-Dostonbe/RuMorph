<script setup lang="ts">
// The KALIT launch: the FLOW emblem rises into focus while two ribbons sweep around it, the five
// bars of the sound wave under the name speak once, then the whole layer lifts away into the app.
// About 1.5 s, once per launch (a reload in the same session skips it). Under reduced motion the
// emblem and name show still for a moment and fade. The layer covers the app while it starts but
// never blocks it: the app mounts and loads underneath.
import { onMounted, ref } from "vue";
import { useI18n } from "../../i18n";
import { reducedMotion } from "../motion";

const m = useI18n();
const KEY = "kalit.intro-shown";
const seen = (() => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
})();
const visible = ref(!seen);

onMounted(() => {
  if (!visible.value) return;
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    /* private mode: the intro just shows again next time */
  }
  window.setTimeout(() => (visible.value = false), reducedMotion.value ? 450 : 1500);
});
</script>

<template>
  <Transition name="intro">
    <div v-if="visible" class="intro" :class="{ still: reducedMotion }" role="presentation" aria-hidden="true">
      <div class="stage">
        <svg class="ribbons" viewBox="0 0 200 200">
          <defs>
            <linearGradient id="intro-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#2f6bff" />
              <stop offset="0.5" stop-color="#7a5cff" />
              <stop offset="1" stop-color="#d45bd6" />
            </linearGradient>
            <linearGradient id="intro-b" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#ffa03c" />
              <stop offset="1" stop-color="#ff7a2a" stop-opacity="0.2" />
            </linearGradient>
          </defs>
          <path class="r1" pathLength="1" d="M 30 132 C 18 72, 82 22, 138 40 S 192 112, 158 150" stroke="url(#intro-a)" />
          <path class="r2" pathLength="1" d="M 172 70 C 186 128, 122 182, 66 164" stroke="url(#intro-b)" />
        </svg>
        <img class="emblem" src="/brand/kalit.png" alt="" width="128" height="128" />
      </div>
      <div class="name">{{ m.app.name }}</div>
      <div class="wave">
        <span v-for="i in 5" :key="i" :style="{ '--k': i }" />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.intro {
  position: fixed;
  inset: 0;
  z-index: 500;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.9rem;
  /* The theme's own background, so the app it opens into is the same colour. */
  background:
    radial-gradient(60% 50% at 50% 42%, var(--ribbon-blue), transparent 70%),
    radial-gradient(40% 35% at 62% 60%, var(--ribbon-violet), transparent 70%),
    var(--bg);
  color: var(--text);
}
.stage {
  position: relative;
  width: 200px;
  height: 200px;
  display: grid;
  place-items: center;
}
.emblem {
  width: 128px;
  height: 128px;
  border-radius: 30px;
  filter: drop-shadow(0 14px 34px rgb(47 107 255 / 45%));
  animation: emblem-in 700ms var(--ease-out) both;
}
@keyframes emblem-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.86);
    filter: blur(6px) drop-shadow(0 14px 34px rgb(47 107 255 / 0%));
  }
}
.ribbons {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.ribbons path {
  fill: none;
  stroke-width: 3.2;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0.9;
}
.r1 {
  animation: draw 900ms 150ms var(--ease-in-out) forwards, fade 500ms 950ms var(--ease) forwards;
}
.r2 {
  animation: draw 800ms 320ms var(--ease-in-out) forwards, fade 500ms 1000ms var(--ease) forwards;
}
@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes fade {
  to {
    opacity: 0.18;
  }
}
.name {
  font-size: 1.5rem;
  font-weight: var(--fw-bold);
  letter-spacing: 0.32em;
  padding-left: 0.32em;
  animation: name-in 600ms 380ms var(--ease-out) both;
}
@keyframes name-in {
  from {
    opacity: 0;
    letter-spacing: 0.6em;
  }
}
/* The emblem's sound wave, spoken once: each bar rises and settles a little after the last. */
.wave {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 22px;
}
.wave span {
  width: 4px;
  height: calc(8px + (3 - max(var(--k) - 3, 3 - var(--k))) * 5px);
  border-radius: 2px;
  background: linear-gradient(180deg, var(--cyan), var(--accent));
  box-shadow: 0 0 8px color-mix(in srgb, var(--cyan) 50%, transparent);
  transform: scaleY(0.25);
  opacity: 0;
  animation: speak 640ms calc(560ms + var(--k) * 60ms) var(--ease-in-out) forwards;
}
@keyframes speak {
  0% {
    opacity: 0;
    transform: scaleY(0.25);
  }
  45% {
    opacity: 1;
    transform: scaleY(1.25);
  }
  100% {
    opacity: 1;
    transform: scaleY(1);
  }
}

/* Leaving: the layer fades and lifts a touch, the app is already there underneath. */
.intro-leave-active {
  transition: opacity 380ms var(--ease), transform 380ms var(--ease);
}
.intro-leave-to {
  opacity: 0;
  transform: scale(1.03);
}

/* Reduced motion: everything in place, only the fade out. */
.still .emblem,
.still .name,
.still .ribbons path,
.still .wave span {
  animation: none;
}
.still .ribbons path {
  stroke-dashoffset: 0;
  opacity: 0.18;
}
.still .wave span {
  opacity: 1;
  transform: none;
}
</style>
