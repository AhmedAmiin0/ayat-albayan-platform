import type { SubscriptionStatus } from '@ab/catalog';
import type { MoneySave, MoneySaveOptions } from '@ab/client-core';
import type { SubscriptionPricing } from '@ab/money';

/** What a create answers, of either form. */
export interface SavedPackage {
  status: SubscriptionStatus;
}

export interface PackageSaveOptions<TInput, TAnswer> extends Pick<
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

export interface PackageSave<TInput, TAnswer> extends MoneySave<TInput, TAnswer> {
  /** The package the form's last save made. */
  saved: TAnswer | undefined;
}
