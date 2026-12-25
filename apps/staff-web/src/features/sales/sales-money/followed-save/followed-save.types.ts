import type { MoneySaveOptions, SentSave } from '@ab/client-core';

export interface FollowedSaveOptions<TInput, TAnswer> extends Omit<
  MoneySaveOptions<TInput, TAnswer>,
  'standing'
> {
  /** What the target stands at now, given what the form's last save came to. */
  standing: (last: SentSave<TInput, TAnswer> | undefined) => string | number;
}
