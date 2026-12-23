import { describe, expect, it } from "vitest";

import { validateSchema } from "@/lib/sql/validators/schema-validator";
import type { DatabaseColumn, DatabaseSchema } from "@/types/database";
import {
  buildUsersAndOrders,
  changeColumn,
  makeColumn,
  makeSchema,
  makeTable,
} from "../helpers/schema-builders";

function messages(schema: DatabaseSchema): string[] {
  return validateSchema(schema).map((issue) => issue.message);
}

function hasMessage(schema: DatabaseSchema, text: string): boolean {
  return messages(schema).some((message) => message.includes(text));
}

function schemaWithColumn(column: DatabaseColumn): DatabaseSchema {
  return makeSchema([
    makeTable({ id: "t", name: "things", columns: [column] }),
  ]);
}

function schemaWithTableName(name: string): DatabaseSchema {
  return makeSchema([makeTable({ id: "t", name, columns: [makeColumn()] })]);
}

describe("validateSchema: a good design", () => {
  it("finds no problems in users and orders", () => {
    expect(validateSchema(buildUsersAndOrders())).toEqual([]);
  });
});

describe("validateSchema: table names", () => {
  it("rejects an empty name", () => {
    expect(hasMessage(schemaWithTableName(""), "cannot be empty")).toBe(true);
  });

  it("rejects a name with a space", () => {
    expect(hasMessage(schemaWithTableName("my table"), "letters, numbers")).toBe(
      true
    );
  });

  it("rejects a name that starts with a number", () => {
    expect(hasMessage(schemaWithTableName("1users"), "letters, numbers")).toBe(
      true
    );
  });

  it("rejects a reserved word", () => {
    expect(hasMessage(schemaWithTableName("order"), "reserved")).toBe(true);
  });

  it("rejects a name longer than 64 characters", () => {
    expect(hasMessage(schemaWithTableName("a".repeat(65)), "too long")).toBe(
      true
    );
  });

  it("rejects two tables with the same name, ignoring upper and lower case", () => {
    const schema = makeSchema([
      makeTable({ id: "t1", name: "users", columns: [makeColumn()] }),
      makeTable({
        id: "t2",
        name: "Users",
        columns: [makeColumn({ id: "column-2" })],
      }),
    ]);

    const duplicates = messages(schema).filter((m) =>
      m.includes("another table has the same name")
    );
    expect(duplicates).toHaveLength(2);
  });
});

describe("validateSchema: columns", () => {
  it("rejects two columns with the same name in one table", () => {
    const schema = makeSchema([
      makeTable({
        id: "t",
        name: "things",
        columns: [
          makeColumn({ id: "c1", name: "email" }),
          makeColumn({ id: "c2", name: "Email" }),
        ],
      }),
    ]);

    const duplicates = messages(schema).filter((m) =>
      m.includes("another column in this table has the same name")
    );
    expect(duplicates).toHaveLength(2);
  });

  it("asks for a VARCHAR length", () => {
    const schema = schemaWithColumn(makeColumn({ dataType: "VARCHAR" }));
    expect(hasMessage(schema, "needs a length")).toBe(true);
  });

  it("keeps a VARCHAR length between 1 and 16383", () => {
    for (const length of [0, 20000]) {
      const schema = schemaWithColumn(
        makeColumn({ dataType: "VARCHAR", length })
      );
      expect(hasMessage(schema, "1 to 16383")).toBe(true);
    }
  });

  it("keeps a CHAR length between 1 and 255", () => {
    const schema = schemaWithColumn(
      makeColumn({ dataType: "CHAR", length: 300 })
    );
    expect(hasMessage(schema, "1 to 255")).toBe(true);
  });

  it("rejects a DECIMAL scale bigger than its precision", () => {
    const schema = schemaWithColumn(
      makeColumn({ dataType: "DECIMAL", precision: 5, scale: 8 })
    );
    expect(hasMessage(schema, "scale cannot be bigger than precision")).toBe(
      true
    );
  });

  it("asks for a DECIMAL precision", () => {
    const schema = schemaWithColumn(
      makeColumn({ dataType: "DECIMAL", scale: 2 })
    );
    expect(hasMessage(schema, "needs a precision")).toBe(true);
  });

  it("rejects auto increment on a column that is not a key", () => {
    const schema = schemaWithColumn(makeColumn({ isAutoIncrement: true }));
    expect(hasMessage(schema, "primary key or unique")).toBe(true);
  });

  it("rejects auto increment on a non-integer type", () => {
    const schema = schemaWithColumn(
      makeColumn({
        dataType: "TEXT",
        isAutoIncrement: true,
        isPrimaryKey: true,
        isNullable: false,
      })
    );
    expect(hasMessage(schema, "integer types")).toBe(true);
  });

  it("allows only one auto increment column in a table", () => {
    const schema = makeSchema([
      makeTable({
        id: "t",
        name: "things",
        columns: [
          makeColumn({ id: "a", name: "a", isAutoIncrement: true, isUnique: true }),
          makeColumn({ id: "b", name: "b", isAutoIncrement: true, isUnique: true }),
        ],
      }),
    ]);
    expect(hasMessage(schema, "only one AUTO_INCREMENT")).toBe(true);
  });
});

describe("validateSchema: relationships that break after an edit", () => {
  it("catches SET NULL on a NOT NULL foreign key column", () => {
    const schema = buildUsersAndOrders();
    const broken: DatabaseSchema = {
      ...schema,
      relationships: schema.relationships.map((r) => ({
        ...r,
        onDelete: "SET NULL" as const,
      })),
    };

    const issues = validateSchema(broken);
    expect(issues.some((i) => i.message.includes("SET NULL needs"))).toBe(true);
    expect(issues.map((i) => i.relationshipId)).toContain("relationship-1");
  });

  it("accepts SET NULL once the foreign key column allows NULL", () => {
    const schema = buildUsersAndOrders();
    const withSetNull: DatabaseSchema = {
      ...schema,
      relationships: schema.relationships.map((r) => ({
        ...r,
        onDelete: "SET NULL" as const,
      })),
    };
    const fixed = changeColumn(withSetNull, "orders_user_id", {
      isNullable: true,
    });

    expect(validateSchema(fixed)).toEqual([]);
  });

  it("catches one-to-one when the foreign key column is not unique", () => {
    const schema = buildUsersAndOrders();
    const broken: DatabaseSchema = {
      ...schema,
      relationships: schema.relationships.map((r) => ({
        ...r,
        type: "one-to-one" as const,
      })),
    };

    expect(hasMessage(broken, "one-to-one")).toBe(true);
  });

  it("catches a type change that makes the two sides different", () => {
    const broken = changeColumn(buildUsersAndOrders(), "orders_user_id", {
      dataType: "BIGINT",
    });
    expect(hasMessage(broken, "types do not match")).toBe(true);
  });

  it("catches a parent column that is no longer a primary key", () => {
    const broken = changeColumn(buildUsersAndOrders(), "users_id", {
      isPrimaryKey: false,
    });
    expect(hasMessage(broken, "primary key or unique")).toBe(true);
  });
});