// The browser's reload keys inside the desktop app (WebView2 handles them like a browser would).
//
// - F5 and Ctrl+R refresh the content (app/refresh.ts) without reloading the page: nothing on
//   screen is lost, the route and sign-in stay as they are.
// - Ctrl+Shift+R, Ctrl+F5 and Shift+F5 still reload the whole app, as before, but safely: if a
//   text field holds typed text, or a review or a test is in progress, the user is asked first.
//   Everything learnt is already saved on the device (and queued for sync) when it happens, the
//   page comes back on the same route (the URL hash), the account is restored from the device,
//   and the launch animation does not replay (it shows once per session).
// The keys are matched by their physical position (KeyR), so they also work on a Cyrillic layout.
import { ref } from "vue";
import { refreshBlocked, refreshContent } from "./refresh";
import { showToast } from "./toast";
import type { Messages } from "../i18n";

export type ReloadKind = "soft" | "hard" | null;

export function reloadKind(e: Pick<KeyboardEvent, "code" | "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">): ReloadKind {
  const ctrl = e.ctrlKey || e.metaKey;
  const isR = e.code === "KeyR";
  const isF5 = e.key === "F5" || e.code === "F5";
  if (e.altKey) return null;
  if ((ctrl && e.shiftKey && isR) || (isF5 && (ctrl || e.shiftKey))) return "hard";
  if ((ctrl && !e.shiftKey && isR) || (isF5 && !ctrl && !e.shiftKey)) return "soft";
  return null;
}

/** Text the user typed and has not sent anywhere: a non-empty text field or text area that is not
 *  a search box (a search query is not work to lose). */
export function hasTypedText(root: ParentNode = document): boolean {
  const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "textarea, input:not([type]), input[type=text], input[type=email]",
  );
  return [...fields].some((f) => !f.readOnly && !f.disabled && f.value.trim() !== "");
}

/** The open "reload anyway?" question (ui/ReloadConfirm.vue answers it), or null. */
export const reloadQuestion = ref<((reload: boolean) => void) | null>(null);

/** Asks in the app's own dialog; resolves to the user's answer. */
function askReload(): Promise<boolean> {
  return new Promise((resolve) => {
    reloadQuestion.value = (reload) => {
      reloadQuestion.value = null;
      resolve(reload);
    };
  });
}

export function installReloadKeys(messages: () => Messages): () => void {
  const onKey = (e: KeyboardEvent) => {
    const kind = reloadKind(e);
    if (!kind) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    const m = messages();
    if (kind === "soft") {
      void refreshContent().then((outcome) => {
        if (outcome === "done") showToast(m.refresh.done, "ok", 2200);
        else if (outcome === "offline") showToast(m.refresh.offline, "warn", 5000);
        else if (outcome === "failed") showToast(m.refresh.failed, "err", 5000);
        else showToast(m.refresh.blocked, "info");
      });
      return;
    }
    if (reloadQuestion.value) return; // already asking
    const risky = hasTypedText() || refreshBlocked.value;
    if (!risky) {
      window.location.reload();
      return;
    }
    void askReload().then((reload) => {
      if (reload) window.location.reload();
    });
  };
  window.addEventListener("keydown", onKey, { capture: true });
  return () => window.removeEventListener("keydown", onKey, { capture: true });
}
