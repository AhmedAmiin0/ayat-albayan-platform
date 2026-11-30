import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { assistantsErrorText } from '@/assistants/api/errors';
import { useStatementMove } from '@/assistants/api/mutations';
import type { StatementMove } from './use-statement-ask.types';

/** Which move is asking, running it (un-pay with its reason), and its refusal in words. */
export function useStatementAsk(id: string, onNotice: (text: string) => void) {
  const [asking, setAsking] = useState<StatementMove | null>(null);
  const move = useStatementMove();
  const run = (next: StatementMove, reason = '') =>
    move.mutate(next === 'unpay' ? { id, move: next, reason } : { id, move: next }, {
      onSuccess: () => {
        setAsking(null);
        onNotice(t.mobileSalesMoney.done[next]);
      },
    });
  const cancel = () => {
    move.reset();
    setAsking(null);
  };
  const errorText = move.isError ? assistantsErrorText(move.error) : null;
  return { asking, setAsking, busy: move.isPending, run, cancel, errorText };
}
