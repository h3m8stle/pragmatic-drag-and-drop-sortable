import type { Area, Session } from "../internal-types.ts";
import { easing } from "../shared/motion.ts";
import { toTranslate } from "../shared/to-translate.ts";
import { getTarget } from "./area.ts";

// The previews are added to `<body>`, so they don't inherit these from the container
const inheritedStyles = [
  "color",
  "font",
  "letterSpacing",
  "listStyle",
  "textAlign",
  "whiteSpace",
] as const;

const stackOffset = 5;
const stackLimit = 2;

/** Scroll positions are not cloned. */
function copyScroll(from: HTMLElement, to: HTMLElement) {
  const copies = to.querySelectorAll("*");
  from.querySelectorAll("*").forEach(({ scrollTop, scrollLeft }, index) => {
    if (!scrollTop && !scrollLeft) return;
    copies[index].scrollTo({
      top: scrollTop,
      left: scrollLeft,
      behavior: "instant",
    });
  });
}

/** A row only looks like a row inside of a table, with the same column widths. */
function wrapRow(row: HTMLElement, copy: HTMLElement) {
  const table = row.closest("table");
  const section = row.parentElement;
  if (!table || !section) return copy;

  Array.from(row.children).forEach((cell, index) => {
    Object.assign((copy.children[index] as HTMLElement).style, {
      boxSizing: "border-box",
      width: `${cell.getBoundingClientRect().width}px`,
    });
  });
  const tableCopy = table.cloneNode(false) as HTMLElement;
  const sectionCopy = section.cloneNode(false) as HTMLElement;
  [tableCopy, sectionCopy].forEach((element) => element.removeAttribute("id"));
  tableCopy.style.tableLayout = "fixed";
  sectionCopy.append(copy);
  tableCopy.append(sectionCopy);
  return tableCopy;
}

export function createPreviews({
  items,
  templates,
  duration,
  isStacked,
}: {
  items: HTMLElement[];
  templates: HTMLElement[];
  duration: number;
  isStacked: boolean;
}) {
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  // The top layer is above everything else, including modal dialogs
  const hasTopLayer = typeof layer.showPopover === "function";
  if (hasTopLayer) layer.setAttribute("popover", "manual");
  Object.assign(layer.style, {
    // Resets what browsers do for popovers
    border: "none",
    padding: "0",
    margin: "0",
    overflow: "visible",
    color: "inherit",
    background: "transparent",
    width: "auto",
    height: "auto",

    position: "fixed",
    inset: "0 auto auto 0",
    zIndex: "2147483647",
    pointerEvents: "none",
    willChange: "translate",
  });
  document.body.append(layer);
  if (hasTopLayer) layer.showPopover();

  const previews = items.map((item, index) => {
    const { width, height } = item.getBoundingClientRect();
    const copy = templates[index].cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    const preview = item instanceof HTMLTableRowElement ? wrapRow(item, copy) : copy;
    Object.assign(preview.style, {
      position: "absolute",
      inset: "0 auto auto 0",
      boxSizing: "border-box",
      width: `${width}px`,
      height: `${height}px`,
      maxWidth: "none",
      maxHeight: "none",
      margin: "0",
      transition: ["translate", "width", "height", "opacity"]
        .map((property) => `${property} ${duration}ms ${easing}`)
        .join(),
    });
    layer.append(preview);

    const original = getComputedStyle(item);
    const current = getComputedStyle(copy);
    inheritedStyles.forEach((property) => {
      if (current[property] !== original[property]) {
        copy.style[property] = original[property];
      }
    });
    // Added last, so that styles for the preview are not seen as a difference
    preview.setAttribute("data-sortable-preview", "");
    copyScroll(item, copy);
    return preview;
  });

  return { layer, previews, count: isStacked ? createCount(layer, items.length) : null };
}

function createCount(layer: HTMLElement, value: number) {
  const count = document.createElement("div");
  count.setAttribute("data-sortable-count", "");
  count.textContent = String(value);
  Object.assign(count.style, {
    position: "absolute",
    top: "0",
    transform: "translate(-50%, -50%)",
    zIndex: String(value + 1),
  });
  layer.append(count);
  return count;
}

/** Lays out the previews the way that the items will be in `area`. */
export function expandPreviews(previews: HTMLElement[], area: Area) {
  const source = getTarget(area, area.sourceIndex);
  previews.forEach(({ style }, place) => {
    const { x, y, width, height } = getTarget(area, area.dragged[place]);
    style.translate = toTranslate({ x: x - source.x, y: y - source.y });
    style.width = `${width}px`;
    style.height = `${height}px`;
    style.opacity = "";
    style.clipPath = "";
  });
}

/** Puts the previews behind the one under the pointer. Only the first few are visible. */
function stackPreviews(previews: HTMLElement[], area: Area) {
  const source = getTarget(area, area.sourceIndex);
  const sourcePlace = area.dragged.indexOf(area.sourceIndex);
  let depth = 0;
  previews.forEach(({ style }, place) => {
    const isSource = place === sourcePlace;
    if (!isSource) depth++;
    const level = isSource ? 0 : depth;
    const offset = Math.min(level, stackLimit) * stackOffset;

    // The bottoms are aligned, so that only the edges are visible and no cut off text.
    // Higher items would stick out at the top.
    const height = Math.max(source.height, area.rects[area.dragged[place]].height);
    const excess = height - source.height;
    style.translate = toTranslate({ x: offset, y: offset - excess });
    style.width = `${source.width}px`;
    style.height = `${height}px`;
    // Leaves space for a shadow on the other sides
    style.clipPath = excess ? `inset(${excess}px -100px -100px)` : "";
    style.zIndex = String(previews.length - level);
    style.opacity = level > stackLimit ? "0" : "";
  });
}

export function arrangePreviews({ previews, count, over }: Session) {
  if (!count) {
    expandPreviews(previews, over);
    return;
  }
  stackPreviews(previews, over);
  count.style.left = `${getTarget(over, over.sourceIndex).width}px`;
}
