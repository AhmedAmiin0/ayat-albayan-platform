import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { currentMonth } from '@/features/finance/payouts';
import {
  ASSISTANTS_KEY,
  approveStatement,
  generateStatement,
  statementReceiptUrl,
  statementsQuery,
} from '@/features/people/assistants/api';
import type { AssistantRow, StatementFilter } from '@ab/client-core';
import { generateTargets } from './generate-targets';
import { statementColumns } from './statement-columns';
import type { StatementCan } from './StatementActions';
import type { StatementDialog } from './StatementDialogs';

export function useStatementsPanel(
  assistants: readonly AssistantRow[],
  assistantId: string,
  can: StatementCan,
) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<StatementFilter>({
    assistantId,
    month: currentMonth(),
    status: '',
  });
  const query = { ...filter, assistantId: assistantId || filter.assistantId };
  const list = useQuery(statementsQuery(query));
  const [dialog, setDialog] = useState<StatementDialog | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ASSISTANTS_KEY });
  const rows = list.data ?? [];

  const generate = useMutation({
    mutationFn: async () => {
      const ids = query.assistantId ? [query.assistantId] : assistants.map((a) => a.id);
      const results = await Promise.allSettled(
        generateTargets(ids, rows).map((id) =>
          generateStatement({ assistantId: id, month: filter.month }),
        ),
      );
      const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (failed) throw failed.reason;
    },
    onSettled: refresh,
  });
  const approve = useMutation({ mutationFn: approveStatement, onSuccess: refresh });
  const receipt = useMutation({
    mutationFn: statementReceiptUrl,
    onSuccess: (r) => void window.open(r.url, '_blank', 'noopener'),
  });
  const [doApprove, doReceipt] = [approve.mutate, receipt.mutate];
  const columns = statementColumns({
    can,
    onAction: (s, action) => {
      if (action === 'approve') doApprove(s.id);
      else if (action === 'receipt') doReceipt(s.id);
      else setDialog({ statement: s, kind: action });
    },
  });
  const error = generate.error ?? approve.error ?? receipt.error;
  const empty = list.isSuccess && rows.length === 0;
  return { filter, setFilter, list, rows, empty, dialog, setDialog, generate, columns, error };
}
