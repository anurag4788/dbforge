"use client";

import Link from "next/link";

import { useExcelStore } from "@/stores/excel-store";
import { FileDropZone } from "./file-drop-zone";
import { SheetPreview, SheetTabs } from "./sheet-preview";

export function ExcelImporter() {
  const status = useExcelStore((s) => s.status);
  const fileName = useExcelStore((s) => s.fileName);
  const workbook = useExcelStore((s) => s.workbook);
  const selectedSheetName = useExcelStore((s) => s.selectedSheetName);
  const error = useExcelStore((s) => s.error);
  const loadFile = useExcelStore((s) => s.loadFile);
  const selectSheet = useExcelStore((s) => s.selectSheet);

  const sheet = workbook?.sheets.find((s) => s.name === selectedSheetName);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-1">
        <Link
          href="/designer"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Designer
        </Link>
        <h1 className="text-2xl font-semibold">Excel to SQL</h1>
        <p className="text-sm text-muted-foreground">
          Choose an Excel file to look at its data. SQL comes in the next steps.
        </p>
      </header>

      <FileDropZone onFile={loadFile} disabled={status === "loading"} />

      {status === "loading" && (
        <p className="text-sm text-muted-foreground">Reading {fileName}...</p>
      )}

      {status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {fileName ? `${fileName}: ` : ""}
          {error}
        </p>
      )}

      {status === "ready" && workbook && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold">{fileName}</h2>
          <SheetTabs
            sheets={workbook.sheets}
            selectedName={selectedSheetName}
            onSelect={selectSheet}
          />
          {sheet && <SheetPreview sheet={sheet} />}
        </section>
      )}
    </div>
  );
}