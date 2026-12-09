// Saying a word aloud, shared by the "Listen" button of a word and the small button on dictionary
// cards. The installed voice pack goes first, then a recorded pronunciation (kept on the device after
// the first download), then the device's own voice. Returns "" when the word plays, otherwise the
// sentence that tells the learner why it did not.
import { platform } from "../app/platform";
import { format } from "../i18n";
import type { Messages } from "../i18n/uz";
import { cached, keep } from "./audioCache";
import { speak, voiceState } from "./deviceVoice";
import { playBlob, type Speed } from "./player";
import { audioUrl, type Lookup } from "./source";

export interface PronounceDeps {
  apiUrl: string;
  pack: { has(lemma: string): boolean; audio(lemma: string): Promise<Blob | null> };
}

async function fetchRecording(url: string): Promise<Blob> {
  const hit = await cached(url);
  if (hit) return hit;
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("offline");
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error(navigator.onLine === false ? "offline" : "unreachable");
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  await keep(url, blob);
  return blob;
}

export async function pronounce(lemma: string, found: Lookup, speed: Speed, deps: PronounceDeps, m: Messages): Promise<string> {
  try {
    if (deps.pack.has(lemma)) {
      const blob = await deps.pack.audio(lemma);
      if (blob) {
        await playBlob(blob, speed);
        return "";
      }
    }
    if (found.kind === "recording") {
      await playBlob(await fetchRecording(audioUrl(deps.apiUrl, found.recording.path)), speed);
      return "";
    }
    const state = await voiceState();
    if (state !== "ready") {
      return state === "no_russian"
        ? (platform === "android" ? m.pronounce.noRussianAndroid : m.pronounce.noRussianWindows)
        : m.pronounce.noVoice;
    }
    await speak(lemma, speed);
    return "";
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return detail === "offline" ? m.pronounce.offline
      : detail === "unreachable" ? m.pronounce.unreachable
        : format(m.pronounce.failed, { error: detail });
  }
}
