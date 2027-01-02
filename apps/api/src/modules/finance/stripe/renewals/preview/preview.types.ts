import type { ChargeQuote } from '@ab/money';
import type { RenewalVerdict } from '@ab/shared';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';

/** A package with no lesson left, and when its last one ended. */
export interface FinishedPackage {
  subscription_id: string;
  ended_at: string;
}

/** The newest of them, and how many there are. */
export interface FinishedLately {
  packages: readonly FinishedPackage[];
  total: number;
}

/** What the platform would do about a package, and today's price when one was asked for. */
export interface Judged {
  facts: RenewalFacts;
  verdict: RenewalVerdict;
  quote: ChargeQuote | null;
}
