/** Scrolls all containers of `element`, until the given area of the viewport is visible. */
export function scrollIntoView(
  element: HTMLElement,
  getArea: () => { x: number; y: number; width: number; height: number },
) {
  const margin = 12;

  function getScrollBy(start: number, size: number, min: number, max: number) {
    if (start < min + margin) return start - min - margin;
    const overflow = start + size - max + margin;
    // Items that don't fit are aligned to the start
    return overflow > 0 ? Math.min(overflow, start - min - margin) : 0;
  }

  for (
    let container: HTMLElement | null = element;
    container;
    container = container.parentElement
  ) {
    const isRoot = container === document.documentElement;
    const { overflowX, overflowY } = getComputedStyle(container);
    const canScroll = (overflow: string) => /auto|scroll/.test(overflow) || isRoot;
    if (!canScroll(overflowX) && !canScroll(overflowY)) continue;

    const { left, top, right, bottom } = isRoot
      ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      : container.getBoundingClientRect();
    const { x, y, width, height } = getArea();
    container.scrollBy({
      left: canScroll(overflowX) ? getScrollBy(x, width, left, right) : 0,
      top: canScroll(overflowY) ? getScrollBy(y, height, top, bottom) : 0,
      behavior: "instant",
    });
  }
}
