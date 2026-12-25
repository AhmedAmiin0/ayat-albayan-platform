import { earningIdsOf, payCeiling } from '@ab/money';
import { useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { useEarningsBalance } from '@/earnings/hooks/queries';
import { usePayTeacher } from '@/earnings/hooks/use-pay-teacher';
import { checkPayDraft, type PayDraft } from '@/earnings/lib/pay-draft';
import { readStateOf, waitsFor } from '@/payments';
import { methodPills, problemsOf, submitLabelOf, summaryOf } from './pay-form.helpers';
import type { PayFormProps, PayFormView } from './PayForm.types';

export function usePayForm({ teacherId, selected, balance, onDone }: PayFormProps): PayFormView {
  const now = useNow();
  const read = useEarningsBalance({ teacherId });
  const pay = usePayTeacher({ teacherId, paid: balance.paid, onPaid: onDone });
  const owed = payCeiling(selected, balance.outstanding);
  const [draft, setDraft] = useState<PayDraft>({
    amountText: String(owed),
    daysAgo: 0,
    receipt: null,
  });
  const [tried, setTried] = useState(false);
  // The balance may count a payment whose answer was lost: it must still go out again.
  const ceiling = Math.max(owed, pay.unanswered ?? 0);
  const check = checkPayDraft(draft, { ceiling, now, earningIds: earningIdsOf(selected) });
  const set = (patch: Partial<PayDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const { unread, reading } = waitsFor(readStateOf(read), pay.known);
  return {
    now,
    summary: summaryOf(selected, owed),
    draft,
    errors: tried ? check.errors : {},
    set,
    methods: methodPills(),
    pickMethod: (method) => {
      if (method) set({ method });
    },
    submit: () => {
      setTried(true);
      if (check.input) pay.send(check.input);
    },
    submitLabel: submitLabelOf({ saving: pay.saving, reading }),
    busy: pay.saving || reading,
    unread,
    readAgain: () => void read.refetch(),
    problems: problemsOf({ earlier: pay.earlier, error: pay.error, unread }),
  };
}
