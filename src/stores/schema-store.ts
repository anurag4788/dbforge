import { create } from "zustand";
import { getTypeDefaults, isIntegerType } from "@/lib/sql/data-types";
import type {
  DatabaseColumn,
  DatabaseSchema,
  DatabaseTable,
  DiagramLayout,
  Relationship,
  TablePosition,
} from "@/types/database";
import { createId } from "@/lib/id";
import {
  checkRelationship,
  checkRelationshipOptions,
  type RelationshipInput,
  type RuleResult,
} from "@/lib/sql/validators/relationship-rules";

type AddRelationshipResult =
  | { ok: true; id: string }
  | { ok: false; reason: string };

interface SchemaState {
  schema: DatabaseSchema;
  layout: DiagramLayout;
  selectedTableId: string | null;
  
  selectedRelationshipId: string | null;  

  addTable: (position?: TablePosition) => string;
  renameTable: (tableId: string, name: string) => void;
  deleteTable: (tableId: string) => void;
  selectTable: (tableId: string | null) => void;
  addColumn : (tableId : string) => string;
  updateColumn : (
    tableId : string ,
    columnId : string ,
    changes : Partial<Omit<DatabaseColumn , "id">>
  ) => void;
  deleteColumn : (tableId : string , columnId : string)=> void;
  moveColumn : (
    tableId :string,
    columnId : string,
    direction : "up"|"down"
  ) => void ;
  moveTable: (tableId: string, position: TablePosition) => void;
  addRelationship: (input: RelationshipInput) => AddRelationshipResult;
  deleteRelationship: (relationshipId: string) => void;
    selectRelationship: (relationshipId: string | null) => void;
  updateRelationship: (
    relationshipId: string,
    changes: Partial<Pick<Relationship, "type" | "onDelete" | "onUpdate">>
  ) => RuleResult;
  renameSchema: (name: string) => void;
}

function getNextTableName(tables: DatabaseTable[]): string {
  let n = tables.length + 1;
  while (tables.some((t) => t.name === `table_${n}`)) {
    n++;
  }
  return `table_${n}`;
}

function getNextColumnName(columns: DatabaseColumn[]): string{
  let n = columns.length + 1;
  while(columns.some((c)=> c.name === `column_${n}`)){
    n++;
  }
  return `column_${n}`;
}

export const useSchemaStore = create<SchemaState>((set, get) => ({
  schema: {
    id: createId(),
    name: "Untitled database",
    tables: [],
    relationships: [],
  },
  layout: { tablePositions: {} },
  selectedTableId: null,
  selectedRelationshipId: null,

  addTable: (position = { x: 100, y: 100 }) => {
    const id = createId();
    const newTable: DatabaseTable = {
      id,
      name: getNextTableName(get().schema.tables),
      columns: [],
    };

    set((state) => ({
      schema: {
        ...state.schema,
        tables: [...state.schema.tables, newTable],
      },
      layout: {
        tablePositions: { ...state.layout.tablePositions, [id]: position },
      },
      selectedTableId: id,
    }));

    return id;
  },

  renameTable: (tableId, name) => {
    set((state) => ({
      schema: {
        ...state.schema,
        tables: state.schema.tables.map((t) =>
          t.id === tableId ? { ...t, name } : t
        ),
      },
    }));
  },

  deleteTable: (tableId) => {
    set((state) => {
      // const { [tableId]: _removed, ...remainingPositions } =
      //   state.layout.tablePositions;
      const remainingPositions = { ...state.layout.tablePositions };
      delete remainingPositions[tableId];

      return {
        schema: {
          ...state.schema,
          tables: state.schema.tables.filter((t) => t.id !== tableId),
          relationships: state.schema.relationships.filter(
            (r) =>
              r.sourceTableId !== tableId && r.referencedTableId !== tableId
          ),
        },
        layout: { tablePositions: remainingPositions },
        selectedTableId:
          state.selectedTableId === tableId ? null : state.selectedTableId,
      };
    });
  },

  selectTable: (tableId) =>
    set({ selectedTableId: tableId, selectedRelationshipId: null }),
    renameSchema: (name) => {
    set((state) => ({
      schema: { ...state.schema, name },
    }));
  },


  addColumn :(tableId) => {
    const id = createId();
    set((state)=>({
      schema:{
        ...state.schema,
        tables:state.schema.tables.map((t)=>{
          if(t.id !== tableId) return t;
          const newColumn : DatabaseColumn = {
            id ,
            name : getNextColumnName(t.columns),
            dataType : "INT",
            isPrimaryKey : false,
            isNullable : true ,
            isUnique:false,
            isAutoIncrement : false,
          };
          return {...t,columns: [...t.columns , newColumn]};
        }),
      },
    }));
    return id;
  },

  updateColumn : (tableId , columnId , changes) =>{
    set((state)=>({
      schema: {
        ...state.schema ,
        tables : state.schema.tables.map((t)=>{
          if(t.id !== tableId) return t;
          return {
            ...t,
            columns : t.columns.map((c)=>{
                            if (c.id === columnId) {
                const updated: DatabaseColumn = { ...c, ...changes };

                if (
                  changes.dataType !== undefined &&
                  changes.dataType !== c.dataType
                ) {
                  Object.assign(updated, getTypeDefaults(changes.dataType));
                  if (!isIntegerType(changes.dataType)) {
                    updated.isAutoIncrement = false;
                  }
                }

                if (updated.isPrimaryKey) {
                  updated.isNullable = false;
                }

                return updated;
              }
              if(changes.isPrimaryKey === true){
                return { ...c, isPrimaryKey : false};
              }
              return c;
            }),
          };
        }),
      },
    }));
  },

  deleteColumn: (tableId, columnId) => {
    set((state) => ({
      schema: {
        ...state.schema,
        tables: state.schema.tables.map((t) =>
          t.id === tableId
            ? { ...t, columns: t.columns.filter((c) => c.id !== columnId) }
            : t
        ),
        relationships: state.schema.relationships.filter(
          (r) =>
            !(r.sourceTableId === tableId && r.sourceColumnId === columnId) &&
            !(
              r.referencedTableId === tableId &&
              r.referencedColumnId === columnId
            )
        ),
      },
    }));
  },

  moveColumn: (tableId, columnId, direction) => {
    set((state) => ({
      schema: {
        ...state.schema,
        tables: state.schema.tables.map((t) => {
          if (t.id !== tableId) return t;

          const from = t.columns.findIndex((c) => c.id === columnId);
          const to = direction === "up" ? from - 1 : from + 1;

          if (from === -1 || to < 0 || to >= t.columns.length) return t;

          const columns = [...t.columns];
          [columns[from], columns[to]] = [columns[to], columns[from]];
          return { ...t, columns };
        }),
      },
    }));
  },

  moveTable: (tableId, position) => {
    set((state) => ({
      layout: {
        tablePositions: {
          ...state.layout.tablePositions,
          [tableId]: position,
        },
      },
    }));
  },
  
  addRelationship: (input) => {
    const result = checkRelationship(get().schema, input);
    if (!result.ok) return result;

    const id = createId();
    const relationship: Relationship = {
      id,
      ...input,
      onDelete: "RESTRICT",
      onUpdate: "RESTRICT",
    };

    set((state) => ({
      schema: {
        ...state.schema,
        relationships: [...state.schema.relationships, relationship],
      },
    }));

    return { ok: true, id };
  },

  deleteRelationship: (relationshipId) => {
    set((state) => ({
      schema: {
        ...state.schema,
        relationships: state.schema.relationships.filter(
          (r) => r.id !== relationshipId
        ),
      },
      selectedRelationshipId:
        state.selectedRelationshipId === relationshipId
          ? null
          : state.selectedRelationshipId,
    }));
  },
  
  selectRelationship: (relationshipId) =>
    set({ selectedRelationshipId: relationshipId, selectedTableId: null }),

  updateRelationship: (relationshipId, changes) => {
    const current = get().schema.relationships.find(
      (r) => r.id === relationshipId
    );
    if (!current) return { ok: false, reason: "Relationship not found." };

    const updated: Relationship = { ...current, ...changes };
    const result = checkRelationshipOptions(get().schema, updated);
    if (!result.ok) return result;

    set((state) => ({
      schema: {
        ...state.schema,
        relationships: state.schema.relationships.map((r) =>
          r.id === relationshipId ? updated : r
        ),
      },
    }));

    return { ok: true };
  },

}));