import { ALLOWED_EXTENSIONS, EXCEL_LIMITS } from "./limits";

export type FileCheckResult = { ok: true } | { ok: false; reason: string };

export function checkExcelFile(file: {
  name: string;
  size: number;
}): FileCheckResult {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((extension) =>
    lowerName.endsWith(extension)
  );

  if (!hasAllowedExtension) {
    return { ok: false, reason: "Only .xlsx and .xls files are supported." };
  }

  if (file.size === 0) {
    return { ok: false, reason: "The file is empty." };
  }

  if (file.size > EXCEL_LIMITS.maxFileSizeBytes) {
    const maxMb = EXCEL_LIMITS.maxFileSizeBytes / (1024 * 1024);
    return {
      ok: false,
      reason: `The file is too big. The limit is ${maxMb} MB.`,
    };
  }

  return { ok: true };
}