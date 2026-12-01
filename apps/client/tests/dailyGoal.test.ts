// The daily goal setting (src/stores/settings.ts) on the browser backend used outside the app.
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
});
vi.stubGlobal("document", { documentElement: { dataset: {}, lang: "uz" } });

const { DAILY_GOAL, parseDailyGoal, useSettings } = await import("../src/stores/settings");

describe("daily goal", () => {
  beforeEach(() => {
    storage.clear();
    setActivePinia(createPinia());
  });

  it("accepts whole numbers in range only", () => {
    expect(parseDailyGoal("20")).toBe(20);
    expect(parseDailyGoal(DAILY_GOAL.min)).toBe(DAILY_GOAL.min);
    expect(parseDailyGoal(DAILY_GOAL.max)).toBe(DAILY_GOAL.max);
    for (const bad of ["4", "201", "12.5", "", " ", "abc", null, undefined, true]) expect(parseDailyGoal(bad)).toBeNull();
  });

  it("starts at the default and keeps a saved target", async () => {
    const settings = useSettings();
    await settings.load();
    expect(settings.dailyGoal).toBe(DAILY_GOAL.default);
    expect(await settings.setDailyGoal("35")).toBe(true);
    expect(storage.get("tilsim.daily_goal")).toBe("35");

    setActivePinia(createPinia());
    const again = useSettings();
    await again.load();
    expect(again.dailyGoal).toBe(35);
  });

  it("ignores an invalid target and keeps the current one", async () => {
    const settings = useSettings();
    await settings.load();
    expect(await settings.setDailyGoal("1000")).toBe(false);
    expect(settings.dailyGoal).toBe(DAILY_GOAL.default);
    expect(storage.has("tilsim.daily_goal")).toBe(false);
  });

  it("falls back to the default when the stored value is damaged", async () => {
    storage.set("tilsim.daily_goal", "lots");
    const settings = useSettings();
    await settings.load();
    expect(settings.dailyGoal).toBe(DAILY_GOAL.default);
  });
});
