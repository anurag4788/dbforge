// "use client";

// import { Button } from "@/components/ui/button";
// import { useSchemaStore } from "@/stores/schema-store";

// export default function Home() {
//   const tables = useSchemaStore((s) => s.schema.tables);
//   const addTable = useSchemaStore((s) => s.addTable);
//   const deleteTable = useSchemaStore((s) => s.deleteTable);
//   const addColumn = useSchemaStore((s) => s.addColumn);
//   const updateColumn = useSchemaStore((s) => s.updateColumn);
//   const deleteColumn = useSchemaStore((s) => s.deleteColumn);
//   const moveColumn = useSchemaStore((s) => s.moveColumn);

//   return (
//     <main className="mx-auto max-w-xl space-y-6 p-8">
//       <h1 className="text-2xl font-semibold">Store test</h1>
//       <Button onClick={() => addTable()}>Add table</Button>

//       {tables.map((t) => (
//         <section key={t.id} className="space-y-3 rounded-md border p-4">
//           <div className="flex items-center justify-between">
//             <strong>{t.name}</strong>
//             <div className="flex gap-2">
//               <Button size="sm" onClick={() => addColumn(t.id)}>
//                 Add column
//               </Button>
//               <Button
//                 size="sm"
//                 variant="outline"
//                 onClick={() => deleteTable(t.id)}
//               >
//                 Delete table
//               </Button>
//             </div>
//           </div>

//           <ul className="space-y-1">
//             {t.columns.map((c) => (
//               <li
//                 key={c.id}
//                 className="flex items-center justify-between text-sm"
//               >
//                 <span>
//                   {c.isPrimaryKey ? "[PK] " : ""}
//                   {c.name} ({c.dataType})
//                   {c.isNullable ? "" : " NOT NULL"}
//                 </span>
//                 <span className="flex gap-1">
//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() => moveColumn(t.id, c.id, "up")}
//                   >
//                     Up
//                   </Button>
//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() => moveColumn(t.id, c.id, "down")}
//                   >
//                     Down
//                   </Button>
//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() =>
//                       updateColumn(t.id, c.id, {
//                         isPrimaryKey: !c.isPrimaryKey,
//                       })
//                     }
//                   >
//                     PK
//                   </Button>
//                   <Button
//                     size="sm"
//                     variant="ghost"
//                     onClick={() => deleteColumn(t.id, c.id)}
//                   >
//                     Delete
//                   </Button>
//                 </span>
//               </li>
//             ))}
//           </ul>
//         </section>
//       ))}
//     </main>
//   );
// }

import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-semibold">DBForge</h1>
      <p className="text-muted-foreground">
        Design your database visually and get the SQL.
      </p>
      <Link
        href="/designer"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Open the designer
      </Link>
       <Link
          href="/excel-to-sql"
          className="rounded-md border px-4 py-2 text-sm font-medium"
        >
          Excel to SQL
        </Link>
    </main>
  );
}