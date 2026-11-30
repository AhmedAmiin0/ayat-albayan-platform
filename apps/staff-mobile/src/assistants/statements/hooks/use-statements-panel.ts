import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { StatementFilter } from '@ab/client-core';
import { useStatements } from '@/assistants/api/api';
import type { StatementsPanelInput } from './use-statements-panel.types';

/** The panel's filter, its statements, and the one being paid (null while listing). */
export function useStatementsPanel({ assistantId, month, onNotice }: StatementsPanelInput) {
  const [filter, setFilter] = useState<StatementFilter>({ assistantId, month, status: '' });
  const [payingId, setPayingId] = useState<string | null>(null);
  const set = (patch: Partial<StatementFilter>) => setFilter((f) => ({ ...f, ...patch }));
  const list = useStatements({ ...filter, assistantId: assistantId || filter.assistantId });
  const rows = list.data ?? [];
  const stopPaying = () => setPayingId(null);
  const paid = () => {
    setPayingId(null);
    onNotice(t.mobileSalesMoney.done.pay);
  };
  const paying = rows.find((s) => s.id === payingId);
  return { filter, set, list, rows, paying, pay: setPayingId, stopPaying, paid };
}
