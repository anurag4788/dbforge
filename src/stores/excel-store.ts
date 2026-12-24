import { create } from "zustand";

import { checkExcelFile } from "@/lib/excel/file-checks";
import { parseWorkbook, type ParsedWorkbook } from "@/lib/excel/parser";

type Status = "idle" | "loading" | "ready" | "error";

interface ExcelState {
  status: Status;
  fileName: string | null;
  workbook: ParsedWorkbook | null;
  selectedSheetName: string | null;
  error: string | null;

  loadFile: (file: File) => Promise<void>;
  selectSheet: (sheetName: string) => void;
  reset: () => void;
}

const initialData: Pick<
  ExcelState,
  "status" | "fileName" | "workbook" | "selectedSheetName" | "error"
> = {
  status: "idle",
  fileName: null,
  workbook: null,
  selectedSheetName: null,
  error: null,
};

export const useExcelStore = create<ExcelState>((set) => ({
  ...initialData,

  loadFile: async (file) => {
    const check = checkExcelFile(file);
    if (!check.ok) {
      set({
        ...initialData,
        status: "error",
        fileName: file.name,
        error: check.reason,
      });
      return;
    }

    set({ ...initialData, status: "loading", fileName: file.name });
    await new Promise((resolve) => setTimeout(resolve, 0));

    let buffer: ArrayBuffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      set({
        ...initialData,
        status: "error",
        fileName: file.name,
        error: "The file could not be opened.",
      });
      return;
    }

    const result = parseWorkbook(buffer);
    if (!result.ok) {
      set({
        ...initialData,
        status: "error",
        fileName: file.name,
        error: result.reason,
      });
      return;
    }

    set({
      status: "ready",
      fileName: file.name,
      workbook: result.workbook,
      selectedSheetName: result.workbook.sheets[0].name,
      error: null,
    });
  },

  selectSheet: (sheetName) => set({ selectedSheetName: sheetName }),

  reset: () => set({ ...initialData }),
}));