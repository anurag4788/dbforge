import { beforeEach, describe, expect, it } from "vitest";

import { useSchemaStore } from "@/stores/schema-store";

const initialState = useSchemaStore.getState();
const state = () => useSchemaStore.getState();

beforeEach(() => {
  useSchemaStore.setState(initialState, true);
});

function tableById(tableId: string) {
  const table = state().schema.tables.find((t) => t.id === tableId);
  if (!table) throw new Error("Table not found in test.");
  return table;
}

function columnById(tableId: string, columnId: string) {
  const column = tableById(tableId).columns.find((c) => c.id === columnId);
  if (!column) throw new Error("Column not found in test.");
  return column;
}

function setupUsersAndOrders() {
  const usersId = state().addTable();
  const ordersId = state().addTable();

  const usersPk = state().addColumn(usersId);
  state().updateColumn(usersId, usersPk, { isPrimaryKey: true });

  const userIdColumn = state().addColumn(ordersId);

  return { usersId, ordersId, usersPk, userIdColumn };
}

type Ids = ReturnType<typeof setupUsersAndOrders>;

function linkOrdersToUsers(ids: Ids) {
  return state().addRelationship({
    type: "one-to-many",
    sourceTableId: ids.ordersId,
    sourceColumnId: ids.userIdColumn,
    referencedTableId: ids.usersId,
    referencedColumnId: ids.usersPk,
  });
}

describe("store: tables", () => {
  it("adds a table with a name and a position, and selects it", () => {
    const id = state().addTable({ x: 10, y: 20 });

    expect(state().schema.tables).toHaveLength(1);
    expect(tableById(id).name).toBe("table_1");
    expect(state().layout.tablePositions[id]).toEqual({ x: 10, y: 20 });
    expect(state().selectedTableId).toBe(id);
  });

  it("names new tables table_1, table_2", () => {
    state().addTable();
    state().addTable();

    const names = state().schema.tables.map((t) => t.name);
    expect(names).toEqual(["table_1", "table_2"]);
  });

  it("renames only the chosen table", () => {
    const first = state().addTable();
    state().addTable();

    state().renameTable(first, "users");

    const names = state().schema.tables.map((t) => t.name);
    expect(names).toEqual(["users", "table_2"]);
  });

  it("moves a table without touching the schema", () => {
    const id = state().addTable();
    const schemaBefore = state().schema;

    state().moveTable(id, { x: 300, y: 400 });

    expect(state().schema).toBe(schemaBefore);
    expect(state().layout.tablePositions[id]).toEqual({ x: 300, y: 400 });
  });

  it("deleting a table removes its position, its relationships, and the selection", () => {
    const ids = setupUsersAndOrders();
    expect(linkOrdersToUsers(ids).ok).toBe(true);

    state().deleteTable(ids.ordersId);

    expect(state().schema.tables).toHaveLength(1);
    expect(state().schema.relationships).toHaveLength(0);
    expect(state().layout.tablePositions[ids.ordersId]).toBeUndefined();
    expect(state().selectedTableId).toBeNull();
  });
});

describe("store: columns", () => {
  it("adds an INT column that allows NULL", () => {
    const tableId = state().addTable();
    const columnId = state().addColumn(tableId);

    const column = columnById(tableId, columnId);
    expect(column.name).toBe("column_1");
    expect(column.dataType).toBe("INT");
    expect(column.isNullable).toBe(true);
  });

  it("keeps only one primary key per table", () => {
    const tableId = state().addTable();
    const a = state().addColumn(tableId);
    const b = state().addColumn(tableId);

    state().updateColumn(tableId, a, { isPrimaryKey: true });
    state().updateColumn(tableId, b, { isPrimaryKey: true });

    expect(columnById(tableId, a).isPrimaryKey).toBe(false);
    expect(columnById(tableId, b).isPrimaryKey).toBe(true);
    expect(columnById(tableId, b).isNullable).toBe(false);
  });

  it("sets and clears the length when the type changes", () => {
    const tableId = state().addTable();
    const columnId = state().addColumn(tableId);

    state().updateColumn(tableId, columnId, { dataType: "VARCHAR" });
    expect(columnById(tableId, columnId).length).toBe(255);

    state().updateColumn(tableId, columnId, { dataType: "INT" });
    expect(columnById(tableId, columnId).length).toBeUndefined();
  });

  it("turns off auto increment when the type is not an integer", () => {
    const tableId = state().addTable();
    const columnId = state().addColumn(tableId);

    state().updateColumn(tableId, columnId, {
      isPrimaryKey: true,
      isAutoIncrement: true,
    });
    expect(columnById(tableId, columnId).isAutoIncrement).toBe(true);

    state().updateColumn(tableId, columnId, { dataType: "TEXT" });
    expect(columnById(tableId, columnId).isAutoIncrement).toBe(false);
  });

  it("moves a column up and stops at the top", () => {
    const tableId = state().addTable();
    state().addColumn(tableId);
    const second = state().addColumn(tableId);
    state().addColumn(tableId);

    state().moveColumn(tableId, second, "up");
    expect(tableById(tableId).columns.map((c) => c.name)).toEqual([
      "column_2",
      "column_1",
      "column_3",
    ]);

    state().moveColumn(tableId, second, "up");
    expect(tableById(tableId).columns.map((c) => c.name)).toEqual([
      "column_2",
      "column_1",
      "column_3",
    ]);
  });

  it("deleting a column also removes the relationships that use it", () => {
    const ids = setupUsersAndOrders();
    expect(linkOrdersToUsers(ids).ok).toBe(true);

    state().deleteColumn(ids.ordersId, ids.userIdColumn);

    expect(state().schema.relationships).toHaveLength(0);
    expect(tableById(ids.ordersId).columns).toHaveLength(0);
  });
});

describe("store: relationships", () => {
  it("accepts a valid link and refuses a second link on the same column", () => {
    const ids = setupUsersAndOrders();

    expect(linkOrdersToUsers(ids).ok).toBe(true);

    const second = linkOrdersToUsers(ids);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.reason).toContain("already has a foreign key");
    }
    expect(state().schema.relationships).toHaveLength(1);
  });

  it("refuses SET NULL on a NOT NULL column and keeps the old value", () => {
    const ids = setupUsersAndOrders();
    const added = linkOrdersToUsers(ids);
    if (!added.ok) throw new Error("Test setup failed.");

    state().updateColumn(ids.ordersId, ids.userIdColumn, { isNullable: false });
    const result = state().updateRelationship(added.id, {
      onDelete: "SET NULL",
    });

    expect(result.ok).toBe(false);
    expect(state().schema.relationships[0].onDelete).toBe("RESTRICT");
  });

  it("deleting a relationship also clears its selection", () => {
    const ids = setupUsersAndOrders();
    const added = linkOrdersToUsers(ids);
    if (!added.ok) throw new Error("Test setup failed.");

    state().selectRelationship(added.id);
    state().deleteRelationship(added.id);

    expect(state().schema.relationships).toHaveLength(0);
    expect(state().selectedRelationshipId).toBeNull();
  });

  it("selecting a table clears the selected relationship, and the other way round", () => {
    const ids = setupUsersAndOrders();
    const added = linkOrdersToUsers(ids);
    if (!added.ok) throw new Error("Test setup failed.");

    state().selectRelationship(added.id);
    expect(state().selectedRelationshipId).toBe(added.id);
    expect(state().selectedTableId).toBeNull();

    state().selectTable(ids.ordersId);
    expect(state().selectedTableId).toBe(ids.ordersId);
    expect(state().selectedRelationshipId).toBeNull();
  });
});
describe("store: database name", () => {
  it("renames the database without touching the tables", () => {
    state().addTable();
    const tablesBefore = state().schema.tables;

    state().renameSchema("shop_db");

    expect(state().schema.name).toBe("shop_db");
    expect(state().schema.tables).toBe(tablesBefore);
  });
});