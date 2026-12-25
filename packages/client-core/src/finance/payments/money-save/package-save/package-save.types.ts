import type { SubscriptionPricing, SubscriptionView } from '@ab/money';
import type { MoneySave, MoneySaveOptions } from '../money-save.types';

/** What a form asks for: the terms of a package that its answer is compared with. */
export interface AskedPackage {
  pricing: SubscriptionPricing;
  /** The first day; without it the API picks one. */
  startsOn?: string | undefined;
  /** An own price, typed in place of the quoted one. */
  customPrice?: number | undefined;
  /** The quoted price that the form showed. */
  expectedPrice?: number | undefined;
  /** Lessons taken before the platform; left out: none. */
  lessonsUsedBefore?: number | undefined;
}

/** What a create answers, of whichever form: the package as it is now. */
export type SavedPackage = Pick<
  SubscriptionView,
  | 'status'
  | 'package'
  | 'duration'
  | 'lessons_total'
  | 'lessons_used_before'
  | 'price'
  | 'starts_on'
  | 'paid'
>;

/** An answer beside what it was asked for. */
export interface AnsweredPackage {
  asked: AskedPackage;
  made: SavedPackage;
  /** All that was asked for with this id, `asked` itself included. */
  tries: readonly AskedPackage[];
  /** The academy's day when the form opened, which is the first day it offers. */
  today: string;
}

export interface PackageSaveOptions<TInput, TAnswer> extends Omit<
  MoneySaveOptions<TInput, TAnswer>,
  'fits' | 'noTwins'
> {
  /** What the form asks for by now, or null while it is not complete. */
  entered: AskedPackage | null;
}

export interface PackageSave<TInput, TAnswer> extends MoneySave<TInput, TAnswer> {
  /** The package that the form's last save made. */
  saved: TAnswer | undefined;
  /** The package of an earlier try, which that save was answered with; its own was not made. */
  earlier: TAnswer | undefined;
}
