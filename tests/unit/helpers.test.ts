import { describe, expect, it } from "vitest";

import { toFileName } from "@/lib/download";
import {
  getTypeDefaults,
  isIntegerType,
  typeUsesLength,
  typeUsesPrecision,
} from "@/lib/sql/data-types";

describe("data type helpers", () => {
  it("uses a length only for VARCHAR and CHAR", () => {
    expect(typeUsesLength("VARCHAR")).toBe(true);
    expect(typeUsesLength("CHAR")).toBe(true);
    expect(typeUsesLength("INT")).toBe(false);
    expect(typeUsesLength("DECIMAL")).toBe(false);
  });

  it("uses precision only for DECIMAL", () => {
    expect(typeUsesPrecision("DECIMAL")).toBe(true);
    expect(typeUsesPrecision("FLOAT")).toBe(false);
  });

  it("knows which types are integers", () => {
    expect(isIntegerType("INT")).toBe(true);
    expect(isIntegerType("BIGINT")).toBe(true);
    expect(isIntegerType("SMALLINT")).toBe(true);
    expect(isIntegerType("DECIMAL")).toBe(false);
    expect(isIntegerType("VARCHAR")).toBe(false);
  });

  it("gives defaults for VARCHAR, CHAR and DECIMAL", () => {
    expect(getTypeDefaults("VARCHAR").length).toBe(255);
    expect(getTypeDefaults("CHAR").length).toBe(1);
    expect(getTypeDefaults("DECIMAL").precision).toBe(10);
    expect(getTypeDefaults("DECIMAL").scale).toBe(2);
  });

  it("clears length, precision and scale for other types", () => {
    const defaults = getTypeDefaults("INT");
    expect(defaults.length).toBeUndefined();
    expect(defaults.precision).toBeUndefined();
    expect(defaults.scale).toBeUndefined();
  });
});

describe("toFileName", () => {
  it("makes a simple lowercase name", () => {
    expect(toFileName("Untitled database")).toBe("untitled-database");
  });

  it("removes strange characters and extra dashes", () => {
    expect(toFileName("  My   DB!! ")).toBe("my-db");
  });

  it("falls back to schema when nothing is left", () => {
    expect(toFileName("###")).toBe("schema");
  });
});