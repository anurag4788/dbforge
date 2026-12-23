import type {
  DatabaseColumn,
  DatabaseSchema,
  DatabaseTable,
  Relationship,
} from "@/types/database";

export function makeColumn(
  overrides: Partial<DatabaseColumn> = {}
): DatabaseColumn {
  return {
    id: "column-1",
    name: "col",
    dataType: "INT",
    isPrimaryKey: false,
    isNullable: true,
    isUnique: false,
    isAutoIncrement: false,
    ...overrides,
  };
}

export function makeTable(overrides: Partial<DatabaseTable> = {}): DatabaseTable {
  return {
    id: "table-1",
    name: "table_1",
    columns: [],
    ...overrides,
  };
}

export function makeRelationship(
  overrides: Partial<Relationship> = {}
): Relationship {
  return {
    id: "relationship-1",
    type: "one-to-many",
    sourceTableId: "",
    sourceColumnId: "",
    referencedTableId: "",
    referencedColumnId: "",
    onDelete: "RESTRICT",
    onUpdate: "RESTRICT",
    ...overrides,
  };
}

export function makeSchema(
  tables: DatabaseTable[] = [],
  relationships: Relationship[] = []
): DatabaseSchema {
  return { id: "schema-1", name: "Test", tables, relationships };
}

export function buildUsersAndOrders(): DatabaseSchema {
  const users = makeTable({
    id: "users",
    name: "users",
    columns: [
      makeColumn({
        id: "users_id",
        name: "id",
        isPrimaryKey: true,
        isNullable: false,
        isAutoIncrement: true,
      }),
      makeColumn({
        id: "users_name",
        name: "name",
        dataType: "VARCHAR",
        length: 100,
        isNullable: false,
      }),
    ],
  });

  const orders = makeTable({
    id: "orders",
    name: "orders",
    columns: [
      makeColumn({
        id: "orders_id",
        name: "id",
        isPrimaryKey: true,
        isNullable: false,
        isAutoIncrement: true,
      }),
      makeColumn({ id: "orders_user_id", name: "user_id", isNullable: false }),
    ],
  });

  const link = makeRelationship({
    sourceTableId: "orders",
    sourceColumnId: "orders_user_id",
    referencedTableId: "users",
    referencedColumnId: "users_id",
  });

  return makeSchema([users, orders], [link]);
}

export function changeColumn(
  schema: DatabaseSchema,
  columnId: string,
  changes: Partial<DatabaseColumn>
): DatabaseSchema {
  return {
    ...schema,
    tables: schema.tables.map((table) => ({
      ...table,
      columns: table.columns.map((column) =>
        column.id === columnId ? { ...column, ...changes } : column
      ),
    })),
  };
}