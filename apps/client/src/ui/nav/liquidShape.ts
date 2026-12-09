// The desktop sidebar's Liquid Glass as a real shape: two capsules (a head that runs to the target
// and a tail that follows just behind) joined by sides that pinch slightly inward — a shallow
// concave waist while they are apart, gone as they meet. The deformation is kept small
// (LIQUID_SHAPE), so the glass stays a recognisable rounded piece. The path is redrawn on each
// frame only while the glass moves; at rest it is a plain rounded rectangle.
import { ref, onBeforeUnmount, type Ref } from "vue";
import { LIQUID_HEAD, LIQUID_SHAPE, LIQUID_TAIL, reducedMotion } from "../motion";
import { isSettled, stepSpring, type SpringState } from "./spring";

export interface Capsule {
  /** Top edge, px. */
  top: number;
  /** Width, px; capsules are centred on the same x. */
  width: number;
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/** The outline of two capsules of height `h` centred on `cx`, joined by concave sides. The waist
 *  narrows with their distance, up to `maxPinch` of the narrower capsule's width. */
export function liquidPath(a: Capsule, b: Capsule, h: number, cx: number, radius: number, maxPinch: number = LIQUID_SHAPE.maxPinch): string {
  const [u, l] = a.top <= b.top ? [a, b] : [b, a];
  const sep = l.top - u.top;
  const r = Math.max(0, Math.min(radius, h / 2, u.width / 2, l.width / 2));
  const pinch = Math.min(maxPinch, (maxPinch * sep) / (h * LIQUID_SHAPE.pinchSpan));
  const waist = Math.min(u.width, l.width) * (1 - pinch);
  const [ul, ur] = [cx - u.width / 2, cx + u.width / 2];
  const [ll, lr] = [cx - l.width / 2, cx + l.width / 2];
  const [ml, mr] = [cx - waist / 2, cx + waist / 2];
  const y0 = u.top + r;
  const y1 = l.top + h - r;
  const ym = (y0 + y1) / 2;
  const half = ym - y0;
  const bottom = l.top + h;
  return [
    `M${f(ul + r)} ${f(u.top)}`,
    `H${f(ur - r)}`,
    `Q${f(ur)} ${f(u.top)} ${f(ur)} ${f(y0)}`,
    `C${f(ur)} ${f(y0 + half * 0.55)} ${f(mr)} ${f(ym - half * 0.45)} ${f(mr)} ${f(ym)}`,
    `C${f(mr)} ${f(ym + half * 0.45)} ${f(lr)} ${f(y1 - half * 0.55)} ${f(lr)} ${f(y1)}`,
    `Q${f(lr)} ${f(bottom)} ${f(lr - r)} ${f(bottom)}`,
    `H${f(ll + r)}`,
    `Q${f(ll)} ${f(bottom)} ${f(ll)} ${f(y1)}`,
    `C${f(ll)} ${f(y1 - half * 0.55)} ${f(ml)} ${f(ym + half * 0.45)} ${f(ml)} ${f(ym)}`,
    `C${f(ml)} ${f(ym - half * 0.45)} ${f(ul)} ${f(y0 + half * 0.55)} ${f(ul)} ${f(y0)}`,
    `Q${f(ul)} ${f(u.top)} ${f(ul + r)} ${f(u.top)}`,
    "Z",
  ].join(" ");
}

/** The tail narrows a little as it falls behind, so the trailing end looks drawn out. */
export const tailWidth = (width: number, sep: number, h: number) =>
  width * (1 - LIQUID_SHAPE.tailNarrow * Math.min(1, sep / (LIQUID_SHAPE.reach * h)));

export interface ShapeSlot {
  top: number;
  height: number;
  width: number;
  cx: number;
}

export interface ShapeParts {
  /** The whole glass; under reduced motion it fades in at the new place instead of moving. */
  root: Ref<SVGSVGElement | null>;
  /** Paths that all take the outline (fill, clip, edge, inner rim). */
  paths: Ref<SVGPathElement | null>[];
  /** Highlights that ride on the head. */
  lights: Ref<SVGGElement | null>;
  /** The sheen that crosses the glass once per move. */
  sheen: Ref<SVGElement | null>;
}

export function useLiquidShape(parts: ShapeParts, radius = 12) {
  const shown = ref(false);
  let head: SpringState = { x: 0, v: 0 };
  let tail: SpringState = { x: 0, v: 0 };
  let slot: ShapeSlot = { top: 0, height: 40, width: 200, cx: 100 };
  let frame = 0;
  let last = 0;
  let sweep: Animation | null = null;

  function draw(): void {
    // However long the jump, the tail is drawn at most half an item behind the head, so the glass
    // only stretches slightly and never smears over the menu.
    const reach = slot.height * LIQUID_SHAPE.reach;
    const tailTop = head.x + Math.max(-reach, Math.min(reach, tail.x - head.x));
    const sep = Math.abs(head.x - tailTop);
    const d = liquidPath({ top: head.x, width: slot.width }, { top: tailTop, width: tailWidth(slot.width, sep, slot.height) },
      slot.height, slot.cx, radius);
    for (const p of parts.paths) p.value?.setAttribute("d", d);
    parts.lights.value?.setAttribute("transform", `translate(${f(slot.cx - slot.width / 2)} ${f(head.x)})`);
  }

  function tick(now: number): void {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    head = stepSpring(head, slot.top, dt, LIQUID_HEAD);
    tail = stepSpring(tail, slot.top, dt, LIQUID_TAIL);
    const done = isSettled(head, slot.top, LIQUID_HEAD) && isSettled(tail, slot.top, LIQUID_TAIL);
    if (done) head = tail = { x: slot.top, v: 0 };
    draw();
    if (done) {
      frame = 0;
      last = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  /** Sends the glass to `next`, or hides it for null. A move continues the running springs, so
   *  quick changes retarget smoothly. */
  function place(next: ShapeSlot | null, animate: boolean): void {
    if (!next) {
      shown.value = false;
      return;
    }
    const wasShown = shown.value;
    const moved = Math.abs(head.x - next.top) > 4;
    slot = next;
    shown.value = true;
    if (!animate || !wasShown || reducedMotion.value) {
      stop();
      head = tail = { x: next.top, v: 0 };
      draw();
      if (animate && wasShown && moved) parts.root.value?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      return;
    }
    if (moved) {
      sweep?.cancel();
      sweep = parts.sheen.value?.animate(
        [{ transform: `translateX(${-slot.width * 0.6}px)` }, { transform: `translateX(${slot.width * 1.1}px)` }],
        { duration: 520, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
      ) ?? null;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  onBeforeUnmount(() => {
    stop();
    sweep?.cancel();
  });

  return { shown, place };
}
