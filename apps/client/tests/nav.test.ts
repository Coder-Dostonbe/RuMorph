// Navigation on both layouts (src/app/nav.ts) and the "All sections" screen.
import { readFileSync } from "node:fs";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { renderToString } from "vue/server-renderer";

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
});

const { MOBILE_TABS, NAV, SECTION_GROUPS, moreRoutes, tabIndex } = await import("../src/app/nav");
const { useAdmin } = await import("../src/stores/admin");
const MoreView = (await import("../src/views/MoreView.vue")).default;

// The router module imports every page (and their images), so its routes are read from source.
const routerSource = readFileSync(new URL("../src/app/router.ts", import.meta.url), "utf8");
const routePaths = [...routerSource.matchAll(/\{ path: "([^"]+)"/g)].map((r) => r[1]!);

describe("navigation", () => {
  it("every bottom-bar tab and every section opens an existing route", () => {
    const routes = new Set(routePaths);
    for (const to of [...MOBILE_TABS.map((t) => t.to), ...NAV.map((n) => n.to)]) expect(routes).toContain(to);
  });

  it("the bottom bar has the five slots of the phone layout, the dictionary second", () => {
    expect(MOBILE_TABS.map((t) => t.to)).toEqual(["/", "/dictionary", "/cards", "/tests", "/more"]);
  });

  it("All sections lists only what has no tab, so the dictionary is in one place", () => {
    const listed = moreRoutes(SECTION_GROUPS.flatMap((g) => g.routes));
    expect(listed).not.toContain("/dictionary");
    expect(listed).toContain("/analyze");
    for (const tab of MOBILE_TABS) expect(listed).not.toContain(tab.to);
  });

  it("puts every section except Home in exactly one group of All sections", () => {
    const grouped = SECTION_GROUPS.flatMap((g) => g.routes);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual(NAV.filter((n) => n.to !== "/").map((n) => n.to).sort());
  });

  it("a page without a tab of its own belongs to All sections", () => {
    expect(tabIndex("/")).toBe(0);
    expect(tabIndex("/dictionary")).toBe(1);
    expect(tabIndex("/tests")).toBe(3);
    for (const path of ["/analyze", "/settings", "/more", "/admin"]) expect(tabIndex(path)).toBe(4);
  });
});

describe("All sections", () => {
  const render = async () => {
    const app = createSSRApp({ render: () => h(MoreView) });
    app.use(createRouter({ history: createMemoryHistory(), routes: routePaths.map((path) => ({ path, component: { render: () => null } })) }));
    return renderToString(app);
  };

  it("shows every section without a tab, with its description, and Admin only when unlocked", async () => {
    setActivePinia(createPinia());
    const locked = await render();
    const withoutTab = NAV.filter((n) => !MOBILE_TABS.some((t) => t.to === n.to));
    expect(locked.match(/class="card interactive item"/g)).toHaveLength(withoutTab.length - 1);
    expect(locked).toContain("So&#39;z yoki matnning morfologik tahlili");
    expect(locked).not.toContain('href="/dictionary"');
    expect(locked).not.toContain('href="/admin"');

    useAdmin().unlocked = true;
    const unlocked = await render();
    expect(unlocked.match(/class="card interactive item"/g)).toHaveLength(withoutTab.length);
  });
});
