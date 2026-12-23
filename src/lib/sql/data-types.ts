import type { DatabaseColumn, DataType } from "@/types/database";

export const DATA_TYPES: DataType[] = [
  "INT",
  "BIGINT",
  "SMALLINT",
  "VARCHAR",
  "CHAR",
  "TEXT",
  "BOOLEAN",
  "DATE",
  "DATETIME",
  "TIMESTAMP",
  "DECIMAL",
  "FLOAT",
  "DOUBLE",
];

export function typeUsesLength(type: DataType): boolean {
  return type === "VARCHAR" || type === "CHAR";
}

export function typeUsesPrecision(type: DataType): boolean {
  return type === "DECIMAL";
}

export function isIntegerType(type: DataType): boolean {
  return type === "INT" || type === "BIGINT" || type === "SMALLINT";
}

export function getTypeDefaults(
  type: DataType
): Pick<DatabaseColumn, "length" | "precision" | "scale"> {
  if (type === "VARCHAR") {
    return { length: 255, precision: undefined, scale: undefined };
  }
  if (type === "CHAR") {
    return { length: 1, precision: undefined, scale: undefined };
  }
  if (type === "DECIMAL") {
    return { length: undefined, precision: 10, scale: 2 };
  }
  return { length: undefined, precision: undefined, scale: undefined };
}