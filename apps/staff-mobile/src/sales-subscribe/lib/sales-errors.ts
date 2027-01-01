import { knownApiCode, UploadError } from '@ab/client-core';
import { ApiError, t } from '@ab/mobile-kit';
import { z } from 'zod';
import { isOffline } from '@/core/lib/money/payment-errors';

const messages: Record<string, string | undefined> = {
  ...t.salesMoney.error,
  // Cancelled, or gone, while its transfer was being entered: trying again cannot help.
  subscription_cancelled: t.payments.error.subscription_cancelled,
  subscription_not_found: t.payments.error.subscription_not_found,
  // The custom package price is below the admin's lowest amount.
  discount_too_large: t.paymentLinks.error.discount_too_large,
};

const currencyBody = z.object({ currency: z.string() });

const currencyOf = (error: unknown): string | undefined =>
  error instanceof ApiError ? currencyBody.safeParse(error.body).data?.currency : undefined;

/**
 * What the sales money screens say when a call failed: the API's code in her words
 * (not_your_student, media_expired, start_date_*, attachment_*…; currency_mismatch names the package's), an honest «no answer» offline, else generic.
 */
export function salesErrorText(error: unknown): string {
  if (error instanceof UploadError) return t.payments.mobile.uploadFailed;
  if (isOffline(error)) return t.payments.mobile.offline;
  const text = messages[knownApiCode(error, messages) ?? ''];
  if (text === undefined) return t.salesMoney.error.generic;
  const currency = currencyOf(error);
  return currency === undefined ? text : text.replace('{currency}', currency);
}

/** The same for the save of a package: without an answer it may be there already. */
export const packageErrorText = (error: unknown): string =>
  isOffline(error) ? t.subscriptions.mobile.offline : salesErrorText(error);

/** The refusals that say by themselves why a package left the family's list. */
const tellsWhyGone: Record<string, string | undefined> = {
  subscription_cancelled: t.payments.error.subscription_cancelled,
  subscription_not_found: t.payments.error.subscription_not_found,
};

interface TransferState {
  error: Error | null;
  saving: boolean;
  /** The family's list no longer has the package. */
  gone: boolean;
}

/**
 * The line above the button that saves the transfer: a package that left the list takes no
 * transfer, so an older «try again» gives way to that; none while a save is on its way, which
 * may be what cleared the package.
 */
export function transferProblem({ error, saving, gone }: TransferState): string | undefined {
  if (saving) return undefined;
  if (gone && knownApiCode(error, tellsWhyGone) === null) return t.salesMoney.noLongerDue;
  return error ? salesErrorText(error) : undefined;
}
