/** Accent of a progress mark or tile: blue for learning, amber for streaks, cyan for highlights. */
export type Tone = "accent" | "amber" | "cyan";

export const toneColor: Record<Tone, string> = {
  accent: "var(--accent)",
  amber: "var(--amber)",
  cyan: "var(--cyan)",
};
