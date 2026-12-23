import { describe, expect, it } from "vitest";

import { orderTablesForCreation } from "@/lib/sql/generators/table-order";
import type { DatabaseSchema } from "@/types/database";
import {
  makeRelationship,
  makeSchema,
  makeTable,
} from "../helpers/schema-builders";

function table(name: string) {
  return makeTable({ id: name, name });
}

function dependsOn(child: string, parent: string) {
  return makeRelationship({
    id: `${child}-${parent}`,
    sourceTableId: child,
    referencedTableId: parent,
  });
}

function orderNames(schema: DatabaseSchema): string[] {
  const result = orderTablesForCreation(schema);
  if (!result.ok) throw new Error(result.reason);
  return result.tables.map((t) => t.name);
}

describe("orderTablesForCreation", () => {
  it("keeps the original order when there are no relationships", () => {
    const schema = makeSchema([table("a"), table("b"), table("c")]);
    expect(orderNames(schema)).toEqual(["a", "b", "c"]);
  });

  it("puts the parent before the child", () => {
    const schema = makeSchema(
      [table("orders"), table("users")],
      [dependsOn("orders", "users")]
    );
    expect(orderNames(schema)).toEqual(["users", "orders"]);
  });

  it("follows a chain of parents", () => {
    const schema = makeSchema(
      [table("c"), table("b"), table("a")],
      [dependsOn("c", "b"), dependsOn("b", "a")]
    );
    expect(orderNames(schema)).toEqual(["a", "b", "c"]);
  });

  it("does not treat a table that points to itself as a circle", () => {
    const schema = makeSchema(
      [table("employees")],
      [dependsOn("employees", "employees")]
    );
    expect(orderNames(schema)).toEqual(["employees"]);
  });

  it("reports a circle between two tables", () => {
    const schema = makeSchema(
      [table("a"), table("b")],
      [dependsOn("a", "b"), dependsOn("b", "a")]
    );

    const result = orderTablesForCreation(schema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("circle");
    }
  });
});