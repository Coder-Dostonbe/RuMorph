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
    <div class="text">
      <p class="date">{{ longDate(now) }}</p>
      <h1>{{ greeting }}</h1>
      <p class="motivation">{{ motivation }}</p>
      <p v-if="summary" class="summary">{{ summary }}</p>
    </div>
    <div class="brand">
      <img src="/brand/zabon.png" alt="" class="logo" />
      <span class="slogan">{{ m.app.slogan }}</span>
    </div>
  </header>
</template>

<style scoped>
.welcome {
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
  width: 56px;
  height: 56px;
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
