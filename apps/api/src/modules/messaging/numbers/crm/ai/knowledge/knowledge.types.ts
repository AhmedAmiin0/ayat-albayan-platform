/** One audit entry of a text: titles and versions, never a body. */
export interface KnowledgeNote {
  by: string;
  id: string;
  action: string;
  after: Record<string, string | number>;
}
