import { type MoneySave, type SentSave, useMoneySave } from '@ab/client-core';
import { useState } from 'react';
import type { FollowedSaveOptions } from './followed-save.types';

const unanswered = <TInput, TAnswer>(last: SentSave<TInput, TAnswer> | undefined) =>
  last?.status === 'success' ? undefined : last;

/**
 * A money save whose form goes on with the save it follows, its own or the one it found on its
 * way: until that is answered the target stands where it stood when that save went out. The sum
 * the save has moved by itself then neither turns its repeat into a second payment nor, once the
 * form is closed, a later payment into its repeat.
 */
export function useFollowedSave<TInput, TAnswer>({
  standing,
  ...options
}: FollowedSaveOptions<TInput, TAnswer>): MoneySave<TInput, TAnswer> {
  const [held, setHeld] = useState(() => standing(undefined));
  const save = useMoneySave({ ...options, standing: held });
  const now = unanswered(save.last)?.mark.standing ?? standing(save.last);
  if (now !== held) setHeld(now);
  return save;
}
