"use client";

import { Button } from "@/components/ui/button";
import { formatCell } from "@/lib/excel/cell-format";
import { columnLabel } from "@/lib/excel/column-label";
import { EXCEL_LIMITS } from "@/lib/excel/limits";
import type { ParsedSheet } from "@/lib/excel/parser";

export function SheetTabs({
  sheets,
  selectedName,
  onSelect,
}: {
  sheets: ParsedSheet[];
  selectedName: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {sheets.map((sheet) => (
        <Button
          key={sheet.name}
          size="sm"
          variant={sheet.name === selectedName ? "default" : "outline"}
          onClick={() => onSelect(sheet.name)}
        >
          {sheet.name}
          <span className="text-xs opacity-70">
            {sheet.rowCount} × {sheet.columnCount}
          </span>
        </Button>
      ))}
    </div>
  );
}

export function SheetPreview({ sheet }: { sheet: ParsedSheet }) {
  if (sheet.rowCount === 0) {
    return (
      <p className="rounded-md border p-4 text-sm text-muted-foreground">
        This sheet is empty.
      </p>
    );
  }

  const previewRows = sheet.rows.slice(0, EXCEL_LIMITS.previewRows);

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {sheet.rowCount} rows × {sheet.columnCount} columns. Showing the first{" "}
        {previewRows.length} rows.
      </p>

      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2 text-left font-normal">#</th>
              {Array.from({ length: sheet.columnCount }, (_, index) => (
                <th key={index} className="px-3 py-2 text-left font-medium">
                  {columnLabel(index)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t">
                <td className="px-3 py-1.5 text-xs text-muted-foreground">
                  {rowIndex + 1}
                </td>
                {row.map((value, columnIndex) => (
                  <td key={columnIndex} className="whitespace-nowrap px-3 py-1.5">
                    {value === null ? (
                      <span className="italic text-muted-foreground/50">
                        empty
                      </span>
                    ) : (
                      formatCell(value)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}