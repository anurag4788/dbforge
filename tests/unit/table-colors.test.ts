import { describe, expect, it } from "vitest";

import { TABLE_COLORS, colorForTable } from "@/lib/table-colors";

describe("colorForTable", () => {
  it("gives the same color for the same table id", () => {
    expect(colorForTable("abc-123")).toBe(colorForTable("abc-123"));
  });

  it("always gives a color from the palette", () => {
    for (const id of ["a", "b", "c", "d", "", "3b1f-9d2e"]) {
      expect(TABLE_COLORS).toContain(colorForTable(id));
    }
  });
});