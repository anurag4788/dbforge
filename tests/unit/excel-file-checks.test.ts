import { describe, expect, it } from "vitest";

import { checkExcelFile } from "@/lib/excel/file-checks";
import { EXCEL_LIMITS } from "@/lib/excel/limits";

describe("checkExcelFile", () => {
  it("accepts .xlsx and .xls, ignoring upper and lower case", () => {
    expect(checkExcelFile({ name: "data.xlsx", size: 100 })).toEqual({ ok: true });
    expect(checkExcelFile({ name: "old.xls", size: 100 })).toEqual({ ok: true });
    expect(checkExcelFile({ name: "DATA.XLSX", size: 100 })).toEqual({ ok: true });
  });

  it("rejects other file types", () => {
    for (const name of ["data.csv", "notes.txt", "photo.png", "noextension"]) {
      const result = checkExcelFile({ name, size: 100 });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toContain(".xlsx");
      }
    }
  });

  it("rejects an empty file", () => {
    const result = checkExcelFile({ name: "data.xlsx", size: 0 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("empty");
    }
  });

  it("rejects a file that is too big", () => {
    const result = checkExcelFile({
      name: "data.xlsx",
      size: EXCEL_LIMITS.maxFileSizeBytes + 1,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("too big");
    }
  });

  it("accepts a file exactly at the size limit", () => {
    const result = checkExcelFile({
      name: "data.xlsx",
      size: EXCEL_LIMITS.maxFileSizeBytes,
    });
    expect(result).toEqual({ ok: true });
  });
});