import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { FollowedSave, MoneySaveOptions } from '../money-save.types';

/**
 * Tells the open form once what the server answered to each save it follows. Returns whether an
 * answer still has to be told: until then the form shows what it was before that answer, so a
 * press on it would be made without knowing of the booking.
 */
export function useAnswerTold<TInput, TAnswer>(
  save: FollowedSave<TInput, TAnswer> | undefined,
  tellForm: NonNullable<MoneySaveOptions<TInput, TAnswer>['onAnswer']>,
): boolean {
  const begun = useRef(new Set<number>());
  const [told, setTold] = useState<readonly number[]>([]);
  const tell = useEffectEvent(() => {
    if (save?.answer === undefined || begun.current.has(save.id)) return;
    begun.current.add(save.id);
    tellForm(save.answer, save.input, save);
    // Drawn together with what the form makes of the answer.
    setTold((ids) => [...ids, save.id]);
  });
  const id = save?.id;
  const answered = save?.status === 'success';
  useEffect(() => {
    if (answered) tell();
  }, [id, answered]);
  return answered && !told.includes(save.id);
}
