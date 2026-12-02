// The activity heatmap and weekly chart (src/ui/activity), rendered to HTML.
import { describe, expect, it } from "vitest";
import { createSSRApp, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import type { ActivityDay } from "../src/core/grammar";
import ActivityHeatmap from "../src/ui/activity/ActivityHeatmap.vue";
import WeekChart from "../src/ui/activity/WeekChart.vue";

const render = (component: Component, props: Record<string, unknown>) =>
  renderToString(createSSRApp({ render: () => h(component, props) }));

/** `count` days ending on Wednesday 2 December 2026 (so the first is a Monday for 52 weeks + 3 days). */
function range(count: number, actions: (i: number) => number = () => 0): ActivityDay[] {
  const end = Date.UTC(2026, 11, 2);
  return Array.from({ length: count }, (_, i) => {
    const n = actions(i);
    const level = (n >= 50 ? 4 : n >= 25 ? 3 : n >= 10 ? 2 : n >= 1 ? 1 : 0) as ActivityDay["level"];
    return {
      day: new Date(end - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10),
      reviews: n, reviews_right: n, readings: 0, reading_minutes: 0, tests: 0, test_answers: 0, test_right: 0,
      words_added: 0, due: 0, actions: n, level, active: n > 0,
    };
  });
}

describe("ActivityHeatmap", () => {
  const days = range(367, (i) => [0, 3, 12, 30, 80][i % 5]!);

  it("draws one cell per day, coloured by level, with one tab stop", async () => {
    const html = await render(ActivityHeatmap, { days });
    expect(days[0]!.day).toBe("2025-12-01");
    expect(html.match(/class="l\d cell"/g)).toHaveLength(367);
    for (const level of [0, 1, 2, 3, 4]) expect(html).toContain(`class="l${level} cell"`);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="2-dekabr, chorshanba: 3 ta amal"');
    expect(html).toContain('aria-label="1-dekabr, seshanba: Faollik yo&#39;q"');
  });

  it("names the months above their first week and counts active days", async () => {
    const html = await render(ActivityHeatmap, { days });
    for (const month of ["dek", "yan", "iyn", "noy"]) expect(html).toContain(`>${month}<`);
    expect(html).toContain(`12 oyda ${days.filter((d) => d.active).length} ta faol kun`);
  });

  it("shows an empty state instead of a blank grid for a new learner", async () => {
    const html = await render(ActivityHeatmap, { days: range(367) });
    expect(html).toContain("Hali faollik yo&#39;q");
    expect(html).not.toContain('class="l0 cell"');
  });
});

describe("WeekChart", () => {
  it("draws seven bars scaled to the busiest day, with a table for screen readers", async () => {
    const html = await render(WeekChart, { days: range(7, (i) => i * 10) });
    expect(html.match(/class="track"/g)).toHaveLength(7);
    expect(html).toContain("scaleY(1)");
    expect(html).toContain("scaleY(0.5)");
    expect(html.match(/<tr[ >]/g)).toHaveLength(7);
  });

  it("says so when the week has no activity", async () => {
    expect(await render(WeekChart, { days: range(7) })).toContain("Bu hafta hali faollik yo&#39;q.");
  });
});
