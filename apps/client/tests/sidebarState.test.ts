// The sidebar's saved collapsed state.
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
});
vi.stubGlobal("document", { documentElement: { dataset: {}, lang: "uz" } });

const { useSettings } = await import("../src/stores/settings");

describe("sidebar collapsed state", () => {
  it("is expanded by default and keeps the saved choice", async () => {
    setActivePinia(createPinia());
    const settings = useSettings();
    await settings.load();
    expect(settings.sidebarCollapsed).toBe(false);
    await settings.setSidebarCollapsed(true);
    expect(storage.get("tilsim.sidebar_collapsed")).toBe("1");

    setActivePinia(createPinia());
    const again = useSettings();
    await again.load();
    expect(again.sidebarCollapsed).toBe(true);
  });
});
