import { describe, expect, it } from "vitest";

import { formatCell } from "@/lib/excel/cell-format";

describe("formatCell", () => {
  it("shows an empty cell as an empty text", () => {
    expect(formatCell(null)).toBe("");
  });

  it("shows text and numbers as they are", () => {
    expect(formatCell("O'Brien")).toBe("O'Brien");
    expect(formatCell(1200.5)).toBe("1200.5");
  });

  it("shows booleans as TRUE and FALSE", () => {
    expect(formatCell(true)).toBe("TRUE");
    expect(formatCell(false)).toBe("FALSE");
  });

  it("shows a date without a time as YYYY-MM-DD", () => {
    expect(formatCell(new Date(2024, 0, 15))).toBe("2024-01-15");
  });

  it("shows the time when the date has one", () => {
    expect(formatCell(new Date(2024, 0, 15, 13, 45, 10))).toBe(
      "2024-01-15 13:45:10"
    );
  });
});