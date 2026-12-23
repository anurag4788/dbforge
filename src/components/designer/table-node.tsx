"use client";

import { useEffect } from "react";
import {
  Handle,
  Position,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Key } from "lucide-react";

import type { DatabaseColumn, DatabaseTable } from "@/types/database";

export type TableNodeData = { table: DatabaseTable };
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

export function TableNode({ id, data, selected }: NodeProps<TableNodeType>) {
  const { table } = data;
  const updateNodeInternals = useUpdateNodeInternals();
  const columnOrder = table.columns.map((c) => c.id).join(",");

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, columnOrder, updateNodeInternals]);

  return (
    <div
      className={`min-w-52 rounded-md border bg-card text-card-foreground shadow-sm ${
        selected ? "border-primary ring-2 ring-primary/30" : "border-border"
      }`}
    >
      <div className="rounded-t-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
        {table.name}
      </div>

      {table.columns.length === 0 ? (
        <div className="px-3 py-2 text-xs text-muted-foreground">
          No columns yet
        </div>
      ) : (
        <ul>
          {table.columns.map((column) => (
            <li
              key={column.id}
              className="relative flex items-center justify-between gap-4 border-t px-3 py-1 text-xs"
            >
              <Handle
                type="target"
                position={Position.Left}
                id={column.id}
                style={handleStyle}
              />
              <span className="flex items-center gap-1.5">
                {column.isPrimaryKey ? (
                  <Key className="size-3 text-yellow-500" />
                ) : (
                  <span className="size-3" />
                )}
                {column.name}
              </span>
              <span className="text-muted-foreground">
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