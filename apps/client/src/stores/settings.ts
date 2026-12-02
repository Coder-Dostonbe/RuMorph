import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { normaliseBaseUrl } from "../api/http";
import { keyValue } from "../data/keyValue";
import { isLocale, locale, type Locale } from "../i18n";

export type Theme = "light" | "dark" | "system";
export const themes: Theme[] = ["light", "dark", "system"];
const isTheme = (v: unknown): v is Theme => typeof v === "string" && (themes as string[]).includes(v);

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
}

/**
 * The Zabon server every build talks to unless VITE_API_URL says otherwise. It is a public
 * address (the Worker apps/api); the admin can point a device elsewhere in the admin panel.
 */
export const DEFAULT_API_URL = "https://zabon-api.yusupovdostonbek21.workers.dev";

/** Card reviews a day. The range matches DAILY_GOAL_MIN / MAX in tilsim_core/stats.py. */
export const DAILY_GOAL = { min: 5, max: 200, default: 20 } as const;

export function parseDailyGoal(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isInteger(n) && n >= DAILY_GOAL.min && n <= DAILY_GOAL.max ? n : null;
}

export const useSettings = defineStore("settings", () => {
  const theme = ref<Theme>("system");
  const apiUrl = ref<string>(import.meta.env.VITE_API_URL || DEFAULT_API_URL);
  const deviceId = ref<string>("");
  const dailyGoal = ref<number>(DAILY_GOAL.default);
  /** Desktop sidebar shows icons only. */
  const sidebarCollapsed = ref(false);
  /** Home page shows the 12-month activity heatmap. */
  const heatmapOpen = ref(false);
  const loaded = ref(false);
  const storageKind = keyValue.kind;

  async function load(): Promise<void> {
    const [savedLocale, savedTheme, savedApi, savedDevice, savedGoal, savedCollapsed, savedHeatmap] = await Promise.all([
      keyValue.get("locale"),
      keyValue.get("theme"),
      keyValue.get("api_url"),
      keyValue.get("device_id"),
      keyValue.get("daily_goal"),
      keyValue.get("sidebar_collapsed"),
      keyValue.get("heatmap_open"),
    ]);
    if (isLocale(savedLocale)) locale.value = savedLocale;
    if (isTheme(savedTheme)) theme.value = savedTheme;
    dailyGoal.value = parseDailyGoal(savedGoal) ?? DAILY_GOAL.default;
    sidebarCollapsed.value = savedCollapsed === "1";
    heatmapOpen.value = savedHeatmap === "1";
    if (savedApi) apiUrl.value = savedApi;
    if (savedDevice) {
      deviceId.value = savedDevice;
    } else {
      deviceId.value = crypto.randomUUID();
      await keyValue.set("device_id", deviceId.value);
    }
    applyTheme(theme.value);
    loaded.value = true;
  }

  async function setLocale(value: Locale): Promise<void> {
    locale.value = value;
    await keyValue.set("locale", value);
  }

  async function setTheme(value: Theme): Promise<void> {
    theme.value = value;
    await keyValue.set("theme", value);
  }

  /** Saves a valid target; anything else is ignored and the current one stays. */
  async function setDailyGoal(value: unknown): Promise<boolean> {
    const goal = parseDailyGoal(value);
    if (goal === null) return false;
    dailyGoal.value = goal;
    await keyValue.set("daily_goal", String(goal));
    return true;
  }

  async function setSidebarCollapsed(value: boolean): Promise<void> {
    sidebarCollapsed.value = value;
    await keyValue.set("sidebar_collapsed", value ? "1" : "0");
  }

  async function setHeatmapOpen(value: boolean): Promise<void> {
    heatmapOpen.value = value;
    await keyValue.set("heatmap_open", value ? "1" : "0");
  }

  async function setApiUrl(value: string): Promise<void> {
    apiUrl.value = normaliseBaseUrl(value);
    await keyValue.set("api_url", apiUrl.value);
  }

  watch(theme, applyTheme);
  watch(locale, (value) => (document.documentElement.lang = value), { immediate: true });

  return {
    theme, apiUrl, deviceId, dailyGoal, sidebarCollapsed, heatmapOpen, loaded, storageKind,
    load, setLocale, setTheme, setDailyGoal, setSidebarCollapsed, setHeatmapOpen, setApiUrl,
  };
});
