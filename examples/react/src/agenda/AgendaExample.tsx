import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { getSchedule, topics as initialTopics } from "@examples/shared/data/agenda";
import { useState } from "react";
import { DragHandle } from "../shared/DragHandle";
import { MoveMenu } from "../shared/MoveMenu";
import { PersonAvatar } from "../shared/PersonAvatar";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const AgendaExample = () => {
  const [topics, setTopics] = useState(initialTopics);
  const { schedule, startsAt, endsAt } = getSchedule(topics);

  return (
    <main className="agenda-page">
      <h1>Weekly planning</h1>
      <p className="agenda-when">
        Tuesday, {startsAt} to {endsAt}. Drag a topic, and the times follow.
      </p>
      <Sortable
        className="agenda"
        args={{
          onReorder: ({ startIndex, finishIndex }) =>
            setTopics(reorder({ list: topics, startIndex, finishIndex })),
        }}
      >
        {schedule.map((topic, index) => (
          <SortableItem key={topic.id} className="agenda-topic" aria-label={topic.title} hasHandle>
            <DragHandle className="agenda-handle" label={topic.title} />
            <time className="agenda-time">{topic.startsAt}</time>
            <div className="agenda-body">
              <h2 className="agenda-title">{topic.title}</h2>
              {topic.notes && <p className="agenda-notes">{topic.notes}</p>}
            </div>
            <span className="agenda-minutes">{topic.minutes} min</span>
            <PersonAvatar person={topic.person} />
            <MoveMenu label={topic.title} index={index} count={topics.length} />
          </SortableItem>
        ))}
      </Sortable>
    </main>
  );
};
