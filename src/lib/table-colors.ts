export const TABLE_COLORS = [
  "#6366f1",
  "#0284c7",
  "#0d9488",
  "#059669",
  "#e11d48",
  "#7c3aed",
  "#ea580c",
  "#db2777",
  "#0e7490",
  "#2563eb",
];

export function colorForTable(tableId: string): string {
  let hash = 0;
  for (const char of tableId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return TABLE_COLORS[hash % TABLE_COLORS.length];
}