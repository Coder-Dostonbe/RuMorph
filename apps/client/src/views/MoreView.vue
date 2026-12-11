<script setup lang="ts">
// "All sections": the sections that have no tab in the phone's bottom bar, grouped, each as a card
// with its icon, name and one line on what it does (Dictionary, Flashcards and Exercises are tabs,
// so they are not repeated here). The admin card appears only while the admin mode is unlocked.
import { computed } from "vue";
import { moreRoutes, SECTION_GROUPS, visibleNav } from "../app/nav";
import { useI18n } from "../i18n";
import { useAdmin } from "../stores/admin";
import AppIcon from "../ui/AppIcon.vue";

const m = useI18n();
const admin = useAdmin();

const groups = computed(() => {
  const byRoute = new Map(visibleNav(admin.unlocked).map((item) => [item.to, item]));
  return SECTION_GROUPS.map((group) => ({
    title: group.title(m.value),
    items: moreRoutes(group.routes).flatMap((to) => {
      const item = byRoute.get(to);
      return item ? [{ to, icon: item.icon, label: item.label(m.value), description: item.description?.(m.value) ?? "" }] : [];
    }),
  })).filter((group) => group.items.length);
});
</script>

<template>
  <section class="page">
    <h1>{{ m.more.title }}</h1>
    <nav class="groups" :aria-label="m.nav.menu">
      <section v-for="(group, gi) in groups" :key="group.title" class="group" :aria-labelledby="`group-${gi}`">
        <h2 :id="`group-${gi}`">{{ group.title }}</h2>
        <ul class="cards">
          <li v-for="item in group.items" :key="item.to">
            <RouterLink :to="item.to" class="card interactive item">
              <span class="mark"><AppIcon :name="item.icon" /></span>
              <span class="text">
                <span class="label">{{ item.label }}</span>
                <span class="desc">{{ item.description }}</span>
              </span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </nav>
  </section>
</template>

<style scoped>
.page {
  max-width: 900px;
}
.groups {
  display: grid;
  gap: var(--sp-5);
}
.group h2 {
  margin: 0 0 var(--sp-2);
  color: var(--muted);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.cards {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: var(--sp-2);
}
.item {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 4rem;
  padding: var(--sp-3) var(--sp-4);
  box-shadow: none;
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  flex: none;
  border-radius: var(--radius-sm);
  color: var(--accent);
  background: var(--accent-soft);
}
.text {
  display: grid;
  min-width: 0;
}
.label {
  font-weight: var(--fw-semibold);
}
.desc {
  color: var(--muted);
  font-size: var(--fs-sm);
  line-height: 1.35;
}
.item.router-link-exact-active {
  border-color: var(--accent);
}
</style>
