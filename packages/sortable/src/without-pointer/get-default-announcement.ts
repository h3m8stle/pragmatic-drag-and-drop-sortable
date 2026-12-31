import type { Announcement } from "../internal-types.ts";

function getLabel(element: HTMLElement) {
  const labelledBy = element.getAttribute("aria-labelledby");
  const label = labelledBy && document.getElementById(labelledBy)?.textContent;
  return (element.getAttribute("aria-label") ?? label ?? "").trim();
}

function getName(item: HTMLElement) {
  const firstLine = item.innerText.split("\n").find((line) => line.trim()) ?? "";
  return getLabel(item) || firstLine.replace(/\s+/g, " ").trim() || "Item";
}

export function getDefaultAnnouncement({
  type,
  source,
  element,
  position,
  count,
  startElement,
  startPosition,
}: Announcement) {
  const name = getName(source.element);
  const isOtherList = element !== startElement;
  const list = isOtherList && getLabel(element) ? ` in ${getLabel(element)}` : "";
  const place = `position ${position} of ${count}${list}`;

  switch (type) {
    case "lift":
      return `Picked up ${name}, ${place}. Use the arrow keys to move, Space to drop, Escape to cancel.`;
    case "move":
      return `Position ${position} of ${count}${list}.`;
    case "cancel":
      return `Cancelled. ${name} is back at ${place}.`;
    case "drop": {
      if (!isOtherList && position === startPosition) return `${name} is still at ${place}.`;
      const start = isOtherList && getLabel(startElement) ? ` in ${getLabel(startElement)}` : "";
      return `Moved ${name} from position ${startPosition}${start} to ${place}.`;
    }
  }
}
