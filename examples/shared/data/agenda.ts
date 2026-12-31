import type { PersonId } from "./people";

export type Topic = {
  id: string;
  title: string;
  notes?: string;
  minutes: number;
  person: PersonId;
};

const START = 10 * 60;

export const topics: Topic[] = [
  { id: "numbers", title: "Numbers from last week", minutes: 5, person: "linh" },
  {
    id: "launch",
    title: "Airport line launch",
    notes: "Signs are printed, but two drivers still need training. Decide if we move the date.",
    minutes: 15,
    person: "marek",
  },
  {
    id: "refunds",
    title: "Duplicate refund emails",
    notes: "38 people were affected.",
    minutes: 10,
    person: "linh",
  },
  {
    id: "research",
    title: "What we heard at the stops",
    notes:
      "Ada spoke to 14 people on Saturday night. Most of them check the app only once, before leaving. Nobody noticed the new delay banner.",
    minutes: 20,
    person: "ada",
  },
  { id: "hiring", title: "Hiring for the maps team", minutes: 5, person: "jonas" },
];

const formatTime = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

/** Adds the start time to every topic, and tells when the meeting starts and ends */
export const getSchedule = (list: Topic[]) => {
  let time = START;
  const schedule = list.map((topic) => {
    const startsAt = formatTime(time);
    time += topic.minutes;
    return { ...topic, startsAt };
  });
  return { schedule, startsAt: formatTime(START), endsAt: formatTime(time) };
};
