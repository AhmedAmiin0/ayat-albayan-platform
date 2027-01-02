import type { SubscriptionView } from '@ab/money';

export type MadePackage = Pick<
  SubscriptionView,
  'package' | 'duration' | 'lessons_total' | 'price' | 'currency' | 'starts_on'
>;

export interface EarlierPackageProps {
  /** The package of an earlier try, when the last save was answered with it. */
  made: MadePackage | undefined;
}
