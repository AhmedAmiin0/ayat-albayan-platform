import { pathKey } from '@ab/mobile-kit';
import type {
  ExpenseKeys,
  MoneyKeys,
  NotifRuleKeys,
  PaymentKeys,
  RootKeys,
} from './ops.keys.types';

const notifRules = pathKey('/admin/notifications');
const payments = pathKey('/payments');

export const meetingKeys: RootKeys = { all: pathKey('/meetings') };
export const lessonKeys: RootKeys = { all: pathKey('/lessons') };
export const notificationKeys: RootKeys = { all: pathKey('/notifications') };

// The catalogue's key carries the settings' fetch time, so a saved field refetches it.
export const notifRuleKeys: NotifRuleKeys = {
  all: notifRules,
  catalogue: (version) => [...notifRules, version],
};

export const paymentKeys: PaymentKeys = { all: payments, lists: [...payments, 'list'] };

// Money moved: the month list, the teachers' ledgers, the summaries and the money lists re-read.
export const moneyKeys: MoneyKeys = {
  moved: ['/payouts', '/teacher-earnings', '/dashboard', '/payments', '/receivables'].map((path) =>
    pathKey(path),
  ),
};

export const expenseKeys: ExpenseKeys = {
  added: ['/expenses', '/dashboard'].map((path) => pathKey(path)),
};
