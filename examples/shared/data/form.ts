export type Kind = "text" | "email" | "date" | "choice";

export type Field = { id: number; kind: Kind; label: string };

export const kinds: Record<Kind, { name: string; example: string }> = {
  text: { name: "Short text", example: "Text" },
  email: { name: "Email", example: "name@example.com" },
  date: { name: "Date", example: "DD/MM/YYYY" },
  choice: { name: "Choice", example: "Pick one" },
};

export const fields: Field[] = [
  { id: 1, kind: "text", label: "What did you lose?" },
  { id: 2, kind: "date", label: "When was it?" },
  { id: 3, kind: "email", label: "Where can we reach you?" },
];

let nextId = fields.length + 1;

export const createField = (kind: Kind): Field => ({
  id: nextId++,
  kind,
  label: `New ${kinds[kind].name.toLowerCase()} field`,
});
