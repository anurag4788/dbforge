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
import { SqlPanel } from "./sql-panel";

import { Button } from "@/components/ui/button";
import { useSchemaStore } from "@/stores/schema-store";
import { PropertiesPanel } from "./properties-panel";
import { TableNode, type TableNodeType } from "./table-node";
import { validateSchema } from "@/lib/sql/validators/schema-validator";

const nodeTypes = { table: TableNode };

export function DesignerCanvas() {
    const schema = useSchemaStore((s) => s.schema);

  const tables = useSchemaStore((s) => s.schema.tables);
  const relationships = useSchemaStore((s) => s.schema.relationships);
  const positions = useSchemaStore((s) => s.layout.tablePositions);
  const selectedTableId = useSchemaStore((s) => s.selectedTableId);
  const addTable = useSchemaStore((s) => s.addTable);
  const moveTable = useSchemaStore((s) => s.moveTable);
  const selectTable = useSchemaStore((s) => s.selectTable);
  const addRelationship = useSchemaStore((s) => s.addRelationship);
  const selectedRelationshipId = useSchemaStore((s) => s.selectedRelationshipId);

  const issues = useMemo(() => validateSchema(schema), [schema]);
  const brokenRelationshipIds = useMemo(
    () => new Set(issues.map((i) => i.relationshipId)),
    [issues]
  );

  const selectRelationship = useSchemaStore((s) => s.selectRelationship);

  const [connectionError, setConnectionError] = useState<string | null>(null);

  const nodes: TableNodeType[] = useMemo(
    () =>
      tables.map((t) => ({
        id: t.id,
        type: "table" as const,
        position: positions[t.id] ?? { x: 0, y: 0 },
        data: { table: t },
        selected: t.id === selectedTableId,
      })),
    [tables, positions, selectedTableId]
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
          ? { stroke: "#dc2626", strokeWidth: 2 }
          : undefined,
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
      <header className="flex items-center gap-3 border-b px-4 py-2">
        <span className="font-semibold">DBForge</span>
        <Button
          size="sm"
          onClick={() =>
            addTable({
              x: 80 + tables.length * 40,
              y: 80 + tables.length * 40,
            })
          }
        >
          Add table
        </Button>
        {connectionError && (
          <span className="text-sm text-destructive">{connectionError}</span>
        )}
      </header>


      <div className="flex min-h-0 flex-1">
        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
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
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>
        <PropertiesPanel />
      </div>
            <SqlPanel />
    </div>
  );
}