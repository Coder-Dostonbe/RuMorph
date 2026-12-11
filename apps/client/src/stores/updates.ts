import { invoke } from "@tauri-apps/api/core";
import { defineStore } from "pinia";
import { ref } from "vue";
import { inTauri } from "../app/platform";

export interface UpdateInfo {
  version: string;
  current: string;
  notes: string | null;
}

export type UpdateState =
  | "idle" // not checked yet
  | "checking"
  | "none" // up to date
  | "available"
  | "installing"
  | "permission" // Android: allow "install unknown apps" for KALIT, then tap again
  | "installer" // Android: the system installer is open
  | "off" // this build has no update key (or runs in a browser)
  | "failed";

/** How far a download is, from the platform (src-tauri/src/update.rs): real bytes, or none. */
export interface UpdateProgress {
  stage: "idle" | "downloading" | "verifying" | "installing" | string;
  downloaded: number;
  total: number | null;
}

const FIRST_CHECK_MS = 8_000;
const PROGRESS_MS = 400;
const DISMISSED_KEY = "update.dismissed";

/**
 * App updates from the GitHub "dev" release (src-tauri/src/update.rs). Checked once, a few
 * seconds after start, so that it does not slow the start; the user decides when to install.
 */
export const useUpdates = defineStore("updates", () => {
  const state = ref<UpdateState>(inTauri ? "idle" : "off");
  const info = ref<UpdateInfo | null>(null);
  const error = ref("");
  const dismissed = ref(false);
  const checkedAt = ref<Date | null>(null);
  const progress = ref<UpdateProgress | null>(null);
  let poll: ReturnType<typeof setInterval> | null = null;

  /** "Later" hides this version until a newer one comes out (remembered on this device). */
  function later(): void {
    dismissed.value = true;
    if (info.value) localStorage.setItem(DISMISSED_KEY, info.value.version);
  }

  function watchProgress(on: boolean): void {
    if (poll) clearInterval(poll);
    poll = null;
    progress.value = null;
    if (!on) return;
    poll = setInterval(async () => {
      try {
        progress.value = await invoke<UpdateProgress>("update_progress");
      } catch {
        // An older build without the command: the card shows the stage text only.
      }
    }, PROGRESS_MS);
  }

  /** `manual`: the user asked (admin panel), so a version hidden with "Later" shows again. */
  async function check(manual = false): Promise<void> {
    if (!inTauri || state.value === "checking" || state.value === "installing") return;
    state.value = "checking";
    error.value = "";
    try {
      info.value = await invoke<UpdateInfo | null>("update_check");
      state.value = info.value ? "available" : "none";
      if (manual) localStorage.removeItem(DISMISSED_KEY);
      dismissed.value = !!info.value && localStorage.getItem(DISMISSED_KEY) === info.value.version;
    } catch (e) {
      error.value = String(e);
      state.value = error.value === "not_configured" ? "off" : "failed";
    } finally {
      checkedAt.value = new Date();
    }
  }

  async function install(): Promise<void> {
    if (!inTauri || state.value === "installing") return;
    state.value = "installing";
    error.value = "";
    dismissed.value = false;
    watchProgress(true);
    try {
      // Windows does not return from here: the installer replaces and reopens the app.
      const outcome = await invoke<{ status: string }>("update_install");
      state.value = outcome.status === "permission" ? "permission" : "installer";
    } catch (e) {
      error.value = String(e);
      state.value = "failed";
    } finally {
      watchProgress(false);
    }
  }

  function startChecking(): void {
    if (inTauri) setTimeout(() => void check(), FIRST_CHECK_MS);
  }

  return { state, info, error, dismissed, checkedAt, progress, check, install, later, startChecking };
});
