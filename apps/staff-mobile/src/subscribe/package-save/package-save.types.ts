import type { MoneySaveOptions } from '@ab/client-core';
import type { SubscriptionPricing } from '@ab/money';

export interface NewPackageOptions<TInput, TAnswer> extends Pick<
  MoneySaveOptions<TInput, TAnswer>,
  'save' | 'effects' | 'onAnswer'
> {
  /** Which form it is: the answers of two forms differ. */
  form: 'package' | 'sales-package';
  studentId: string;
  /** null while no length is chosen: nothing can be sent. */
  pricing: SubscriptionPricing | null;
  /** The student's packages as the screen has them, where it has them. */
  known?: readonly { id: string }[] | undefined;
}
