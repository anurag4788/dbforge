import type { DatabaseSchema, DatabaseTable } from "@/types/database";

export type TableOrderResult =
  | { ok: true; tables: DatabaseTable[] }
  | { ok: false; reason: string };

export function orderTablesForCreation(
  schema: DatabaseSchema
): TableOrderResult {
  const remaining = [...schema.tables];
  const ordered: DatabaseTable[] = [];
  const created = new Set<string>();

  while (remaining.length > 0) {
    const index = remaining.findIndex((table) =>
      schema.relationships.every(
        (r) =>
          r.sourceTableId !== table.id ||
          r.referencedTableId === table.id ||
          created.has(r.referencedTableId)
      )
    );

    if (index === -1) {
      const names = remaining.map((t) => t.name).join(", ");
      return {
        ok: false,
        reason: `These tables point to each other in a circle (or depend on one that does): ${names}. Remove one of the foreign keys.`,
      };
    }

    const [table] = remaining.splice(index, 1);
    ordered.push(table);
    created.add(table.id);
  }

  return { ok: true, tables: ordered };
}