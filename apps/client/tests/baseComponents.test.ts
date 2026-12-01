// The shared design-system components (src/ui/base), rendered to HTML.
import { describe, expect, it } from "vitest";
import { createSSRApp, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import EmptyState from "../src/ui/base/EmptyState.vue";
import ProgressBar from "../src/ui/base/ProgressBar.vue";
import ProgressRing from "../src/ui/base/ProgressRing.vue";
import SkeletonBlock from "../src/ui/base/SkeletonBlock.vue";
import StatTile from "../src/ui/base/StatTile.vue";

const render = (component: Component, props: Record<string, unknown>, slot?: string) =>
  renderToString(createSSRApp({ render: () => h(component, props, slot ? { default: () => slot } : undefined) }));

describe("StatTile", () => {
  it("shows a dash for a missing value, never 0", async () => {
    const html = await render(StatTile, { value: null, label: "Aniqlik" });
    expect(html).toContain("—");
    expect(html).not.toMatch(/>0</);
  });

  it("shows the number, label and detail", async () => {
    const html = await render(StatTile, { value: 12, label: "So'zlar", detail: "3 ta bilaman" });
    expect(html).toContain(">12<");
    expect(html).toContain("So&#39;zlar");
    expect(html).toContain("3 ta bilaman");
  });
});

describe("progress", () => {
  it("bar reports its value and clamps the fill", async () => {
    const html = await render(ProgressBar, { value: 30, max: 20, label: "Kunlik maqsad" });
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="30"');
    expect(html).toContain('aria-valuemax="20"');
    expect(html).toContain("scaleX(1)");
  });

  it("bar is empty when the target is 0", async () => {
    expect(await render(ProgressBar, { value: 5, max: 0, label: "x" })).toContain("scaleX(0)");
  });

  it("ring draws the share of its circle", async () => {
    const html = await render(ProgressRing, { value: 1, max: 4, label: "Kunlik maqsad", size: 100, stroke: 10 }, "1 / 4");
    const length = 2 * Math.PI * 45;
    expect(html).toContain(`stroke-dashoffset="${length * 0.75}"`);
    expect(html).toContain("1 / 4");
  });
});

describe("EmptyState and SkeletonBlock", () => {
  it("empty state shows its title, text and action", async () => {
    const html = await render(EmptyState, { title: "Hali faollik yo'q", text: "Birinchi kartochkani takrorlang." }, "action");
    expect(html).toContain("Hali faollik yo&#39;q");
    expect(html).toContain("Birinchi kartochkani takrorlang.");
    expect(html).toContain("action");
  });

  it("skeleton announces loading once and draws its lines", async () => {
    const html = await render(SkeletonBlock, { lines: 3 });
    expect(html).toContain('role="status"');
    expect(html.match(/class="skeleton"/g)).toHaveLength(3);
  });
});
