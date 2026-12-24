import { beforeEach, describe, expect, it } from "vitest";

import { useExcelStore } from "@/stores/excel-store";
import { makeXlsx } from "../helpers/excel-builders";

const initialState = useExcelStore.getState();
const state = () => useExcelStore.getState();

beforeEach(() => {
  useExcelStore.setState(initialState, true);
});

function xlsxFile(name: string, sheets: Record<string, unknown[][]>): File {
  return new File([makeXlsx(sheets)], name);
}

describe("excel store", () => {
  it("loads a valid file and selects the first sheet", async () => {
    await state().loadFile(
      xlsxFile("people.xlsx", { people: [["id"], [1]], other: [["x"]] })
    );

    expect(state().status).toBe("ready");
    expect(state().fileName).toBe("people.xlsx");
    expect(state().workbook?.sheets).toHaveLength(2);
    expect(state().selectedSheetName).toBe("people");
    expect(state().error).toBeNull();
  });

  it("shows an error for a file type that is not supported", async () => {
    await state().loadFile(new File(["a,b"], "data.csv"));

    expect(state().status).toBe("error");
    expect(state().error).toContain(".xlsx");
    expect(state().workbook).toBeNull();
  });

  it("shows an error when the sheet is too wide", async () => {
    const wide = [Array.from({ length: 101 }, (_, i) => i + 1)];
    await state().loadFile(xlsxFile("wide.xlsx", { wide }));

    expect(state().status).toBe("error");
    expect(state().error).toContain("100 columns");
  });

  it("changes the selected sheet", async () => {
    await state().loadFile(xlsxFile("a.xlsx", { one: [[1]], two: [[2]] }));

    state().selectSheet("two");

    expect(state().selectedSheetName).toBe("two");
  });

  it("clears the old result when a new file fails", async () => {
    await state().loadFile(xlsxFile("a.xlsx", { one: [[1]] }));
    expect(state().status).toBe("ready");

    await state().loadFile(new File(["x"], "notes.txt"));

    expect(state().status).toBe("error");
    expect(state().workbook).toBeNull();
    expect(state().selectedSheetName).toBeNull();
  });

  it("goes back to the start with reset", async () => {
    await state().loadFile(xlsxFile("a.xlsx", { one: [[1]] }));

    state().reset();

    expect(state().status).toBe("idle");
    expect(state().fileName).toBeNull();
    expect(state().workbook).toBeNull();
  });
});