"use client";

import { useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { MySQL, sql } from "@codemirror/lang-sql";
import { Check, Copy, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { downloadTextFile, toFileName } from "@/lib/download";
import { mysqlDialect } from "@/lib/sql/dialects/mysql";
import { generateSql } from "@/lib/sql/generators/generate-sql";
import { useSchemaStore } from "@/stores/schema-store";

const extensions = [sql({ dialect: MySQL })];

type CopyState = "idle" | "copied" | "failed";

export function SqlPanel() {
  const schema = useSchemaStore((s) => s.schema);
  const result = useMemo(() => generateSql(schema, mysqlDialect), [schema]);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  async function handleCopy() {
    if (!result.ok) return;

    try {
      await navigator.clipboard.writeText(result.sql);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    setTimeout(() => setCopyState("idle"), 2000);
  }

  function handleDownload() {
    if (!result.ok) return;
    downloadTextFile(`${toFileName(schema.name)}.sql`, result.sql);
  }

  return (
    <section className="flex h-60 shrink-0 flex-col border-t">
      <div className="flex items-center justify-between border-b px-3 py-1.5">
        <h2 className="text-xs font-semibold uppercase text-muted-foreground">
          SQL preview · MySQL
        </h2>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!result.ok}
            onClick={handleCopy}
          >
            {copyState === "copied" ? <Check /> : <Copy />}
            {copyState === "copied"
              ? "Copied"
              : copyState === "failed"
                ? "Copy failed"
                : "Copy"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!result.ok}
            onClick={handleDownload}
          >
            <Download /> Download .sql
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {result.ok ? (
          <CodeMirror
            theme="dark"
            value={result.sql}
            readOnly
            extensions={extensions}
            basicSetup={{ foldGutter: false, highlightActiveLine: false }}
            className="text-xs"
          />
        ) : (
          <div className="p-3 text-sm text-destructive">
            <p className="mb-1 font-semibold">
              Cannot generate SQL yet. Fix these problems:
            </p>
            <ul className="list-disc space-y-0.5 pl-5">
              {result.errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}