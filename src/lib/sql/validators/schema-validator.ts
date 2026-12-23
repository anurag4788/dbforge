import type { DatabaseSchema, Relationship } from "@/types/database";
import type { ValidationIssue } from "@/types/validation";
import {
  checkRelationship,
  checkRelationshipOptions,
} from "./relationship-rules";
import { validateTables } from "./table-validator";



function describeRelationship(
  schema: DatabaseSchema,
  relationship: Relationship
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

  return `${sourceTable?.name ?? "?"}.${sourceColumn?.name ?? "?"} → ${parentTable?.name ?? "?"}.${parentColumn?.name ?? "?"}`;
}

function validateRelationships(schema: DatabaseSchema): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const relationship of schema.relationships) {
    const withoutThisOne: DatabaseSchema = {
      ...schema,
      relationships: schema.relationships.filter(
        (r) => r.id !== relationship.id
      ),
    };

    let result = checkRelationship(withoutThisOne, relationship);
    if (result.ok) {
      result = checkRelationshipOptions(schema, relationship);
    }

    if (!result.ok) {
      issues.push({
        id: `relationship:${relationship.id}`,
        relationshipId: relationship.id,
        message: `${describeRelationship(schema, relationship)}: ${result.reason}`,
      });
    }
  }

  return issues;
}

export function validateSchema(schema: DatabaseSchema): ValidationIssue[] {
  return [...validateTables(schema), ...validateRelationships(schema)];
}