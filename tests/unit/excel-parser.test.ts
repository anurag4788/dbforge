import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import { parseWorkbook, type ParseResult } from "@/lib/excel/parser";

function makeFile(sheets: Record<string, unknown[][]>): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

function parseOk(sheets: Record<string, unknown[][]>) {
  const result = parseWorkbook(makeFile(sheets));
  if (!result.ok) throw new Error(`Expected a workbook but got: ${result.reason}`);
  return result.workbook;
}

function parseFail(result: ParseResult, partOfReason: string) {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.reason).toContain(partOfReason);
  }
}

describe("parseWorkbook", () => {
  it("reads the sheet name, rows, and sizes", () => {
    const workbook = parseOk({
      people: [
        ["id", "name"],
        [1, "John"],
        [2, "Alex"],
      ],
    });

    const sheet = workbook.sheets[0];
    expect(sheet.name).toBe("people");
    expect(sheet.rows).toEqual([
      ["id", "name"],
      [1, "John"],
      [2, "Alex"],
    ]);
    expect(sheet.rowCount).toBe(3);
    expect(sheet.columnCount).toBe(2);
  });

  it("keeps numbers, text and booleans as they are", () => {
    const workbook = parseOk({ data: [[1.5, "text", true, false]] });
    expect(workbook.sheets[0].rows[0]).toEqual([1.5, "text", true, false]);
  });

  it("keeps text that starts with zeros", () => {
    const workbook = parseOk({ data: [["00123"]] });
    expect(workbook.sheets[0].rows[0][0]).toBe("00123");
  });

  it("turns empty cells into null and makes every row the same width", () => {
    const workbook = parseOk({ data: [[1, null, 3], [4]] });
    expect(workbook.sheets[0].rows).toEqual([
      [1, null, 3],
      [4, null, null],
    ]);
    expect(workbook.sheets[0].columnCount).toBe(3);
  });

  it("skips rows that are completely empty", () => {
    const workbook = parseOk({ data: [[1], [], [2]] });
    expect(workbook.sheets[0].rows).toEqual([[1], [2]]);
    expect(workbook.sheets[0].rowCount).toBe(2);
  });

  it("reads an empty sheet as zero rows and zero columns", () => {
    const workbook = parseOk({ empty: [] });
    expect(workbook.sheets[0].rows).toEqual([]);
    expect(workbook.sheets[0].rowCount).toBe(0);
    expect(workbook.sheets[0].columnCount).toBe(0);
  });

  it("keeps the order of the sheets", () => {
    const workbook = parseOk({ first: [[1]], second: [[2]] });
    expect(workbook.sheets.map((s) => s.name)).toEqual(["first", "second"]);
  });

  it("rejects a sheet with more than 100 columns", () => {
    const wide = [Array.from({ length: 101 }, (_, i) => i + 1)];
    parseFail(parseWorkbook(makeFile({ wide })), "100 columns");
  });

  it("rejects a sheet with more than 50,000 rows", () => {
    const tall = Array.from({ length: 50_001 }, (_, i) => [i]);
    parseFail(parseWorkbook(makeFile({ tall })), "50,000 rows");
  });
});