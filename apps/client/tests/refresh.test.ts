// Content refresh (src/app/refresh.ts) and the desktop reload keys (src/app/reloadKeys.ts).
import { describe, expect, it, vi } from "vitest";
import { blockRefresh, refreshContent, runRefresh, type RefreshDeps } from "../src/app/refresh";
import { hasTypedText, reloadKind } from "../src/app/reloadKeys";

function deps(over: Partial<RefreshDeps> = {}) {
  const calls: string[] = [];
  const d: RefreshDeps = {
    online: () => true,
    refreshLocal: async () => void calls.push("local"),
    signedIn: () => true,
    syncAccount: async () => (calls.push("account"), "ok"),
    syncTranslations: async () => (calls.push("translations"), "ok"),
    ...over,
  };
  return { d, calls };
}

describe("refresh", () => {
  it("syncs the account and the translations, then reloads what is on the device", async () => {
    const { d, calls } = deps();
    expect(await runRefresh(d)).toBe("done");
    expect(calls.sort()).toEqual(["account", "local", "translations"]);
  });

  it("does not sync an account that is not signed in", async () => {
    const { d, calls } = deps({ signedIn: () => false });
    expect(await runRefresh(d)).toBe("done");
    expect(calls).not.toContain("account");
  });

  it("offline: reloads the device's data and says the internet is needed", async () => {
    const { d, calls } = deps({ online: () => false });
    expect(await runRefresh(d)).toBe("offline");
    expect(calls).toEqual(["local"]);
  });

  it("reports a server that could not be reached or answered with an error", async () => {
    expect(await runRefresh(deps({ syncTranslations: async () => "offline" }).d)).toBe("offline");
    expect(await runRefresh(deps({ syncAccount: async () => "failed" }).d)).toBe("failed");
  });

  it("does nothing while a review or a test is running", async () => {
    const { d, calls } = deps();
    blockRefresh("tests", true);
    expect(await runRefresh(d)).toBe("blocked");
    blockRefresh("tests", false);
    expect(calls).toEqual([]);
  });

  it("runs once for requests that come while it runs", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const sync = vi.fn(async () => (await gate, "ok"));
    const { d } = deps({ syncAccount: sync });
    const a = refreshContent(d);
    const b = refreshContent(d);
    release();
    expect(await a).toBe("done");
    expect(await b).toBe("done");
    expect(sync).toHaveBeenCalledTimes(1);
  });
});

describe("reload keys", () => {
  const key = (k: Partial<KeyboardEvent>) =>
    reloadKind({ code: "", key: "", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...k } as KeyboardEvent);

  it("F5 and Ctrl+R refresh the content; Ctrl+Shift+R, Ctrl+F5 and Shift+F5 reload the app", () => {
    expect(key({ key: "F5", code: "F5" })).toBe("soft");
    expect(key({ code: "KeyR", key: "r", ctrlKey: true })).toBe("soft");
    expect(key({ code: "KeyR", key: "R", ctrlKey: true, shiftKey: true })).toBe("hard");
    expect(key({ key: "F5", code: "F5", ctrlKey: true })).toBe("hard");
    expect(key({ key: "F5", code: "F5", shiftKey: true })).toBe("hard");
  });

  it("works on a Cyrillic layout and leaves other keys alone", () => {
    expect(key({ code: "KeyR", key: "к", ctrlKey: true, shiftKey: true })).toBe("hard");
    expect(key({ code: "KeyR", key: "r" })).toBeNull();
    expect(key({ code: "KeyR", key: "r", ctrlKey: true, altKey: true })).toBeNull();
  });

  it("counts typed text as work to lose, but not an empty field or a search query", () => {
    const field = (type: string, value: string) => ({ type, value, readOnly: false, disabled: false });
    const root = (fields: object[]) => ({ querySelectorAll: () => fields }) as unknown as ParentNode;
    expect(hasTypedText(root([]))).toBe(false);
    expect(hasTypedText(root([field("text", "  ")]))).toBe(false);
    expect(hasTypedText(root([field("text", "Мой текст")]))).toBe(true);
  });
});
