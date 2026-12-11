<script setup lang="ts">
// "Reload anyway?": asked when Ctrl+Shift+R would lose typed text or an unfinished session
// (app/reloadKeys.ts). The app's own dialog, not the webview's, so it looks like KALIT.
import { reloadQuestion } from "../app/reloadKeys";
import { useI18n } from "../i18n";
import BottomSheet from "./base/BottomSheet.vue";

const m = useI18n();
const answer = (reload: boolean) => reloadQuestion.value?.(reload);
</script>

<template>
  <BottomSheet v-if="reloadQuestion" :title="m.refresh.reloadTitle" @close="answer(false)">
    <p class="text">{{ m.refresh.unsaved }}</p>
    <div class="actions">
      <button type="button" class="btn" @click="answer(false)">{{ m.common.cancel }}</button>
      <button type="button" class="btn primary" @click="answer(true)">{{ m.refresh.reloadConfirm }}</button>
    </div>
  </BottomSheet>
</template>

<style scoped>
.text {
  margin: 0 0 var(--sp-4);
  color: var(--muted);
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
}
</style>
