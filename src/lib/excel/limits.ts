export const EXCEL_LIMITS = {
  maxFileSizeBytes: 5 * 1024 * 1024,
  maxRows: 50_000,
  maxColumns: 100,
  previewRows: 10,
} as const;

export const ALLOWED_EXTENSIONS = [".xlsx", ".xls"] as const;