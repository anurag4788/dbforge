export interface ValidationIssue {
  id: string;
  message: string;
  tableId?: string;
  columnId?: string;
  relationshipId?: string;
}