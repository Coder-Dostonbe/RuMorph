// Refreshing the app's content without restarting it: pull-to-refresh on Android, Ctrl+R / F5 on
// Windows. A refresh reloads what is on this device (My words, flashcards, and every open screen
// that listens to the sync revision: Home, Calendar, Reading, Tests) and, with a network, syncs
// with the server (the account's data, when signed in, and the shared translations).
//
// Only one refresh runs at a time: a second request while one is running gets the same result.
// A screen in the middle of a review or a test blocks refreshing (blockRefresh), so its queue is
// not reloaded under the learner.
import { ref } from "vue";
import { useSession } from "../stores/session";
import { useSync } from "../stores/sync";
import { useTranslations } from "../stores/translations";

export type RefreshOutcome =
  | "done"     // local data reloaded, and synced if there was something to sync with
  | "offline"  // local data reloaded; the server could not be reached ("internet kerak")
  | "failed"   // local data reloaded; the server answered with an error
  | "blocked"; // a review or a test is running: nothing was reloaded

/** True while a refresh runs. */
export const refreshing = ref(false);

const blockers = new Set<string>();
/** Screens that must not be reloaded right now (a review or test in progress). */
export const refreshBlocked = ref(false);

export function blockRefresh(owner: string, blocked: boolean): void {
  if (blocked) blockers.add(owner);
  else blockers.delete(owner);
  refreshBlocked.value = blockers.size > 0;
}

let running: Promise<RefreshOutcome> | null = null;

export interface RefreshDeps {
  online: () => boolean;
  refreshLocal: () => Promise<void>;
  signedIn: () => boolean;
  syncAccount: () => Promise<string>;      // resolves to the sync state afterwards
  syncTranslations: () => Promise<string>; // resolves to the translations sync state afterwards
}

function appDeps(): RefreshDeps {
  const sync = useSync();
  const translations = useTranslations();
  const session = useSession();
  return {
    online: () => typeof navigator === "undefined" || navigator.onLine !== false,
    refreshLocal: () => sync.refreshLocal(),
    signedIn: () => !!session.user,
    syncAccount: async () => {
      await sync.syncNow();
      return sync.state;
    },
    syncTranslations: async () => {
      await translations.syncNow();
      return translations.state;
    },
  };
}

/** The refresh itself, with its dependencies passed in (tests use fakes). */
export async function runRefresh(deps: RefreshDeps): Promise<RefreshOutcome> {
  if (refreshBlocked.value) return "blocked";
  if (!deps.online()) {
    await deps.refreshLocal();
    return "offline";
  }
  const states = await Promise.all([
    deps.signedIn() ? deps.syncAccount() : Promise.resolve("ok"),
    deps.syncTranslations(),
  ]);
  // A sync that changed rows already reloaded the stores; reloading again also refreshes the
  // screens when nothing changed on the server.
  await deps.refreshLocal();
  if (states.some((s) => s === "offline")) return "offline";
  if (states.some((s) => s === "failed")) return "failed";
  return "done";
}

/** Refreshes the app's content; concurrent calls share one run. */
export function refreshContent(deps: RefreshDeps = appDeps()): Promise<RefreshOutcome> {
  if (running) return running;
  refreshing.value = true;
  running = runRefresh(deps).finally(() => {
    running = null;
    refreshing.value = false;
  });
  return running;
}
