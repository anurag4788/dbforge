import { describe, expect, it } from "vitest";

import {
  checkRelationship,
  type RelationshipInput,
  type RuleResult,
} from "@/lib/sql/validators/relationship-rules";
import type { DatabaseColumn } from "@/types/database";
import {
  makeColumn,
  makeRelationship,
  makeSchema,
  makeTable,
} from "../helpers/schema-builders";

function expectFailure(result: RuleResult, partOfReason: string) {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.reason).toContain(partOfReason);
  }
}

function build(
  parentOverrides: Partial<DatabaseColumn> = {},
  childOverrides: Partial<DatabaseColumn> = {}
) {
  const parentColumn = makeColumn({
    id: "u_id",
    name: "id",
    isPrimaryKey: true,
    isNullable: false,
    ...parentOverrides,
  });
  const childColumn = makeColumn({
    id: "o_user",
    name: "user_id",
    ...childOverrides,
  });

  const schema = makeSchema([
    makeTable({ id: "users", name: "users", columns: [parentColumn] }),
    makeTable({ id: "orders", name: "orders", columns: [childColumn] }),
  ]);

  const input: RelationshipInput = {
    type: "one-to-many",
    sourceTableId: "orders",
    sourceColumnId: "o_user",
    referencedTableId: "users",
    referencedColumnId: "u_id",
  };

  return { schema, input };
}

describe("checkRelationship", () => {
  it("accepts a normal link to a primary key", () => {
    const { schema, input } = build();
    expect(checkRelationship(schema, input)).toEqual({ ok: true });
  });

  it("rejects a parent column that is not a primary key or unique", () => {
    const { schema, input } = build({ isPrimaryKey: false });
    expectFailure(checkRelationship(schema, input), "primary key or unique");
  });

  it("accepts a unique parent column", () => {
    const { schema, input } = build({ isPrimaryKey: false, isUnique: true });
    expect(checkRelationship(schema, input)).toEqual({ ok: true });
  });

  it("rejects INT to BIGINT", () => {
    const { schema, input } = build({}, { dataType: "BIGINT" });
    expectFailure(checkRelationship(schema, input), "types do not match");
  });

  it("accepts VARCHAR columns with different lengths", () => {
    const { schema, input } = build(
      { dataType: "VARCHAR", length: 255 },
      { dataType: "VARCHAR", length: 100 }
    );
    expect(checkRelationship(schema, input)).toEqual({ ok: true });
  });

  it("rejects DECIMAL columns with different scale", () => {
    const { schema, input } = build(
      { dataType: "DECIMAL", precision: 10, scale: 2 },
      { dataType: "DECIMAL", precision: 10, scale: 4 }
    );
    expectFailure(checkRelationship(schema, input), "types do not match");
  });

  it("rejects a second foreign key on the same column", () => {
    const { schema, input } = build();
    const withLink = {
      ...schema,
      relationships: [
        makeRelationship({
          sourceTableId: "orders",
          sourceColumnId: "o_user",
          referencedTableId: "users",
          referencedColumnId: "u_id",
        }),
      ],
    };
    expectFailure(checkRelationship(withLink, input), "already has a foreign key");
  });

  it("rejects one-to-one when the foreign key column is not unique", () => {
    const { schema, input } = build();
    expectFailure(
      checkRelationship(schema, { ...input, type: "one-to-one" }),
      "one-to-one"
    );
  });

  it("accepts one-to-one when the foreign key column is unique", () => {
    const { schema, input } = build({}, { isUnique: true });
    expect(
      checkRelationship(schema, { ...input, type: "one-to-one" })
    ).toEqual({ ok: true });
  });

  it("rejects a column that references itself", () => {
    const { schema } = build();
    const input: RelationshipInput = {
      type: "one-to-many",
      sourceTableId: "users",
      sourceColumnId: "u_id",
      referencedTableId: "users",
      referencedColumnId: "u_id",
    };
    expectFailure(checkRelationship(schema, input), "reference itself");
  });
});