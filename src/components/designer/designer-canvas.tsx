"use client";

import { useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Edge,
  type OnConnect,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Database, Plus } from "lucide-react";
import  Link  from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { colorForTable } from "@/lib/table-colors";
import { validateSchema } from "@/lib/sql/validators/schema-validator";
import { useSchemaStore } from "@/stores/schema-store";
import { PropertiesPanel } from "./properties-panel";
import { SqlPanel } from "./sql-panel";
import { TableNode, type TableNodeType } from "./table-node";

const nodeTypes = { table: TableNode };

export function DesignerCanvas() {
  const schema = useSchemaStore((s) => s.schema);
  const positions = useSchemaStore((s) => s.layout.tablePositions);
  const selectedTableId = useSchemaStore((s) => s.selectedTableId);
  const selectedRelationshipId = useSchemaStore(
    (s) => s.selectedRelationshipId
  );
  const addTable = useSchemaStore((s) => s.addTable);
  const moveTable = useSchemaStore((s) => s.moveTable);
  const selectTable = useSchemaStore((s) => s.selectTable);
  const selectRelationship = useSchemaStore((s) => s.selectRelationship);
  const addRelationship = useSchemaStore((s) => s.addRelationship);
  const renameSchema = useSchemaStore((s) => s.renameSchema);

  const { tables, relationships } = schema;
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const issues = useMemo(() => validateSchema(schema), [schema]);
  const brokenRelationshipIds = useMemo(
    () => new Set(issues.map((i) => i.relationshipId)),
    [issues]
  );

  const nodes: TableNodeType[] = useMemo(
    () =>
      tables.map((t) => ({
        id: t.id,
        type: "table" as const,
        position: positions[t.id] ?? { x: 0, y: 0 },
        data: {
          table: t,
          foreignKeyColumnIds: relationships
            .filter((r) => r.sourceTableId === t.id)
            .map((r) => r.sourceColumnId),
        },
        selected: t.id === selectedTableId,
      })),
    [tables, relationships, positions, selectedTableId]
  );

  const edges: Edge[] = useMemo(
    () =>
      relationships.map((r) => ({
        id: r.id,
        source: r.sourceTableId,
        sourceHandle: r.sourceColumnId,
        target: r.referencedTableId,
        targetHandle: r.referencedColumnId,
        label: r.type === "one-to-one" ? "1:1" : "1:n",
        selected: r.id === selectedRelationshipId,
        style: brokenRelationshipIds.has(r.id)
          ? { stroke: "#ef4444", strokeWidth: 2 }
          : {
              stroke: r.id === selectedRelationshipId ? "#38bdf8" : "#94a3b8",
              strokeWidth: 1.5,
            },
      })),
    [relationships, selectedRelationshipId, brokenRelationshipIds]
  );

  const handleNodesChange: OnNodesChange<TableNodeType> = (changes) => {
    for (const change of changes) {
      if (change.type === "position" && change.position) {
        moveTable(change.id, change.position);
      }
    }
  };

  const handleConnect: OnConnect = (connection) => {
    if (!connection.sourceHandle || !connection.targetHandle) return;

    const result = addRelationship({
      type: "one-to-many",
      sourceTableId: connection.source,
      sourceColumnId: connection.sourceHandle,
      referencedTableId: connection.target,
      referencedColumnId: connection.targetHandle,
    });

    setConnectionError(result.ok ? null : result.reason);
  };

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-3 border-b bg-card px-4 py-2">
        <Database className="size-5 text-sky-400" />
        <span className="font-semibold">DBForge</span>
        <Input
          aria-label="Project name"
          className="h-8 w-52"
          value={schema.name}
          onChange={(e) => renameSchema(e.target.value)}
        />
        <Button
          size="sm"
          onClick={() =>
            addTable({
              x: 80 + tables.length * 40,
              y: 80 + tables.length * 40,
            })
          }
        >
          <Plus /> Add table
        </Button>
        {connectionError && (
          <span className="text-sm text-destructive">{connectionError}</span>
        )}
                <Link
          href="/excel-to-sql"
          className="ml-auto text-sm text-muted-foreground hover:text-foreground"
        >
          Excel to SQL
        </Link>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            forceColorMode="dark"
            onNodesChange={handleNodesChange}
            onConnect={handleConnect}
            onEdgeClick={(_, edge) => {
              setConnectionError(null);
              selectRelationship(edge.id);
            }}
            onNodeClick={(_, node) => {
              setConnectionError(null);
              selectTable(node.id);
            }}
            onPaneClick={() => {
              setConnectionError(null);
              selectTable(null);
            }}
            fitView
          >
            <Background gap={20} />
            <Controls />
            <MiniMap nodeColor={(node) => colorForTable(node.id)} />
          </ReactFlow>
        </div>
        <PropertiesPanel />
      </div>

      <SqlPanel />
    </div>
  );
}