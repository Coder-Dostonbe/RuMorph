// The dictionary list is drawn in parts: the first cards at once, the rest a chunk at a time while
// the page is idle, so switching the direction or a filter never waits for 3000+ cards.
import type { Section } from "./alphabet";

/** Cards drawn at once and in each later chunk. */
export const CHUNK = 240;

/** The sections as far as `budget` cards reach; the last one may be cut short. */
export function limitSections<T>(all: Section<T>[], budget: number): Section<T>[] {
  const out: Section<T>[] = [];
  let left = budget;
  for (const s of all) {
    if (left <= 0) break;
    out.push(left >= s.items.length ? s : { letter: s.letter, items: s.items.slice(0, left) });
    left -= s.items.length;
  }
  return out;
}

/** How many cards must be drawn for the section of `letter` to be complete (0 if it is absent). */
export function countThrough<T>(all: Section<T>[], letter: string): number {
  let n = 0;
  for (const s of all) {
    n += s.items.length;
    if (s.letter === letter) return n;
  }
  return 0;
}

/** Counts up to `total` a chunk at a time; restart() starts again from one chunk. */
export function grower(onChange: (budget: number) => void): { restart(total: number): void; reach(n: number): void; stop(): void } {
  let budget = CHUNK;
  let total = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const next = () => {
    timer = undefined;
    if (budget >= total) return;
    budget += CHUNK;
    onChange(budget);
    schedule();
  };
  const schedule = () => {
    if (timer === undefined && budget < total) timer = setTimeout(next, 40);
  };
  return {
    restart(n: number) {
      clearTimeout(timer);
      timer = undefined;
      total = n;
      budget = CHUNK;
      onChange(budget);
      schedule();
    },
    reach(n: number) {
      if (n > budget) {
        budget = n;
        onChange(budget);
      }
      schedule();
    },
    stop() {
      clearTimeout(timer);
      timer = undefined;
    },
  };
}
