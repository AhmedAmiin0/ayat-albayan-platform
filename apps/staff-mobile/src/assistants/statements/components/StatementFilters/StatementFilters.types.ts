import type { ReactNode } from 'react';
import type { AssistantRow, StatementFilter } from '@ab/client-core';

export interface StatementFiltersProps {
  assistants: readonly AssistantRow[];
  /** Set on one salesperson's own page: no salesperson filter. */
  assistantId: string;
  filter: StatementFilter;
  onChange: (patch: Partial<StatementFilter>) => void;
  /** The month picker, owned by the panel. */
  monthPicker: ReactNode;
  canWrite: boolean;
  onNotice: (text: string) => void;
  rows: readonly { assistant: { id: string }; status: 'draft' | 'approved' | 'paid' }[];
}
