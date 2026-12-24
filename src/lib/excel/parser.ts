import * as XLSX from "xlsx";

import { EXCEL_LIMITS } from "./limits";

export type CellValue = string | number | boolean | Date | null;

export interface ParsedSheet {
  name: string;
  rows: CellValue[][];
  rowCount: number;
  columnCount: number;
}

export interface ParsedWorkbook {
  sheets: ParsedSheet[];
}

export type ParseResult =
  | { ok: true; workbook: ParsedWorkbook }
  | { ok: false; reason: string };

type SheetResult =
  | { ok: true; sheet: ParsedSheet }
  | { ok: false; reason: string };

function formatLimit(value: number): string {
  return value.toLocaleString("en-US");
}

function cellToValue(cell: XLSX.CellObject | undefined): CellValue {
  if (!cell) return null;

  switch (cell.t) {
    case "n":
      return typeof cell.v === "number" ? cell.v : null;
    case "s":
      return typeof cell.v === "string" && cell.v !== "" ? cell.v : null;
    case "b":
      return typeof cell.v === "boolean" ? cell.v : null;
    case "d":
      return cell.v instanceof Date ? cell.v : null;
    default:
      return null;
  }
}

function readSheet(name: string, worksheet: XLSX.WorkSheet): SheetResult {
  const ref = worksheet["!ref"];
  if (!ref) {
    return { ok: true, sheet: { name, rows: [], rowCount: 0, columnCount: 0 } };
  }

  const range = XLSX.utils.decode_range(ref);

  const height = range.e.r - range.s.r + 1;
  if (height > EXCEL_LIMITS.maxRows) {
    return {
      ok: false,
      reason: `Sheet "${name}" has more than ${formatLimit(EXCEL_LIMITS.maxRows)} rows.`,
    };
  }

  const lastColumn = Math.min(range.e.c, range.s.c + EXCEL_LIMITS.maxColumns);
  const rows: CellValue[][] = [];
  let usedColumns = 0;

  for (let r = range.s.r; r <= range.e.r; r++) {
    const row: CellValue[] = [];
    let lastFilled = -1;

    for (let c = range.s.c; c <= lastColumn; c++) {
      const address = XLSX.utils.encode_cell({ r, c });
      const value = cellToValue(worksheet[address] as XLSX.CellObject | undefined);
      row.push(value);
      if (value !== null) lastFilled = c - range.s.c;
    }

    if (lastFilled === -1) continue;

    usedColumns = Math.max(usedColumns, lastFilled + 1);
    rows.push(row);
  }

  if (usedColumns > EXCEL_LIMITS.maxColumns) {
    return {
      ok: false,
      reason: `Sheet "${name}" has more than ${EXCEL_LIMITS.maxColumns} columns.`,
    };
  }

  return {
    ok: true,
    sheet: {
      name,
      rows: rows.map((row) => row.slice(0, usedColumns)),
      rowCount: rows.length,
      columnCount: usedColumns,
    },
  };
}

export function parseWorkbook(data: ArrayBuffer): ParseResult {
  let workbook: XLSX.WorkBook;

  try {
    workbook = XLSX.read(data, {
      type: "array",
      cellDates: true,
      sheetRows: EXCEL_LIMITS.maxRows + 1,
    });
  } catch {
    return {
      ok: false,
      reason: "The file could not be read. It may be damaged.",
    };
  }

  if (workbook.SheetNames.length === 0) {
    return { ok: false, reason: "The file has no sheets." };
  }

  const sheets: ParsedSheet[] = [];
  for (const name of workbook.SheetNames) {
    const result = readSheet(name, workbook.Sheets[name]);
    if (!result.ok) return result;
    sheets.push(result.sheet);
  }

  return { ok: true, workbook: { sheets } };
}