import type { CellValue } from "./parser";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatCell(value: CellValue): string {
  if (value === null) return "";

  if (value instanceof Date) {
    const date = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
    const hasTime =
      value.getHours() !== 0 ||
      value.getMinutes() !== 0 ||
      value.getSeconds() !== 0;

    return hasTime
      ? `${date} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`
      : date;
  }

  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";

  return String(value);
}