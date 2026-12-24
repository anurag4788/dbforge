import { describe, expect, it } from "vitest";

import { columnLabel } from "@/lib/excel/column-label";

describe("columnLabel", () => {
  it("uses single letters for the first 26 columns", () => {
    expect(columnLabel(0)).toBe("A");
    expect(columnLabel(25)).toBe("Z");
  });

  it("continues with AA, AB, like Excel", () => {
    expect(columnLabel(26)).toBe("AA");
    expect(columnLabel(27)).toBe("AB");
    expect(columnLabel(701)).toBe("ZZ");
    expect(columnLabel(702)).toBe("AAA");
  });
});