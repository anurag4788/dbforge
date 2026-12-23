import type {
  DatabaseColumn,
  DatabaseSchema,
  Relationship,
  RelationshipType,
} from "@/types/database";

export interface RelationshipInput {
  type: RelationshipType;
  sourceTableId: string;
  sourceColumnId: string;
  referencedTableId: string;
  referencedColumnId: string;
}

export type RuleResult = { ok: true } | { ok: false; reason: string };

function findColumn(
  schema: DatabaseSchema,
  tableId: string,
  columnId: string
): DatabaseColumn | undefined {
  return schema.tables
    .find((t) => t.id === tableId)
    ?.columns.find((c) => c.id === columnId);
}

function describeType(column: DatabaseColumn): string {
  if (column.length !== undefined) {
    return `${column.dataType}(${column.length})`;
  }
  if (column.precision !== undefined) {
    return `${column.dataType}(${column.precision},${column.scale ?? 0})`;
  }
  return column.dataType;
}
//for having the same datatpes of the columns
// function hasSameTypeShape(a: DatabaseColumn, b: DatabaseColumn): boolean {
//   return (
//     a.dataType === b.dataType &&
//     a.length === b.length &&
//     a.precision === b.precision &&
//     a.scale === b.scale
//   );
// }

//for having diff columns datatypes
function hasSameTypeShape(a: DatabaseColumn, b: DatabaseColumn): boolean {
  if (a.dataType !== b.dataType) return false;

  if (a.dataType === "DECIMAL") {
    return a.precision === b.precision && a.scale === b.scale;
  }

  return true;
}

function fail(reason: string): RuleResult {
  return { ok: false, reason };
}

export function checkRelationship(
  schema: DatabaseSchema,
  input: RelationshipInput
): RuleResult {
  const source = findColumn(schema, input.sourceTableId, input.sourceColumnId);
  const referenced = findColumn(
    schema,
    input.referencedTableId,
    input.referencedColumnId
  );

  if (!source || !referenced) {
    return fail("The table or column does not exist.");
  }

  if (source.id === referenced.id) {
    return fail("A column cannot reference itself.");
  }

  if (!referenced.isPrimaryKey && !referenced.isUnique) {
    return fail("The parent column must be a primary key or unique.");
  }

  if (!hasSameTypeShape(source, referenced)) {
    return fail(
      `The types do not match: ${describeType(source)} and ${describeType(referenced)}.`
    );
  }

  const alreadyHasForeignKey = schema.relationships.some(
    (r) =>
      r.sourceTableId === input.sourceTableId &&
      r.sourceColumnId === input.sourceColumnId
  );
  if (alreadyHasForeignKey) {
    return fail("This column already has a foreign key.");
  }

  if (
    input.type === "one-to-one" &&
    !source.isPrimaryKey &&
    !source.isUnique
  ) {
    return fail("A one-to-one link needs the foreign key column to be unique.");
  }

  return { ok: true };
}

export function checkRelationshipOptions(
  schema: DatabaseSchema,
  relationship: Relationship
): RuleResult {
  const source = findColumn(
    schema,
    relationship.sourceTableId,
    relationship.sourceColumnId
  );

  if (!source) {
    return fail("The foreign key column does not exist.");
  }

  if (
    relationship.type === "one-to-one" &&
    !source.isPrimaryKey &&
    !source.isUnique
  ) {
    return fail("A one-to-one link needs the foreign key column to be unique.");
  }

  const usesSetNull =
    relationship.onDelete === "SET NULL" ||
    relationship.onUpdate === "SET NULL";

  if (usesSetNull && !source.isNullable) {
    return fail(
      "SET NULL needs the foreign key column to allow NULL. Turn off NOT NULL on that column first."
    );
  }

  return { ok: true };
}