import { describe, expect, it } from "vitest";

import { mysqlDialect } from "@/lib/sql/dialects/mysql";
import { generateSql } from "@/lib/sql/generators/generate-sql";
import type { DatabaseSchema } from "@/types/database";
import {
  buildUsersAndOrders,
  makeColumn,
  makeRelationship,
  makeSchema,
  makeTable,
} from "../helpers/schema-builders";

function getSql(schema: DatabaseSchema): string {
  const result = generateSql(schema, mysqlDialect);
  if (!result.ok) {
    throw new Error(`Expected SQL but got errors: ${result.errors.join("; ")}`);
  }
  return result.sql;
}

function getErrors(schema: DatabaseSchema): string[] {
  const result = generateSql(schema, mysqlDialect);
  if (result.ok) {
    throw new Error("Expected errors but got SQL.");
  }
  return result.errors;
}

describe("generateSql", () => {
  it("makes the users and orders SQL (the Phase 1 goal)", () => {
    const expected = [
      "CREATE TABLE users (",
      "    id INT PRIMARY KEY AUTO_INCREMENT,",
      "    name VARCHAR(100) NOT NULL",
      ");",
      "",
      "CREATE TABLE orders (",
      "    id INT PRIMARY KEY AUTO_INCREMENT,",
      "    user_id INT NOT NULL,",
      "",
      "    FOREIGN KEY (user_id) REFERENCES users(id)",
      ");",
    ].join("\n");

    expect(getSql(buildUsersAndOrders())).toBe(expected);
  });

  it("creates the parent table first, even if it is listed second", () => {
    const schema = buildUsersAndOrders();
    const swapped = { ...schema, tables: [schema.tables[1], schema.tables[0]] };
    const sql = getSql(swapped);

    expect(sql.indexOf("CREATE TABLE users")).toBeLessThan(
      sql.indexOf("CREATE TABLE orders")
    );
  });

  it("writes ON DELETE only when it is not RESTRICT", () => {
    const schema = buildUsersAndOrders();
    expect(getSql(schema)).not.toContain("ON DELETE");

    const cascade = {
      ...schema,
      relationships: schema.relationships.map((r) => ({
        ...r,
        onDelete: "CASCADE" as const,
      })),
    };
    expect(getSql(cascade)).toContain("ON DELETE CASCADE");
  });

  it("writes ON UPDATE only when it is not RESTRICT", () => {
    const schema = buildUsersAndOrders();
    expect(getSql(schema)).not.toContain("ON UPDATE");

    const cascade = {
      ...schema,
      relationships: schema.relationships.map((r) => ({
        ...r,
        onUpdate: "CASCADE" as const,
      })),
    };
    expect(getSql(cascade)).toContain("ON UPDATE CASCADE");
  });

  it("puts a self reference inside one CREATE TABLE", () => {
    const employees = makeTable({
      id: "employees",
      name: "employees",
      columns: [
        makeColumn({
          id: "e_id",
          name: "id",
          isPrimaryKey: true,
          isNullable: false,
        }),
        makeColumn({ id: "e_manager", name: "manager_id" }),
      ],
    });
    const link = makeRelationship({
      sourceTableId: "employees",
      sourceColumnId: "e_manager",
      referencedTableId: "employees",
      referencedColumnId: "e_id",
    });

    const sql = getSql(makeSchema([employees], [link]));

    expect(sql.match(/CREATE TABLE/g)?.length).toBe(1);
    expect(sql).toContain("FOREIGN KEY (manager_id) REFERENCES employees(id)");
  });

  it("reports tables that point to each other in a circle", () => {
    const a = makeTable({
      id: "a",
      name: "a",
      columns: [
        makeColumn({ id: "a_id", name: "id", isPrimaryKey: true, isNullable: false }),
        makeColumn({ id: "a_b", name: "b_id" }),
      ],
    });
    const b = makeTable({
      id: "b",
      name: "b",
      columns: [
        makeColumn({ id: "b_id", name: "id", isPrimaryKey: true, isNullable: false }),
        makeColumn({ id: "b_a", name: "a_id" }),
      ],
    });
    const links = [
      makeRelationship({
        id: "r1",
        sourceTableId: "a",
        sourceColumnId: "a_b",
        referencedTableId: "b",
        referencedColumnId: "b_id",
      }),
      makeRelationship({
        id: "r2",
        sourceTableId: "b",
        sourceColumnId: "b_a",
        referencedTableId: "a",
        referencedColumnId: "a_id",
      }),
    ];

    const errors = getErrors(makeSchema([a, b], links));
    expect(errors.some((e) => e.includes("circle"))).toBe(true);
  });

  it("asks for at least one table", () => {
    expect(getErrors(makeSchema())).toContain("Add at least one table.");
  });

  it("asks for at least one column in each table", () => {
    const schema = makeSchema([makeTable({ id: "t", name: "empty_table" })]);
    const errors = getErrors(schema);
    expect(errors.some((e) => e.includes("at least one column"))).toBe(true);
  });

  it("does not make SQL when the validator finds a problem", () => {
    const schema = makeSchema([
      makeTable({
        id: "t",
        name: "order",
        columns: [makeColumn({ id: "c", name: "id" })],
      }),
    ]);
    const errors = getErrors(schema);
    expect(errors.some((e) => e.includes("reserved"))).toBe(true);
  });

  it("writes UNIQUE and DECIMAL(p,s) correctly", () => {
    const schema = makeSchema([
      makeTable({
        id: "products",
        name: "products",
        columns: [
          makeColumn({ id: "p_id", name: "id", isPrimaryKey: true, isNullable: false }),
          makeColumn({
            id: "p_sku",
            name: "sku",
            dataType: "VARCHAR",
            length: 20,
            isUnique: true,
          }),
          makeColumn({
            id: "p_price",
            name: "price",
            dataType: "DECIMAL",
            precision: 10,
            scale: 2,
          }),
        ],
      }),
    ]);

    const sql = getSql(schema);
    expect(sql).toContain("sku VARCHAR(20) UNIQUE");
    expect(sql).toContain("price DECIMAL(10,2)");
  });
});

describe("mysqlDialect.quoteIdentifier", () => {
  it("leaves simple names as they are", () => {
    expect(mysqlDialect.quoteIdentifier("users")).toBe("users");
  });

  it("puts backticks around unusual names", () => {
    expect(mysqlDialect.quoteIdentifier("my table")).toBe("`my table`");
  });

  it("doubles a backtick inside a name", () => {
    expect(mysqlDialect.quoteIdentifier("a`b")).toBe("`a``b`");
  });
});