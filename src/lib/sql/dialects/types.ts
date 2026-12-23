import type {
  DatabaseSchema,
  DatabaseTable,
  Relationship,
} from "@/types/database";

export interface SqlDialect {
  name: string;
  quoteIdentifier(name: string): string;
  generateCreateTable(table: DatabaseTable, schema: DatabaseSchema): string;
  generateForeignKey(
    relationship: Relationship,
    schema: DatabaseSchema
  ): string;
}