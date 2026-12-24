"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";

import { EXCEL_LIMITS } from "@/lib/excel/limits";

export function FileDropZone({
  onFile,
  disabled,
}: {
  onFile: (file: File) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const maxMb = EXCEL_LIMITS.maxFileSizeBytes / (1024 * 1024);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) onFile(file);
  }

  function openPicker() {
    if (!disabled) inputRef.current?.click();
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={disabled}
      onClick={openPicker}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPicker();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
        isDragging ? "border-sky-400 bg-sky-400/10" : "border-border"
      } ${disabled ? "cursor-not-allowed opacity-60" : "hover:border-muted-foreground"}`}
    >
      <Upload className="size-8 text-muted-foreground" />
      <p className="text-sm font-medium">
        Drop an Excel file here, or click to choose one
      </p>
      <p className="text-xs text-muted-foreground">
        .xlsx or .xls, up to {maxMb} MB. The file is read in your browser and is
        not uploaded anywhere.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}