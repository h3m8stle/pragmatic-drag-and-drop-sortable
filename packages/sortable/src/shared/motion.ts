const durationMs = 200;

export const easing = "ease";

export function getDuration() {
  const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return isMotionReduced ? 0 : durationMs;
}
