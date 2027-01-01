import { earningIdsOf, parseAmount, payCeiling, sameEarnings } from '@ab/money';
import { useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { useEarningsBalance } from '@/earnings/hooks/queries';
import { usePayOnTheWay, usePayTeacher } from '@/earnings/hooks/use-pay-teacher';
import { checkPayDraft, draftOf, type PayDraft } from '@/earnings/lib/pay-draft';
import { readStateOf, waitsFor } from '@/payments';
import {
  changedDraft,
  isSamePay,
  leftToPay,
  offeredDraft,
  problemsOf,
  restOf,
  submitLabelOf,
  summaryOf,
} from './pay-form.helpers';
import type { PayFormProps, PayFormView } from './PayForm.types';

export function usePayForm({ teacherId, selected, balance, onDone }: PayFormProps): PayFormView {
  const now = useNow();
  const read = useEarningsBalance({ teacherId });
  const earningIds = earningIdsOf(selected);
  const sent = usePayOnTheWay(teacherId);
  const [draft, setDraft] = useState<PayDraft>(() =>
    sent && sameEarnings(earningIds, sent.earningIds)
      ? draftOf(sent)
      : offeredDraft(payCeiling(selected, balance.outstanding)),
  );
  const typed = draft.offered ? null : parseAmount(draft.amountText);
  const pay = usePayTeacher({
    teacherId,
    paid: balance.paid,
    earningIds,
    // The screen may drop a paid lesson's tick before the answer to its payment is here.
    fits: (other, own) =>
      isSamePay({ typed, earningIds: own ? other.earningIds : earningIds }, other),
    onPaid: onDone,
    // The next payment is typed on purpose: a second press of this amount would pay too much.
    onEarlier: () => setDraft((d) => changedDraft(d, { amountText: '' })),
  });
  const owed = leftToPay({ selected, outstanding: balance.outstanding, paid: pay.paidEarlier });
  const [tried, setTried] = useState(false);
  // The balance may count a payment whose answer was lost: it must still go out again.
  const ceiling = Math.max(owed, pay.unanswered ?? 0);
  const check = checkPayDraft(draft, { ceiling, now, earningIds });
  const state = readStateOf(read);
  const { unread, reading } = waitsFor(state, pay.known);
  return {
    now,
    summary: summaryOf(selected, owed),
    draft,
    errors: tried ? check.errors : {},
    set: (patch) => setDraft((d) => changedDraft(d, patch)),
    submit: () => {
      setTried(true);
      setDraft((d) => ({ ...d, offered: false }));
      if (check.input) pay.send(check.input);
    },
    submitLabel: submitLabelOf({ saving: pay.saving, reading }),
    busy: pay.blocked || reading,
    sending: pay.sending,
    unread,
    readAgain: () => void read.refetch(),
    problems: problemsOf({
      ...{ earlier: pay.earlier, same: pay.mayBeThis },
      rest: restOf({ owed, counted: pay.counted, ticked: selected.size > 0, read: state }),
      error: pay.error,
      unread,
    }),
  };
}
