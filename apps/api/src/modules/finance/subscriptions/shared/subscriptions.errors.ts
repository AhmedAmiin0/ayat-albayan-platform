import { raisedAs, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';

/** subscriptions_currency_unpaid: a payment was recorded before the currency changed. */
export const CURRENCY_ERRORS: PgErrorMap = {
  raised: raisedAs(['package_not_unpaid'], conflict),
};
