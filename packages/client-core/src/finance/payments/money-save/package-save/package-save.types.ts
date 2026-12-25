import type { SubscriptionStatus } from '@ab/catalog';
import type { MoneySave } from '../money-save.types';

/** What a create answers, of whichever form. */
export interface SavedPackage {
  status: SubscriptionStatus;
}

export interface PackageSave<TInput, TAnswer> extends MoneySave<TInput, TAnswer> {
  /** The package that the form's last save made. */
  saved: TAnswer | undefined;
}
