import type { AssistantRow, StatementFilter } from '@ab/client-core';

export interface StatementsToolbarProps {
  filter: StatementFilter;
  setFilter: (filter: StatementFilter) => void;
  assistants: readonly AssistantRow[];
  /** One assistant's own page: no assistant filter. */
  assistantId: string;
  canWrite: boolean;
  pending: boolean;
  hasRows: boolean;
  onGenerate: () => void;
}
