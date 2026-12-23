import type { DatabaseSchema } from "@/types/database";
import type { SqlDialect } from "@/lib/sql/dialects/types";
import { validateSchema } from "@/lib/sql/validators/schema-validator";
import { orderTablesForCreation } from "./table-order";

export type GenerateSqlResult =
  | { ok: true; sql: string }
  | { ok: false; errors: string[] };

export function generateSql(
  schema: DatabaseSchema,
  dialect: SqlDialect
): GenerateSqlResult {
  const errors: string[] = validateSchema(schema).map((i) => i.message);

  if (schema.tables.length === 0) {
    errors.push("Add at least one table.");
  }

  for (const table of schema.tables) {
    if (table.columns.length === 0) {
      errors.push(`Table ${table.name}: it needs at least one column.`);
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  const order = orderTablesForCreation(schema);
  if (!order.ok) return { ok: false, errors: [order.reason] };

  const sql = order.tables
    .map((table) => dialect.generateCreateTable(table, schema))
    .join("\n\n");

  return { ok: true, sql };
}