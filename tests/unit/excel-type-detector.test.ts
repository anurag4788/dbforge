import { describe, expect, it } from "vitest";

import { detectColumnType } from "@/lib/excel/type-detector";

describe("detectColumnType: numbers", () => {
  it("suggests INT for whole numbers", () => {
    expect(detectColumnType([100, 200, 300])).toMatchObject({
      dataType: "INT",
    });
  });

  it("suggests INT for negative whole numbers", () => {
    expect(detectColumnType([-5, 10, -2000])).toMatchObject({
      dataType: "INT",
    });
  });

  it("suggests BIGINT for whole numbers bigger than INT", () => {
    expect(detectColumnType([1, 3_000_000_000])).toMatchObject({
      dataType: "BIGINT",
    });
  });

  it("uses text for whole numbers that are too big to keep exactly", () => {
    expect(detectColumnType([1e20])).toMatchObject({ dataType: "VARCHAR" });
  });

  it("suggests DECIMAL(10,2) for money-like numbers", () => {
    expect(detectColumnType([12.5, 99.99, 1500])).toMatchObject({
      dataType: "DECIMAL",
      precision: 10,
      scale: 2,
    });
  });

  it("makes the precision bigger when the numbers need it", () => {
    expect(detectColumnType([123456789012.5])).toMatchObject({
      dataType: "DECIMAL",
      precision: 13,
      scale: 1,
    });
  });

  it("suggests DOUBLE for decimals with floating point noise", () => {
    expect(detectColumnType([0.30000000000000004])).toMatchObject({
      dataType: "DOUBLE",
    });
  });
});

describe("detectColumnType: booleans and dates", () => {
  it("suggests BOOLEAN for true and false", () => {
    expect(detectColumnType([true, false, true])).toMatchObject({
      dataType: "BOOLEAN",
    });
  });

  it("suggests DATE for dates without a time", () => {
    const dates = [new Date(2024, 0, 15), new Date(2023, 5, 1)];
    expect(detectColumnType(dates)).toMatchObject({ dataType: "DATE" });
  });

  it("suggests DATETIME when a date has a time", () => {
    const dates = [new Date(2024, 0, 15), new Date(2024, 0, 15, 13, 45)];
    expect(detectColumnType(dates)).toMatchObject({ dataType: "DATETIME" });
  });
});

describe("detectColumnType: text", () => {
  it("suggests VARCHAR(50) for short text", () => {
    expect(detectColumnType(["John", "Alex"])).toMatchObject({
      dataType: "VARCHAR",
      length: 50,
    });
  });

  it("picks the next size for longer text", () => {
    expect(detectColumnType(["x".repeat(60)])).toMatchObject({
      dataType: "VARCHAR",
      length: 100,
    });
    expect(detectColumnType(["x".repeat(200)])).toMatchObject({
      dataType: "VARCHAR",
      length: 255,
    });
  });

  it("suggests TEXT when the text is longer than 255", () => {
    const suggestion = detectColumnType(["x".repeat(300)]);
    expect(suggestion.dataType).toBe("TEXT");
    expect(suggestion.length).toBeUndefined();
  });

  it("keeps text with leading zeros as text", () => {
    expect(detectColumnType(["00123", "02134"])).toMatchObject({
      dataType: "VARCHAR",
    });
  });

  it("keeps numbers that are stored as text as text", () => {
    expect(detectColumnType(["123", "456"])).toMatchObject({
      dataType: "VARCHAR",
    });
  });

  it("uses text for a mix of numbers and text", () => {
    expect(detectColumnType([1, "two", 3])).toMatchObject({
      dataType: "VARCHAR",
    });
  });

  it("uses text for a mix of booleans and numbers", () => {
    expect(detectColumnType([true, 1])).toMatchObject({ dataType: "VARCHAR" });
  });
});

describe("detectColumnType: empty cells", () => {
  it("keeps the type and says that the column has empty cells", () => {
    expect(detectColumnType([1, null, 3])).toMatchObject({
      dataType: "INT",
      hasEmptyCells: true,
    });
  });

  it("says that a full column has no empty cells", () => {
    expect(detectColumnType([1, 2])).toMatchObject({ hasEmptyCells: false });
  });

  it("uses VARCHAR(255) for a column with no values at all", () => {
    for (const values of [[null, null], []]) {
      expect(detectColumnType(values)).toMatchObject({
        dataType: "VARCHAR",
        length: 255,
        hasEmptyCells: true,
      });
    }
  });
});