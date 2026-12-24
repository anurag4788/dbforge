import type { DataType } from "@/types/database";

import { formatCell } from "./cell-format";
import type { CellValue } from "./parser";

export interface TypeSuggestion {
  dataType: DataType;
  length?: number;
  precision?: number;
  scale?: number;
  hasEmptyCells: boolean;
  reason: string;
}

type FilledValue = Exclude<CellValue, null>;
type TypeChoice = Omit<TypeSuggestion, "hasEmptyCells">;

const INT_MIN = -2_147_483_648;
const INT_MAX = 2_147_483_647;
const TEXT_LENGTH_STEPS = [50, 100, 255];
const MIN_DECIMAL_PRECISION = 10;
const MAX_DECIMAL_PRECISION = 65;
const MAX_DECIMAL_SCALE = 10;

function textChoice(values: FilledValue[], reason: string): TypeChoice {
  let maxLength = 1;
  for (const value of values) {
    maxLength = Math.max(maxLength, formatCell(value).length);
  }

  const step = TEXT_LENGTH_STEPS.find((s) => s >= maxLength);
  if (step === undefined) return { dataType: "TEXT", reason };

  return { dataType: "VARCHAR", length: step, reason };
}

function countDecimals(value: number): number | null {
  const text = String(value);
  if (text.includes("e") || text.includes("E")) return null;

  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

function numberChoice(numbers: number[]): TypeChoice {
  if (numbers.every((n) => Number.isInteger(n))) {
    if (!numbers.every((n) => Number.isSafeInteger(n))) {
      return textChoice(
        numbers,
        "The numbers are too big to keep every digit, so they are stored as text."
      );
    }

    const fitsInt = numbers.every((n) => n >= INT_MIN && n <= INT_MAX);
    return fitsInt
      ? { dataType: "INT", reason: "Whole numbers." }
      : { dataType: "BIGINT", reason: "Whole numbers that do not fit in INT." };
  }

  let scale = 0;
  let integerDigits = 1;

  for (const n of numbers) {
    const decimals = countDecimals(n);
    if (decimals === null || decimals > MAX_DECIMAL_SCALE) {
      return {
        dataType: "DOUBLE",
        reason: "Decimal numbers with very many digits.",
      };
    }
    scale = Math.max(scale, decimals);
    integerDigits = Math.max(
      integerDigits,
      String(Math.trunc(Math.abs(n))).length
    );
  }

  const precision = Math.max(MIN_DECIMAL_PRECISION, integerDigits + scale);
  if (precision > MAX_DECIMAL_PRECISION) {
    return { dataType: "DOUBLE", reason: "The numbers have too many digits." };
  }

  return {
    dataType: "DECIMAL",
    precision,
    scale,
    reason: "Numbers with decimals.",
  };
}

function isMidnight(date: Date): boolean {
  return (
    date.getHours() === 0 && date.getMinutes() === 0 && date.getSeconds() === 0
  );
}

function dateChoice(dates: Date[]): TypeChoice {
  return dates.every(isMidnight)
    ? { dataType: "DATE", reason: "Dates without a time." }
    : { dataType: "DATETIME", reason: "Dates with a time." };
}

export function detectColumnType(values: CellValue[]): TypeSuggestion {
  const filled = values.filter((v): v is FilledValue => v !== null);

  if (filled.length === 0) {
    return {
      dataType: "VARCHAR",
      length: 255,
      hasEmptyCells: true,
      reason: "The column is empty, so text is the safest choice.",
    };
  }

  const hasEmptyCells = filled.length < values.length;

  const numbers = filled.filter((v): v is number => typeof v === "number");
  const booleans = filled.filter((v): v is boolean => typeof v === "boolean");
  const dates = filled.filter((v): v is Date => v instanceof Date);

  let choice: TypeChoice;

  if (numbers.length === filled.length) {
    choice = numberChoice(numbers);
  } else if (booleans.length === filled.length) {
    choice = { dataType: "BOOLEAN", reason: "Only true and false." };
  } else if (dates.length === filled.length) {
    choice = dateChoice(dates);
  } else {
    const allText = filled.every((v) => typeof v === "string");
    choice = textChoice(
      filled,
      allText
        ? "Text values."
        : "The column mixes different kinds of values, so it is stored as text."
    );
  }

  return { ...choice, hasEmptyCells };
}