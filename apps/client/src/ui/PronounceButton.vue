<script setup lang="ts">
// "Listen" next to a word. The installed voice pack (Settings) reads it when it has the word,
// offline. Otherwise a recorded pronunciation (Wikimedia Commons) plays when the word has one;
// the first time it needs the internet, then it is kept on the device. Other words are read by
// the device's own voice, marked as synthetic. A stress homograph (замок) gets no button:
// neither a recording nor a synthetic voice can know which word is meant.
// Pressing again within 5 seconds slows the word down: 1x, 0.75x, 0.5x, then 1x again; a
// longer pause starts at 1x. The button itself shows no speed. Who made the voices is credited
// on the About page, not here.
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { format, useI18n } from "../i18n";
import { nextSpeed, stopAudio, type LastPress } from "../pronunciation/player";
import { pronounce } from "../pronunciation/pronounce";
import { loadManifest, lookup, type Lookup } from "../pronunciation/source";
import { useSettings } from "../stores/settings";
import { useVoicePack } from "../stores/voicePack";

/** `compact`: the icon only (the button keeps its spoken label), for lists. */
const props = defineProps<{ lemma: string; compact?: boolean }>();
const m = useI18n();
const settings = useSettings();
const voice = useVoicePack();
void voice.load();

const found = ref<Lookup | null>(null);
const busy = ref(false);
const notice = ref("");
const last = ref<LastPress | null>(null);

watch(() => props.lemma, async (lemma) => {
  found.value = null;
  notice.value = "";
  last.value = null;
  try {
    const data = await loadManifest();
    if (props.lemma === lemma) found.value = lookup(data, lemma);
  } catch {
    found.value = { kind: "none" };
  }
}, { immediate: true });

const visible = computed(() => found.value !== null && found.value.kind !== "homograph");

onBeforeUnmount(stopAudio);

async function listen(): Promise<void> {
  if (busy.value || !found.value) return;
  busy.value = true;
  notice.value = "";
  last.value = { speed: nextSpeed(last.value, Date.now()), at: Date.now() };
  try {
    notice.value = await pronounce(props.lemma, found.value, last.value.speed, { apiUrl: settings.apiUrl, pack: voice }, m.value);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div v-if="visible" class="pronounce" :class="{ compact }">
    <button type="button" class="btn listen" :disabled="busy" :aria-label="format(m.pronounce.listenTo, { word: lemma })"
      :title="compact ? m.pronounce.listen : undefined" @click="listen">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
      </svg>
      <span :class="{ 'visually-hidden': compact }">{{ busy ? m.pronounce.loading : m.pronounce.listen }}</span>
    </button>
    <p v-if="notice" class="small notice" role="status">{{ notice }}</p>
  </div>
</template>

<style scoped>
.pronounce {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.6rem;
  margin: 0.35rem 0;
}
.listen {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.7rem;
}
.listen svg {
  width: 1.1rem;
  height: 1.1rem;
}
.compact {
  margin: 0;
}
.compact .listen {
  width: var(--target);
  padding: 0;
  border-color: transparent;
  background: transparent;
  color: var(--accent);
}
.compact .listen:hover {
  background: var(--accent-soft);
}
.notice {
  flex-basis: 100%;
  margin: 0;
  color: var(--warn);
}
</style>
