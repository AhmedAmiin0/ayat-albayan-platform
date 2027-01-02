import { isWaAuthError, isWaPaymentHold } from '@ab/shared';
import { isRenewalMessage } from './renewal-keys';

/** Why a message failed, as its row keeps it. */
interface Failure {
  error_code?: string | null;
  error_text?: string | null;
}

/** Meta's code inside the text the CRM passes on: «Meta API error: (#131042) …». */
const IN_TEXT = /\(#(\d+)\)/;

const metaCodes = (why: Failure): number[] =>
  [why.error_code, IN_TEXT.exec(why.error_text ?? '')?.[1]].map(Number);

/** The account until an admin fixes it in Meta, so every other message fails the same way. */
const everyones = (code: number): boolean => isWaAuthError(code) || isWaPaymentHold(code);

/**
 * A renewal message whose failure is its own: its job writes again or tells the assistant, so the
 * admins are not asked to send it themselves. A refused token or an unpaid account still rings.
 */
export function renewalFailsAlone(
  row: { dedup_key: string | null; created_by: string | null },
  why: Failure,
): boolean {
  return isRenewalMessage(row) && !metaCodes(why).some(everyones);
}
