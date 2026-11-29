import { PAYOUT_STATUSES } from '@ab/catalog';
import { t } from '@ab/web-kit';

/** The payout status filter options, in catalogue order. */
export const STATUSES = PAYOUT_STATUSES.map((value) => ({
  value,
  label: t.enums.payoutStatus[value],
}));
