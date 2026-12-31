import type { PersonId } from "./people";

export const labels = {
  bug: { name: "Bug", color: "light-dark(#b3361e, #f0907c)" },
  design: { name: "Design", color: "light-dark(#6b4c9a, #bea5e4)" },
  payments: { name: "Payments", color: "light-dark(#8a5a00, #e0b45c)" },
  maps: { name: "Maps", color: "light-dark(#1f6391, #83bde4)" },
} as const;

export type CardData = {
  id: string;
  title: string;
  label: keyof typeof labels;
  person: PersonId;
  due?: string;
};

export type ColumnData = {
  id: string;
  title: string;
  /** The most cards that can be in this column */
  limit?: number;
  cards: CardData[];
};

export const createColumns = (): ColumnData[] => [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "NB-142",
        title: "Seat map loses the selection after rotating the phone",
        label: "bug",
        person: "marek",
        due: "12 Feb",
      },
      {
        id: "NB-147",
        title: "Show platform changes on the ticket",
        label: "design",
        person: "ada",
      },
      {
        id: "NB-131",
        title:
          "Let people split a group fare between several cards, and pay for only their own seat",
        label: "payments",
        person: "linh",
        due: "14 Feb",
      },
      {
        id: "NB-150",
        title: "Walking directions to replacement stops",
        label: "maps",
        person: "jonas",
      },
      { id: "NB-138", title: "Refund email is sent twice", label: "bug", person: "linh" },
      {
        id: "NB-153",
        title: "Offline timetable for the airport lines",
        label: "maps",
        person: "marek",
      },
      {
        id: "NB-155",
        title: "Larger departure times for low vision",
        label: "design",
        person: "ada",
      },
    ],
  },
  {
    id: "doing",
    title: "In progress",
    cards: [
      {
        id: "NB-128",
        title: "Live bus position while waiting at the stop",
        label: "maps",
        person: "jonas",
        due: "7 Feb",
      },
      {
        id: "NB-144",
        title: "Night fare is missing from the receipt",
        label: "payments",
        person: "linh",
      },
      {
        id: "NB-136",
        title: "Dark ticket screen that scanners can still read at full brightness",
        label: "design",
        person: "ada",
        due: "10 Feb",
      },
    ],
  },
  {
    id: "review",
    title: "In review",
    limit: 3,
    cards: [
      {
        id: "NB-125",
        title: "Search finds stops by their old names",
        label: "maps",
        person: "marek",
      },
      {
        id: "NB-140",
        title: "App freezes when Bluetooth is off",
        label: "bug",
        person: "jonas",
        due: "6 Feb",
      },
    ],
  },
  { id: "blocked", title: "Blocked", cards: [] },
  {
    id: "done",
    title: "Done",
    cards: [
      { id: "NB-119", title: "Pay with a saved card", label: "payments", person: "linh" },
      { id: "NB-122", title: "New stop icons", label: "design", person: "ada" },
    ],
  },
];

/** Titles of the other columns that have space for one more card */
export const getOtherLists = (columns: ColumnData[], columnId: string) =>
  columns
    .filter(({ id, limit, cards }) => id !== columnId && (!limit || cards.length < limit))
    .map(({ title }) => title);
