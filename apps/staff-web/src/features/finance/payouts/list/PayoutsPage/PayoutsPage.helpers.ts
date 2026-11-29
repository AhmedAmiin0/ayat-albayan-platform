import type { PayoutView } from '@/features/finance/payouts/api';
import { payoutColumns } from '@/features/finance/payouts/list/payout-columns';
import type { PayoutHandlers } from './PayoutsPage.types';

export const teacherOptions = (rows: readonly PayoutView[]) =>
  [...new Set(rows.map((p) => p.teacher.display_name_ar))].map((n) => ({ value: n, label: n }));

export const payoutsTotal = (rows: readonly PayoutView[]) => rows.reduce((n, p) => n + p.amount, 0);

export const payoutTableColumns = (rows: readonly PayoutView[], handlers: PayoutHandlers) =>
  payoutColumns({
    teachers: teacherOptions(rows),
    onAction: (p, action) => handlers[action](p),
  });
