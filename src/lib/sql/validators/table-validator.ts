import { z } from "zod";

import { RESERVED_WORDS } from "@/lib/sql/reserved-words";
import { isIntegerType } from "@/lib/sql/data-types";
import type { DatabaseColumn, DatabaseSchema } from "@/types/database";
import type { ValidationIssue } from "@/types/validation";

const identifierSchema = z
  .string()
  .min(1, "The name cannot be empty.")
  .max(64, "The name is too long (maximum 64 characters).")
  .regex(
    /^[A-Za-z_][A-Za-z0-9_]*$/,
    "Use only letters, numbers, and _, and do not start with a number."
  )
  .refine(
    (value) => !RESERVED_WORDS.has(value.toUpperCase()),
    "This is a reserved SQL word. Choose another name."
  );

function checkName(name: string): string | null {
  const result = identifierSchema.safeParse(name);
  return result.success ? null : result.error.issues[0].message;
}

function checkInt(
  value: number | undefined,
  min: number,
  max: number,
  missingMessage: string,
  invalidMessage: string
): string | null {
  if (value === undefined) return missingMessage;

  const result = z
    .number()
    .int(invalidMessage)
    .min(min, invalidMessage)
    .max(max, invalidMessage)
    .safeParse(value);

  return result.success ? null : result.error.issues[0].message;
}

function findDuplicateIds(items: { id: string; name: string }[]): Set<string> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.name === "") continue;
    const key = item.name.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const duplicates = new Set<string>();
  for (const item of items) {
    if ((counts.get(item.name.toLowerCase()) ?? 0) > 1) {
      duplicates.add(item.id);
    }
  }
  return duplicates;
}

function columnProblems(column: DatabaseColumn): string[] {
  const problems: string[] = [];

  const nameProblem = checkName(column.name);
  if (nameProblem) problems.push(nameProblem);

  if (column.dataType === "VARCHAR") {
    const p = checkInt(
      column.length,
      1,
      16383,
      "VARCHAR needs a length.",
      "VARCHAR length must be a whole number from 1 to 16383."
    );
    if (p) problems.push(p);
  }

  if (column.dataType === "CHAR") {
    const p = checkInt(
      column.length,
      1,
      255,
      "CHAR needs a length.",
      "CHAR length must be a whole number from 1 to 255."
    );
    if (p) problems.push(p);
  }

  if (column.dataType === "DECIMAL") {
    const precisionProblem = checkInt(
      column.precision,
      1,
      65,
      "DECIMAL needs a precision.",
      "DECIMAL precision must be a whole number from 1 to 65."
    );
    const scaleProblem = checkInt(
      column.scale,
      0,
      30,
      "DECIMAL needs a scale.",
      "DECIMAL scale must be a whole number from 0 to 30."
    );
    if (precisionProblem) problems.push(precisionProblem);
    if (scaleProblem) problems.push(scaleProblem);

    if (
      !precisionProblem &&
      !scaleProblem &&
      (column.scale ?? 0) > (column.precision ?? 0)
    ) {
      problems.push("DECIMAL scale cannot be bigger than precision.");
    }
  }

  if (column.isAutoIncrement) {
    if (!isIntegerType(column.dataType)) {
      problems.push("AUTO_INCREMENT works only with integer types.");
    }
    if (!column.isPrimaryKey && !column.isUnique) {
      problems.push("AUTO_INCREMENT needs a primary key or unique column.");
    }
  }

  return problems;
}

export function validateTables(schema: DatabaseSchema): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const duplicateTableIds = findDuplicateIds(schema.tables);

  for (const table of schema.tables) {
    const tableLabel = table.name === "" ? "(unnamed table)" : table.name;

    const tableNameProblem = checkName(table.name);
    if (tableNameProblem) {
      issues.push({
        id: `table:${table.id}:name`,
        tableId: table.id,
        message: `Table ${tableLabel}: ${tableNameProblem}`,
      });
    }

    if (duplicateTableIds.has(table.id)) {
      issues.push({
        id: `table:${table.id}:duplicate`,
        tableId: table.id,
        message: `Table ${tableLabel}: another table has the same name.`,
      });
    }

    const duplicateColumnIds = findDuplicateIds(table.columns);

    for (const column of table.columns) {
      const columnLabel = `${tableLabel}.${column.name === "" ? "(unnamed column)" : column.name}`;

      columnProblems(column).forEach((problem, index) => {
        issues.push({
          id: `column:${column.id}:${index}`,
          tableId: table.id,
          columnId: column.id,
          message: `${columnLabel}: ${problem}`,
        });
      });

      if (duplicateColumnIds.has(column.id)) {
        issues.push({
          id: `column:${column.id}:duplicate`,
          tableId: table.id,
          columnId: column.id,
          message: `${columnLabel}: another column in this table has the same name.`,
        });
      }
    }

    const autoIncrementCount = table.columns.filter(
      (c) => c.isAutoIncrement
    ).length;
    if (autoIncrementCount > 1) {
      issues.push({
        id: `table:${table.id}:auto-increment`,
        tableId: table.id,
        message: `Table ${tableLabel}: only one AUTO_INCREMENT column is allowed.`,
      });
    }
  }

  return issues;
}