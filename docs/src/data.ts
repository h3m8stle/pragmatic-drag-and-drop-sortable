export const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export const examples = [
  { id: "board", name: "Board", text: "Cards across columns, with a selection and a limit" },
  { id: "agenda", name: "Agenda", text: "Different heights, moved by a handle" },
  { id: "palette", name: "Palette", text: "A grid with any number of columns" },
  { id: "route", name: "Route", text: "Items that wrap, with pinned ends" },
  { id: "form", name: "Form", text: "Copy from a toolbox into a list" },
  { id: "on-call", name: "On call", text: "Table rows, with a menu to move them" },
  { id: "pages", name: "Pages", text: "A tree, with depth from dragging sideways" },
  { id: "reports", name: "Reports", text: "10,000 items, only the visible ones rendered" },
] as const;

export type ExampleId = (typeof examples)[number]["id"];
