export type DataType =
  | "INT"
  | "BIGINT"
  | "SMALLINT"
  | "VARCHAR"
  | "CHAR"
  | "TEXT"
  | "BOOLEAN"
  | "DATE"
  | "DATETIME"
  | "TIMESTAMP"
  | "DECIMAL"
  | "FLOAT"
  | "DOUBLE";

export interface DatabaseColumn {
  id: string;
  name: string;
  dataType: DataType;
  length?: number;
  precision?: number;
  scale?: number;
  isPrimaryKey: boolean;
  isNullable: boolean;
  isUnique: boolean;
  isAutoIncrement: boolean;
  defaultValue?: string;
  description?: string;
}

export interface DatabaseTable {
  id: string;
  name: string;
  description?: string;
  columns: DatabaseColumn[];
}

export type RelationshipType = "one-to-one" | "one-to-many";

export type ReferentialAction = "CASCADE" | "SET NULL" | "RESTRICT";

export interface Relationship {
  id: string;
  type: RelationshipType;
  sourceTableId: string;
  sourceColumnId: string;
  referencedTableId: string;
  referencedColumnId: string;
  onDelete: ReferentialAction;
  onUpdate: ReferentialAction;
}

export interface TablePosition {
  x: number;
  y: number;
}

export interface DatabaseSchema {
  id: string;
  name: string;
  tables: DatabaseTable[];
  relationships: Relationship[];
}

export interface DiagramLayout {
  tablePositions: Record<string, TablePosition>;
}