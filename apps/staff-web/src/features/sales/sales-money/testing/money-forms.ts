import { fireEvent, screen } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

const PACKAGE = {
  /** A form opened again takes the package of a lost try for its own. */
  again: true,
  path: '/sales/subscriptions',
  save: t.salesMoney.saveSubscription,
  next: t.salesMoney.stepTransfer,
  once: [`${OPEN_SUB.student.name}: 45`],
};

/**
 * The forms of the chat that record money, each with a family it is offered to: how it opens,
 * where it saves, the dialog that follows a booked save, and what the server then holds.
 */
export const MONEY_FORMS = {
  transfer: {
    what: 'a transfer',
    /** A lost transfer is named as an earlier one: it may be refunded since. */
    again: false,
    family: [student({ open: [OPEN_SUB] })],
    open: () => {
      press(t.common.more);
      press(t.salesMoney.recordTransfer);
    },
    path: '/sales/payments',
    title: t.salesMoney.stepTransfer,
    save: t.salesMoney.saveTransfer,
    next: t.salesMoney.becameSubscribed,
    once: [`${OPEN_SUB.id}: 290`],
  },
  package: {
    ...PACKAGE,
    what: 'a new package',
    family: [student()],
    open: () => press(t.salesMoney.newSubscription),
    title: t.salesMoney.newSubscription,
  },
  renewal: {
    ...PACKAGE,
    what: 'a renewal',
    family: [student({ status: 'expired', renew_due: true })],
    open: () => press(t.students.renew),
    title: t.students.renew,
  },
};

export type MoneyForm = (typeof MONEY_FORMS)[keyof typeof MONEY_FORMS];
