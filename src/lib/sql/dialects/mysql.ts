import type {
  DatabaseColumn,
  DatabaseSchema,
  DatabaseTable,
  Relationship,
} from "@/types/database";
import type { SqlDialect } from "./types";

const SIMPLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

function quoteIdentifier(name: string): string {
  if (SIMPLE_NAME.test(name)) return name;
  return `\`${name.replace(/`/g, "``")}\``;
}

function columnType(column: DatabaseColumn): string {
  switch (column.dataType) {
    case "VARCHAR":
    case "CHAR":
      return `${column.dataType}(${column.length})`;
    case "DECIMAL":
      return `DECIMAL(${column.precision},${column.scale})`;
    default:
      return column.dataType;
  }
}

function columnDefinition(
  column: DatabaseColumn,
  inlinePrimaryKey: boolean
): string {
  const parts = [quoteIdentifier(column.name), columnType(column)];

  if (inlinePrimaryKey) parts.push("PRIMARY KEY");
  if (column.isAutoIncrement) parts.push("AUTO_INCREMENT");
  if (!column.isNullable && !inlinePrimaryKey) parts.push("NOT NULL");
  if (column.isUnique && !column.isPrimaryKey) parts.push("UNIQUE");

  return parts.join(" ");
}

function generateForeignKey(
  relationship: Relationship,
  schema: DatabaseSchema
): string {
  const sourceTable = schema.tables.find(
    (t) => t.id === relationship.sourceTableId
  );
  const sourceColumn = sourceTable?.columns.find(
    (c) => c.id === relationship.sourceColumnId
  );
  const parentTable = schema.tables.find(
    (t) => t.id === relationship.referencedTableId
  );
  const parentColumn = parentTable?.columns.find(
    (c) => c.id === relationship.referencedColumnId
  );

  if (!sourceTable || !sourceColumn || !parentTable || !parentColumn) {
    throw new Error("Relationship points to a missing table or column.");
  }

  const parts = [
    `FOREIGN KEY (${quoteIdentifier(sourceColumn.name)})`,
    `REFERENCES ${quoteIdentifier(parentTable.name)}(${quoteIdentifier(parentColumn.name)})`,
  ];

  if (relationship.onDelete !== "RESTRICT") {
    parts.push(`ON DELETE ${relationship.onDelete}`);
  }
  if (relationship.onUpdate !== "RESTRICT") {
    parts.push(`ON UPDATE ${relationship.onUpdate}`);
  }

  return parts.join(" ");
}

function generateCreateTable(
  table: DatabaseTable,
  schema: DatabaseSchema
): string {
  const primaryKeys = table.columns.filter((c) => c.isPrimaryKey);
  const inlinePrimaryKey = primaryKeys.length === 1;

  const columnLines = table.columns.map((c) =>
    columnDefinition(c, inlinePrimaryKey && c.isPrimaryKey)
  );

  if (primaryKeys.length > 1) {
    const names = primaryKeys.map((c) => quoteIdentifier(c.name)).join(", ");
    columnLines.push(`PRIMARY KEY (${names})`);
  }

  const foreignKeyLines = schema.relationships
    .filter((r) => r.sourceTableId === table.id)
    .map((r) => generateForeignKey(r, schema));

  const indent = (lines: string[]) =>
    lines.map((line) => `    ${line}`).join(",\n");

  const sections = [indent(columnLines)];
  if (foreignKeyLines.length > 0) {
    sections.push(indent(foreignKeyLines));
  }

  return `CREATE TABLE ${quoteIdentifier(table.name)} (\n${sections.join(",\n\n")}\n);`;
}

export const mysqlDialect: SqlDialect = {
  name: "MySQL",
  quoteIdentifier,
  generateCreateTable,
  generateForeignKey,
};