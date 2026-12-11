<script setup lang="ts">
// The greeting at the top of the home page: by name when signed in to an account, the date, a
// short line from a fixed set (one per day) and, on wider screens, the logo with the slogan.
import { computed } from "vue";
import { format, longDate, useI18n } from "../../i18n";
import { useSession } from "../../stores/session";

defineProps<{ summary?: string }>();
const m = useI18n();
const session = useSession();
const now = new Date();

const greeting = computed(() => {
  const g = m.value.home.greeting;
  const h = now.getHours();
  const word = h >= 5 && h < 11 ? g.morning : h >= 11 && h < 17 ? g.day : h >= 17 && h < 22 ? g.evening : m.value.home.title;
  const name = session.user?.display_name?.trim();
  return name ? format(m.value.home.greetingName, { greeting: word, name }) : word;
});

const dayNumber = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
const motivation = computed(() => m.value.home.motivation[dayNumber % m.value.home.motivation.length]);
</script>

<template>
  <header class="welcome">
    <!-- Two FLOW ribbons cross the card behind the text, as on the emblem. -->
    <svg class="ribbons" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="welcome-cool" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#2f6bff" stop-opacity="0" />
          <stop offset="0.55" stop-color="#2f6bff" />
          <stop offset="1" stop-color="#7a5cff" />
        </linearGradient>
        <linearGradient id="welcome-warm" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#d45bd6" stop-opacity="0" />
          <stop offset="0.6" stop-color="#d45bd6" />
          <stop offset="1" stop-color="#ffa03c" />
        </linearGradient>
      </defs>
      <path class="ribbon cool" d="M-20 170 C 160 60, 300 210, 460 90 S 620 30, 640 20" />
      <path class="ribbon warm" d="M-20 200 C 180 120, 320 230, 480 130 S 610 80, 640 70" />
    </svg>
    <div class="text">
      <p class="date">{{ longDate(now) }}</p>
      <h1>{{ greeting }}</h1>
      <p class="motivation">{{ motivation }}</p>
      <p v-if="summary" class="summary">{{ summary }}</p>
    </div>
    <div class="brand">
      <img src="/brand/kalit.png" alt="" class="logo" />
      <span class="slogan">{{ m.app.slogan }}</span>
    </div>
  </header>
</template>

<style scoped>
.welcome {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-5);
  padding: var(--sp-5) var(--sp-5);
  border: 1px solid var(--card-border);
  border-radius: var(--radius-lg);
  /* Cool light from the top right, a warm glow from the bottom left: the welcome is the warmest card. */
  background:
    radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 60%),
    radial-gradient(90% 120% at 0% 100%, color-mix(in srgb, var(--amber) 13%, transparent), transparent 62%),
    radial-gradient(50% 80% at 38% 120%, color-mix(in srgb, var(--coral) 9%, transparent), transparent 70%),
    var(--card-bg);
  box-shadow: var(--card-shadow);
}
.ribbons {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.ribbon {
  fill: none;
  stroke-width: 18;
  stroke-linecap: round;
  opacity: 0.16;
  animation: ribbon-draw 1.4s var(--ease-out) both;
}
.ribbon.cool {
  stroke: url(#welcome-cool);
}
.ribbon.warm {
  stroke: url(#welcome-warm);
  stroke-width: 10;
  opacity: 0.14;
  animation-delay: 120ms;
}
.ribbon {
  stroke-dasharray: 900;
}
@keyframes ribbon-draw {
  from {
    stroke-dashoffset: 900;
  }
}
:root[data-theme="light"] .ribbon {
  opacity: 0.12;
}
.text {
  min-width: 0;
}
.date {
  margin: 0 0 var(--sp-1);
  color: var(--muted);
  font-size: var(--fs-sm);
  font-weight: var(--fw-medium);
}
h1 {
  margin: 0 0 var(--sp-2);
  font-size: var(--fs-2xl);
  overflow-wrap: anywhere;
}
.motivation {
  margin: 0;
  max-width: 56ch;
  color: var(--text);
}
.summary {
  margin: var(--sp-2) 0 0;
  color: var(--muted);
  font-size: var(--fs-sm);
}
.brand {
  display: grid;
  justify-items: center;
  gap: var(--sp-2);
  flex: none;
}
.logo {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  box-shadow: 0 10px 28px color-mix(in srgb, var(--primary) 32%, transparent);
}
.slogan {
  color: var(--muted);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.02em;
  white-space: nowrap;
}
@media (max-width: 760px) {
  .welcome {
    padding: var(--sp-4);
  }
  .brand {
    display: none;
  }
  h1 {
    font-size: var(--fs-xl);
  }
}
</style>
