export const people = {
  linh: { name: "Linh Tran", initials: "LT", color: "#a8442f" },
  marek: { name: "Marek Nowak", initials: "MN", color: "#2f6690" },
  ada: { name: "Ada Okafor", initials: "AO", color: "#6b4c9a" },
  jonas: { name: "Jonas Berg", initials: "JB", color: "#4f6d1f" },
} as const;

export type PersonId = keyof typeof people;
