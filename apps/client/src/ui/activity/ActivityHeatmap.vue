<script setup lang="ts">
// The last 12 months as a grid of days (weeks are columns, Monday on top), coloured by the day's
// actions (levels from tilsim_core). `days` must start on a Monday and end today.
// Pointer hover or keyboard focus shows a tooltip with the day's numbers; a click or tap opens
// them in a sheet. The arrow keys move between days. On a narrow screen the grid scrolls inside
// its own box, starting at the latest week.
import { computed, nextTick, onMounted, ref, watch, type ComponentPublicInstance } from "vue";
import type { ActivityDay } from "../../core/grammar";
import { format, longDate, useI18n } from "../../i18n";
import BottomSheet from "../base/BottomSheet.vue";
import EmptyState from "../base/EmptyState.vue";
import DaySummary from "./DaySummary.vue";

const props = defineProps<{ days: ActivityDay[] }>();
const m = useI18n();

const wrap = ref<HTMLElement | null>(null);
const scroller = ref<HTMLElement | null>(null);
const cells: (HTMLElement | null)[] = [];
const focusIndex = ref(props.days.length - 1);
const tip = ref<{ index: number; left: number; top: number } | null>(null);
const sheet = ref<number | null>(null);
const TIP_WIDTH = 230;

const weeks = computed(() => Math.ceil(props.days.length / 7));
const activeDays = computed(() => props.days.filter((d) => d.active).length);

/** A month's name above the week its 1st falls in; the first column is named only when the next
 *  name is far enough away not to collide. */
const monthLabels = computed(() => {
  const starts: { col: number; month: number }[] = [];
  props.days.forEach((d, i) => {
    if (d.day.endsWith("-01")) starts.push({ col: Math.floor(i / 7), month: Number(d.day.slice(5, 7)) - 1 });
  });
  const first = props.days[0];
  if (first && (starts[0]?.col ?? 99) >= 3) starts.unshift({ col: 0, month: Number(first.day.slice(5, 7)) - 1 });
  return starts.map((s) => ({ col: s.col, text: m.value.dates.monthsShort[s.month]! }));
});

const cellLabel = (d: ActivityDay) =>
  `${longDate(d.day)}: ${d.actions ? format(m.value.activity.dayActions, { n: d.actions }) : m.value.activity.levels[0]}`;

function setCell(i: number, el: Element | ComponentPublicInstance | null): void {
  cells[i] = el as HTMLElement | null;
}

function showTip(i: number): void {
  const cell = cells[i];
  const box = wrap.value;
  if (!cell || !box) return;
  const c = cell.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const center = c.left - b.left + c.width / 2;
  const left = Math.min(Math.max(center - TIP_WIDTH / 2, 0), Math.max(0, b.width - TIP_WIDTH));
  tip.value = { index: i, left, top: c.top - b.top };
}

function onEnter(event: PointerEvent, i: number): void {
  if (event.pointerType !== "touch") showTip(i);
}

function onFocus(i: number): void {
  focusIndex.value = i;
  showTip(i);
}

const KEYS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

function onKey(event: KeyboardEvent, i: number): void {
  let next = i + (KEYS[event.key] ?? 0);
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = props.days.length - 1;
  if (next === i) return;
  event.preventDefault();
  next = Math.min(Math.max(next, 0), props.days.length - 1);
  focusIndex.value = next;
  cells[next]?.focus();
}

function toLatest(): void {
  void nextTick(() => {
    if (scroller.value) scroller.value.scrollLeft = scroller.value.scrollWidth;
  });
}
onMounted(toLatest);
watch(() => props.days.length, () => {
  focusIndex.value = props.days.length - 1;
  toLatest();
});
</script>

<template>
  <div ref="wrap" class="heat">
    <EmptyState v-if="!activeDays" :title="m.activity.emptyTitle" :text="m.activity.emptyText" icon="calendar" />
    <template v-else>
      <div ref="scroller" class="scroller" @scroll="tip = null">
        <div class="canvas" :style="{ '--weeks': weeks }">
          <div class="months" aria-hidden="true">
            <span v-for="l in monthLabels" :key="l.col" :style="{ gridColumn: l.col + 1 }">{{ l.text }}</span>
          </div>
          <div class="body">
            <div class="wdays" aria-hidden="true">
              <span v-for="(w, i) in m.calendar.weekdays" :key="w" :class="{ quiet: i % 2 === 1 }">{{ w }}</span>
            </div>
            <div class="grid" role="group" :aria-label="m.activity.year" aria-describedby="heat-keys">
              <button v-for="(d, i) in days" :key="d.day" :ref="(el) => setCell(i, el)" type="button" class="cell" :class="`l${d.level}`"
                :tabindex="i === focusIndex ? 0 : -1" :aria-label="cellLabel(d)"
                @pointerenter="onEnter($event, i)" @pointerleave="tip = null" @focus="onFocus(i)" @blur="tip = null"
                @click="sheet = i" @keydown="onKey($event, i)" />
            </div>
          </div>
        </div>
      </div>
      <p id="heat-keys" class="visually-hidden">{{ m.activity.yearKeys }}</p>

      <div v-if="tip" class="tip" role="tooltip" :style="{ left: `${tip.left}px`, top: `${tip.top}px`, width: `${TIP_WIDTH}px` }">
        <strong>{{ longDate(days[tip.index]!.day) }}</strong>
        <DaySummary :day="days[tip.index]!" />
      </div>

      <div class="foot small">
        <span class="muted">{{ format(m.activity.activeDays, { n: activeDays }) }}</span>
        <ul class="legend">
          <li class="muted" aria-hidden="true">{{ m.activity.less }}</li>
          <li v-for="(text, level) in m.activity.levels" :key="level" :title="text">
            <span class="cell swatch" :class="`l${level}`" aria-hidden="true" />
            <span class="visually-hidden">{{ text }}</span>
          </li>
          <li class="muted" aria-hidden="true">{{ m.activity.more }}</li>
        </ul>
      </div>
    </template>

    <BottomSheet v-if="sheet !== null" :title="longDate(days[sheet]!.day)" @close="sheet = null">
      <DaySummary :day="days[sheet]!" />
    </BottomSheet>
  </div>
</template>

<style scoped>
.heat {
  --cell: 12px;
  --gap: 3px;
  --wd: 1.9rem;
  position: relative;
  display: grid;
  gap: var(--sp-2);
}
.scroller {
  overflow-x: auto;
  overflow-y: hidden;
  padding: 2px 2px var(--sp-1);
  scrollbar-width: thin;
}
.canvas {
  width: max-content;
}
.months {
  display: grid;
  grid-template-columns: repeat(var(--weeks), var(--cell));
  column-gap: var(--gap);
  margin-left: var(--wd);
  height: 1.1rem;
  color: var(--muted);
  font-size: var(--fs-xs);
}
.months span {
  white-space: nowrap;
}
.body {
  display: flex;
}
/* The weekday names stay in view while the grid scrolls. */
.wdays {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--surface);
  display: grid;
  grid-template-rows: repeat(7, var(--cell));
  row-gap: var(--gap);
  width: var(--wd);
  flex: none;
  color: var(--muted);
  font-size: 0.65rem;
  line-height: var(--cell);
}
.wdays .quiet {
  visibility: hidden;
}
.grid {
  display: grid;
  grid-template-rows: repeat(7, var(--cell));
  grid-auto-flow: column;
  grid-auto-columns: var(--cell);
  gap: var(--gap);
}
.cell {
  width: var(--cell);
  height: var(--cell);
  padding: 0;
  border: 0;
  border-radius: 3px;
  cursor: pointer;
}
.cell:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
@media (hover: hover) and (pointer: fine) {
  .grid .cell:hover {
    box-shadow: 0 0 0 1.5px var(--text);
  }
}
.l0 { background: var(--heat-0); box-shadow: inset 0 0 0 1px var(--border); }
.l1 { background: var(--heat-1); }
.l2 { background: var(--heat-2); }
.l3 { background: var(--heat-3); }
.l4 { background: var(--heat-4); }

.tip {
  position: absolute;
  z-index: 20;
  transform: translateY(calc(-100% - 8px));
  padding: var(--sp-2) var(--sp-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  box-shadow: var(--shadow-3);
  font-size: var(--fs-sm);
  pointer-events: none;
}
.tip strong {
  display: block;
  margin-bottom: var(--sp-1);
}

.foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2) var(--sp-4);
}
.legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  gap: var(--gap);
}
.legend li:first-child {
  margin-right: var(--sp-1);
}
.legend li:last-child {
  margin-left: var(--sp-1);
}
.swatch {
  display: block;
  cursor: default;
}

:root.android .heat {
  --cell: 14px;
}
</style>
