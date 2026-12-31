import { announce } from "@atlaskit/pragmatic-drag-and-drop-live-region";
import type { Announcement, Session } from "../internal-types.ts";
import { getSortablePayload } from "../sortable/session.ts";
import { getDefaultAnnouncement } from "./get-default-announcement.ts";
import { getPayload } from "./get-location.ts";

/** Tells screen readers what has happened. */
export function report(session: Session, type: Announcement["type"]) {
  const { over, source, home, withoutPointer } = session;
  const getAnnouncement = withoutPointer?.getAnnouncement() ?? getDefaultAnnouncement;
  const { startIndex, finishIndex } = getSortablePayload(session, getPayload(session));
  announce(
    getAnnouncement({
      type,
      source,
      element: over.sortable.element,
      position: finishIndex + home.dragged.indexOf(home.sourceIndex) + 1,
      count: over.others.length + over.dragged.length,
      startElement: home.sortable.element,
      startPosition: startIndex + 1,
    }),
  );
}
