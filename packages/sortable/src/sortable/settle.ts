import type { ElementEventBasePayload } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import type { Session } from "../internal-types.ts";
import { easing } from "../shared/motion.ts";
import { toTranslate } from "../shared/to-translate.ts";
import { getSourceTarget } from "./area.ts";
import { expandPreviews } from "./preview.ts";
import { end, getSession, getSortablePayload } from "./session.ts";

/** Animates the previews into their new position, then reports the change. */
export function settle(current: Session, payload: ElementEventBasePayload, onFinish?: () => void) {
  const { layer, previews, count, duration, home, over } = current;
  const { state, dragged } = over;

  const finish = () => {
    // Already finished, or the children have changed during the animation
    if (getSession() !== current) return;
    const args = getSortablePayload(current, payload);
    // It can have been registered again in the meantime
    const { sortable } = over;
    end();
    if (state !== "rest") {
      const isMoved = dragged.some((index, place) => index !== args.finishIndex + place);
      if (over !== home) sortable.onInsert?.(args);
      else if (isMoved) sortable.onReorder?.(args);
      sortable.onSettle?.(args);
    }
    onFinish?.();
  };
  current.finish = finish;

  if (!duration) {
    finish();
    return;
  }

  // A stack comes apart, so that every item lands in its own place
  expandPreviews(previews, over);
  if (count) count.style.opacity = "0";

  layer.animate(
    {
      translate: [getComputedStyle(layer).translate, toTranslate(getSourceTarget(over))],
    },
    { duration, easing, fill: "forwards" },
  ).onfinish = finish;
}
