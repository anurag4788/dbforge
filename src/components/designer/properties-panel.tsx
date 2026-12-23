"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import {
  DATA_TYPES,
  isIntegerType,
  typeUsesLength,
  typeUsesPrecision,
} from "@/lib/sql/data-types";
import { useSchemaStore } from "@/stores/schema-store";
import type {
  DatabaseColumn,
  DataType,
  ReferentialAction,
  Relationship,
  RelationshipType,
} from "@/types/database";

function parseNumber(value: string): number | undefined {
  return value === "" ? undefined : Number(value);
}

function Toggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-xs">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function ColumnEditor({
  tableId,
  column,
}: {
  tableId: string;
  column: DatabaseColumn;
}) {
  const updateColumn = useSchemaStore((s) => s.updateColumn);
  const deleteColumn = useSchemaStore((s) => s.deleteColumn);
  const moveColumn = useSchemaStore((s) => s.moveColumn);

  const update = (changes: Partial<Omit<DatabaseColumn, "id">>) =>
    updateColumn(tableId, column.id, changes);

  return (
    <li className="space-y-2 rounded-md border p-2">
      <div className="flex items-center gap-1">
        <Input
          className="h-8"
          value={column.name}
          onChange={(e) => update({ name: e.target.value })}
        />
        <Button
          size="icon"
          variant="ghost"
          className="size-7 shrink-0"
          onClick={() => moveColumn(tableId, column.id, "up")}
        >
          <ArrowUp />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="size-7 shrink-0"
          onClick={() => moveColumn(tableId, column.id, "down")}
        >
          <ArrowDown />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="size-7 shrink-0"
          onClick={() => deleteColumn(tableId, column.id)}
        >
          <Trash2 />
        </Button>
      </div>

      <select
        className="h-8 w-full rounded-md border bg-background px-2 text-sm"
        value={column.dataType}
        onChange={(e) => update({ dataType: e.target.value as DataType })}
      >
        {DATA_TYPES.map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </select>

      {typeUsesLength(column.dataType) && (
        <div className="flex items-center gap-2 text-xs">
          <span className="w-14 text-muted-foreground">Length</span>
          <Input
            type="number"
            min={1}
            className="h-8"
            value={column.length ?? ""}
            onChange={(e) => update({ length: parseNumber(e.target.value) })}
          />
        </div>
      )}

      {typeUsesPrecision(column.dataType) && (
        <div className="flex items-center gap-2 text-xs">
          <span className="w-14 text-muted-foreground">Precision</span>
          <Input
            type="number"
            min={1}
            className="h-8"
            value={column.precision ?? ""}
            onChange={(e) =>
              update({ precision: parseNumber(e.target.value) })
            }
          />
          <span className="w-10 text-muted-foreground">Scale</span>
          <Input
            type="number"
            min={0}
            className="h-8"
            value={column.scale ?? ""}
            onChange={(e) => update({ scale: parseNumber(e.target.value) })}
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-1">
        <Toggle
          label="Primary key"
          checked={column.isPrimaryKey}
          onChange={(checked) => update({ isPrimaryKey: checked })}
        />
        <Toggle
          label="NOT NULL"
          checked={!column.isNullable}
          disabled={column.isPrimaryKey}
          onChange={(checked) => update({ isNullable: !checked })}
        />
        <Toggle
          label="Unique"
          checked={column.isUnique}
          onChange={(checked) => update({ isUnique: checked })}
        />
        <Toggle
          label="Auto increment"
          checked={column.isAutoIncrement}
          disabled={!isIntegerType(column.dataType)}
          onChange={(checked) => update({ isAutoIncrement: checked })}
        />
      </div>
    </li>
  );
}

const ACTIONS: ReferentialAction[] = ["RESTRICT", "CASCADE", "SET NULL"];

function RelationshipEditor({ relationship }: { relationship: Relationship }) {
  const tables = useSchemaStore((s) => s.schema.tables);
  const updateRelationship = useSchemaStore((s) => s.updateRelationship);
  const deleteRelationship = useSchemaStore((s) => s.deleteRelationship);
  const [error, setError] = useState<string | null>(null);

  const sourceTable = tables.find((t) => t.id === relationship.sourceTableId);
  const sourceColumn = sourceTable?.columns.find(
    (c) => c.id === relationship.sourceColumnId
  );
  const parentTable = tables.find(
    (t) => t.id === relationship.referencedTableId
  );
  const parentColumn = parentTable?.columns.find(
    (c) => c.id === relationship.referencedColumnId
  );

  function change(
    changes: Partial<Pick<Relationship, "type" | "onDelete" | "onUpdate">>
  ) {
    const result = updateRelationship(relationship.id, changes);
    setError(result.ok ? null : result.reason);
  }

  return (
    <aside className="w-80 shrink-0 space-y-4 overflow-y-auto border-l p-4">
      <h2 className="text-xs font-semibold uppercase text-muted-foreground">
        Relationship
      </h2>

      <p className="text-sm">
        <strong>
          {sourceTable?.name}.{sourceColumn?.name}
        </strong>{" "}
        references{" "}
        <strong>
          {parentTable?.name}.{parentColumn?.name}
        </strong>
      </p>

      <label className="block space-y-1 text-xs">
        <span className="text-muted-foreground">Type</span>
        <select
          className="h-8 w-full rounded-md border bg-background px-2 text-sm"
          value={relationship.type}
          onChange={(e) => change({ type: e.target.value as RelationshipType })}
        >
          <option value="one-to-many">One-to-many (1:n)</option>
          <option value="one-to-one">One-to-one (1:1)</option>
        </select>
      </label>

      <label className="block space-y-1 text-xs">
        <span className="text-muted-foreground">On delete</span>
        <select
          className="h-8 w-full rounded-md border bg-background px-2 text-sm"
          value={relationship.onDelete}
          onChange={(e) =>
            change({ onDelete: e.target.value as ReferentialAction })
          }
        >
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-xs">
        <span className="text-muted-foreground">On update</span>
        <select
          className="h-8 w-full rounded-md border bg-background px-2 text-sm"
          value={relationship.onUpdate}
          onChange={(e) =>
            change({ onUpdate: e.target.value as ReferentialAction })
          }
        >
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        variant="outline"
        className="w-full"
        onClick={() => deleteRelationship(relationship.id)}
      >
        Delete relationship
      </Button>
    </aside>
  );
}

export function PropertiesPanel() {
  const selectedTableId = useSchemaStore((s) => s.selectedTableId);
  const table = useSchemaStore((s) =>
    s.schema.tables.find((t) => t.id === s.selectedTableId)
  );

  const renameTable = useSchemaStore((s) => s.renameTable);
  const deleteTable = useSchemaStore((s) => s.deleteTable);
  const addColumn = useSchemaStore((s) => s.addColumn);

    const relationship = useSchemaStore((s) =>
    s.schema.relationships.find((r) => r.id === s.selectedRelationshipId)
  );
    if (relationship) {
    return <RelationshipEditor key={relationship.id} relationship={relationship} />;
  }
  if (!selectedTableId || !table) {
    return (
      <aside className="w-80 shrink-0 border-l p-4 text-sm text-muted-foreground">
        Select a table on the canvas to edit it.
      </aside>
    );
  }

  return (
    <aside className="w-80 shrink-0 space-y-6 overflow-y-auto border-l p-4">
      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase text-muted-foreground">
          Table
        </h2>
        <Input
          value={table.name}
          onChange={(e) => renameTable(table.id, e.target.value)}
        />
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase text-muted-foreground">
            Columns
          </h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => addColumn(table.id)}
          >
            <Plus /> Add
          </Button>
        </div>

        {table.columns.length === 0 && (
          <p className="text-sm text-muted-foreground">No columns yet.</p>
        )}

        <ul className="space-y-2">
          {table.columns.map((column) => (
            <ColumnEditor key={column.id} tableId={table.id} column={column} />
          ))}
        </ul>
      </section>

      <Button
        variant="outline"
        className="w-full"
        onClick={() => deleteTable(table.id)}
      >
        Delete table
      </Button>
    </aside>
  );
}