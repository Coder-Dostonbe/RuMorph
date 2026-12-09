// Which letter section the reader is in: the last section whose top has reached the top edge of
// the scrolling area. Its heading is sticky, so a section stays current while any of it shows.

export interface SectionTop {
  letter: string;
  /** Top of the section relative to the top edge of the scrolling area (negative once passed). */
  top: number;
}

/** Sections in page order; `slack` lets a section count as reached a few pixels early. */
export function activeSection(tops: SectionTop[], slack = 4): string | null {
  let active: string | null = tops[0]?.letter ?? null;
  for (const s of tops) {
    if (s.top <= slack) active = s.letter;
    else break;
  }
  return active;
}

/** The nearest ancestor that scrolls vertically (the app's main area), or null. */
export function scrollParent(el: HTMLElement | null): HTMLElement | null {
  for (let node = el?.parentElement ?? null; node; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if (overflow === "auto" || overflow === "scroll") return node;
  }
  return null;
}
