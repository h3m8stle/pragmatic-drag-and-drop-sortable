export const ROW = 45;

const streets = [
  "Mill Street",
  "Quay Road",
  "Linden Avenue",
  "Station Square",
  "Tannery Lane",
  "Hill Street",
  "Ferry Road",
];
const problems = [
  "Street light is out",
  "Shelter glass is broken",
  "Timetable is unreadable",
  "Bench is loose",
  "Bus stop is blocked by bins",
  "Display is frozen",
];

export const reports = Array.from({ length: 10_000 }, (_, i) => ({
  id: 24_000 - i,
  problem: problems[(i * 7 + (i >> 3)) % problems.length],
  place: `${streets[(i * 5 + (i >> 2)) % streets.length]} ${((i * 37) % 180) + 1}`,
}));

export type Report = (typeof reports)[number];

/** The visible reports, a few around them, and one that always has to be rendered */
export const getRows = (
  list: Report[],
  { scrollTop, height, keptId }: { scrollTop: number; height: number; keptId: number | null },
) => {
  const first = Math.max(0, Math.floor(scrollTop / ROW) - 4);
  const last = Math.min(list.length, Math.ceil((scrollTop + height) / ROW) + 4);
  const indexes = Array.from({ length: last - first }, (_, i) => first + i);
  const kept = keptId === null ? -1 : list.findIndex(({ id }) => id === keptId);
  if (kept !== -1 && (kept < first || kept >= last)) indexes.push(kept);
  return indexes.map((index) => ({ index, ...list[index] }));
};
