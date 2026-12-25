import { earningIdsOf, parseAmount, payCeiling } from '@ab/money';
import { useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { useEarningsBalance } from '@/earnings/hooks/queries';
import { usePayTeacher } from '@/earnings/hooks/use-pay-teacher';
import { checkPayDraft, type PayDraft } from '@/earnings/lib/pay-draft';
import { readStateOf, waitsFor } from '@/payments';
import { isSamePay, leftToPay, problemsOf, submitLabelOf, summaryOf } from './pay-form.helpers';
import type { PayFormProps, PayFormView } from './PayForm.types';

export function usePayForm({ teacherId, selected, balance, onDone }: PayFormProps): PayFormView {
  const now = useNow();
  const read = useEarningsBalance({ teacherId });
  const [first] = useState(() => String(payCeiling(selected, balance.outstanding)));
  const [draft, setDraft] = useState<PayDraft>({ amountText: first, daysAgo: 0, receipt: null });
  const typed = draft.amountText === first ? null : parseAmount(draft.amountText);
  const earningIds = earningIdsOf(selected);
  const pay = usePayTeacher({
    teacherId,
    paid: balance.paid,
    fits: (sent) => isSamePay({ typed, earningIds }, sent),
    onPaid: onDone,
  });
  const owed = leftToPay({ selected, outstanding: balance.outstanding, paid: pay.paidEarlier });
  const [tried, setTried] = useState(false);
  // The balance may count a payment whose answer was lost: it must still go out again.
  const ceiling = Math.max(owed, pay.unanswered ?? 0);
  const check = checkPayDraft(draft, { ceiling, now, earningIds });
  const { unread, reading } = waitsFor(readStateOf(read), pay.known);
  return {
    now,
    summary: summaryOf(selected, owed),
    draft,
    errors: tried ? check.errors : {},
    set: (patch) => setDraft((d) => ({ ...d, ...patch })),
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
