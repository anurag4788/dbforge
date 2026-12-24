"use client";

import { useEffect } from "react";
import {
  Handle,
  Position,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Key, Link2 } from "lucide-react";

import { colorForTable } from "@/lib/table-colors";
import type { DatabaseColumn, DatabaseTable } from "@/types/database";

export type TableNodeData = {
  table: DatabaseTable;
  foreignKeyColumnIds: string[];
};
export type TableNodeType = Node<TableNodeData, "table">;

const handleStyle = { width: 8, height: 8 };

function typeLabel(column: DatabaseColumn): string {
  if (column.length !== undefined) {
    return `${column.dataType}(${column.length})`;
  }
  if (column.precision !== undefined) {
    return `${column.dataType}(${column.precision},${column.scale ?? 0})`;
  }
  return column.dataType;
}

function ColumnIcon({
  isPrimaryKey,
  isForeignKey,
}: {
  isPrimaryKey: boolean;
  isForeignKey: boolean;
}) {
  if (isPrimaryKey) return <Key className="size-3 text-amber-400" />;
  if (isForeignKey) return <Link2 className="size-3 text-sky-400" />;
  return <span className="mx-[3px] size-1.5 rotate-45 bg-muted-foreground/50" />;
}

export function TableNode({ id, data, selected }: NodeProps<TableNodeType>) {
  const { table, foreignKeyColumnIds } = data;
  const color = colorForTable(table.id);
  const updateNodeInternals = useUpdateNodeInternals();
  const columnOrder = table.columns.map((c) => c.id).join(",");

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, columnOrder, updateNodeInternals]);

  return (
    <div
      className="min-w-56 rounded-lg border bg-card text-card-foreground"
      style={{
        borderColor: selected ? color : undefined,
        boxShadow: selected
          ? `0 0 0 2px ${color}`
          : "0 4px 12px rgb(0 0 0 / 0.35)",
      }}
    >
      <div
        className="rounded-t-lg px-3 py-2 text-sm font-semibold text-white"
        style={{ backgroundColor: color }}
      >
        <span className="block truncate">{table.name}</span>
      </div>

      {table.columns.length === 0 ? (
        <div className="px-3 py-2 text-xs italic text-muted-foreground">
          No columns yet
        </div>
      ) : (
        <ul>
          {table.columns.map((column) => (
            <li
              key={column.id}
              className="relative flex items-center justify-between gap-6 border-t border-border/60 px-3 py-1.5 text-xs"
            >
              <Handle
                type="target"
                position={Position.Left}
                id={column.id}
                style={handleStyle}
              />
              <span className="flex items-center gap-2 font-medium">
                <ColumnIcon
                  isPrimaryKey={column.isPrimaryKey}
                  isForeignKey={foreignKeyColumnIds.includes(column.id)}
                />
                {column.name}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {typeLabel(column)}
              </span>
              <Handle
                type="source"
                position={Position.Right}
                id={column.id}
                style={handleStyle}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}