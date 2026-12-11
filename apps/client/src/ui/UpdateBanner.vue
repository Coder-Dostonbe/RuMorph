<script setup lang="ts">
// The update card: a newer KALIT is out (src/stores/updates.ts). It floats over a corner of the
// app instead of covering it, and it waits while a review or a test runs (app/refresh.ts), so it
// never interrupts learning. "Later" hides this version until a newer one comes out.
//
// While installing, the bar shows real bytes from the platform (update_progress). When the
// server did not say how big the download is, only the stage is shown, never a made-up number.
import { computed } from "vue";
import { compact } from "../app/platform";
import { refreshBlocked } from "../app/refresh";
import { format, useI18n } from "../i18n";
import { useAdmin } from "../stores/admin";
import { useUpdates } from "../stores/updates";
import ProgressBar from "./base/ProgressBar.vue";

const m = useI18n();
const updates = useUpdates();
const admin = useAdmin();

const busy = computed(() => updates.state === "installing");
const visible = computed(() => {
  if (busy.value) return true;
  if (updates.dismissed || !updates.info || refreshBlocked.value) return false;
  return ["available", "permission", "installer", "failed"].includes(updates.state);
});

const p = computed(() => updates.progress);
const known = computed(() => !!p.value && p.value.stage === "downloading" && !!p.value.total);
const mb = (bytes: number) => (bytes / 1048576).toFixed(1);
const percent = computed(() =>
  known.value ? Math.min(100, Math.floor((p.value!.downloaded / p.value!.total!) * 100)) : 0,
);

const stage = computed(() => {
  const s = p.value?.stage;
  if (s === "verifying") return m.value.update.stageVerifying;
  if (s === "installing") return m.value.update.stageInstalling;
  return m.value.update.stageDownloading;
});
</script>

<template>
  <Transition name="update">
    <section v-if="visible" class="update" :class="{ compact }" role="dialog" aria-modal="false" aria-labelledby="update-title">
      <div class="head">
        <img class="emblem" src="/brand/kalit.png" alt="" width="48" height="48" />
        <div class="title">
          <strong id="update-title">{{ m.update.title }}</strong>
          <span class="versions">
            <span class="ver old">{{ updates.info?.current }}</span>
            <svg class="arrow" viewBox="0 0 16 8" aria-hidden="true"><path d="M0 4h13M10 1l3 3-3 3" /></svg>
            <span class="ver new">{{ updates.info?.version }}</span>
          </span>
          <span class="visually-hidden">
            {{ format(m.update.current, { version: updates.info?.current ?? "" }) }},
            {{ format(m.update.available, { version: updates.info?.version ?? "" }) }}
          </span>
        </div>
      </div>

      <div v-if="busy" class="progress" aria-live="polite">
        <ProgressBar v-if="known" :value="percent" :max="100" :label="stage" />
        <div v-else class="indeterminate" role="progressbar" :aria-label="stage"><span /></div>
        <span class="small muted">
          {{ stage }}<template v-if="known"> · {{ format(m.update.megabytes, { done: mb(p!.downloaded), total: mb(p!.total!) }) }} · {{ percent }}%</template>
        </span>
        <span class="small muted">{{ m.update.installing }}</span>
      </div>
      <p v-else-if="updates.state === 'permission'" class="small">{{ m.update.permission }}</p>
      <p v-else-if="updates.state === 'installer'" class="small">{{ m.update.installer }}</p>
      <p v-else-if="updates.state === 'failed'" class="small err-text">
        {{ admin.unlocked ? format(m.update.failedDetail, { error: updates.error }) : m.update.failed }}
      </p>
      <p v-else class="small muted">{{ m.update.intro }}</p>

      <div v-if="!busy" class="actions">
        <button class="btn" type="button" @click="updates.later()">{{ m.update.later }}</button>
        <button class="btn primary" type="button" @click="updates.install()">{{ m.update.install }}</button>
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.update {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 250;
  display: grid;
  gap: 0.8rem;
  width: min(23rem, calc(100vw - 2rem));
  padding: 1rem 1rem 0.9rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--card-border);
  background:
    radial-gradient(120% 80% at 0% 0%, var(--ribbon-blue), transparent 60%),
    radial-gradient(90% 70% at 100% 0%, var(--ribbon-warm), transparent 65%),
    var(--surface);
  box-shadow: var(--shadow-3);
}
/* Phone: above the bottom bar, across the width. */
.update.compact {
  left: 1rem;
  right: 1rem;
  bottom: calc(4.6rem + var(--nav-inset, 0px));
  width: auto;
}
/* The FLOW line along the top edge. */
.update::before {
  content: "";
  position: absolute;
  inset: 0 1.2rem auto;
  height: 2px;
  border-radius: 2px;
  background: var(--flow);
}
.head {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}
.emblem {
  flex: none;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 30%, transparent);
}
.title {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
}
.title strong {
  font-size: var(--fs-md, 1.05rem);
}
.versions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-sm);
}
.ver.old {
  color: var(--muted);
}
.ver.new {
  padding: 0.05rem 0.5rem;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent);
  font-weight: 700;
}
.arrow {
  width: 16px;
  height: 8px;
  fill: none;
  stroke: var(--faint);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.update p {
  margin: 0;
}
.progress {
  display: grid;
  gap: 0.4rem;
}
.indeterminate {
  position: relative;
  height: 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  box-shadow: inset 0 0 0 1px var(--border);
  overflow: hidden;
}
.indeterminate span {
  position: absolute;
  inset: 0 auto 0 0;
  width: 35%;
  border-radius: inherit;
  background: var(--flow);
  animation: sweep 1.4s var(--ease-in-out) infinite;
}
@keyframes sweep {
  from { transform: translateX(-100%); }
  to { transform: translateX(290%); }
}
@media (prefers-reduced-motion: reduce) {
  .indeterminate span {
    animation: none;
    width: 100%;
    opacity: 0.5;
  }
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
.err-text {
  color: var(--err);
  overflow-wrap: anywhere;
}
.update-enter-active {
  transition: opacity var(--dur-3) var(--ease), transform var(--dur-4) var(--ease-spring);
}
.update-leave-active {
  transition: opacity var(--dur-2) var(--ease), transform var(--dur-2) var(--ease);
}
.update-enter-from,
.update-leave-to {
  opacity: 0;
  transform: translateY(16px) scale(0.97);
}
</style>
