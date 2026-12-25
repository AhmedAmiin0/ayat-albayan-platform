import { useEffect, useEffectEvent, useRef } from 'react';
import type { FollowedSave, MoneySaveOptions } from './money-save.types';

/** Tells the open form once what the server answered to each save it follows. */
export function useAnswerTold<TInput, TAnswer>(
  save: FollowedSave<TInput, TAnswer> | undefined,
  onAnswer: MoneySaveOptions<TInput, TAnswer>['onAnswer'],
): void {
  const told = useRef(new Set<number>());
  const tell = useEffectEvent(() => {
    if (save?.answer === undefined || told.current.has(save.id)) return;
    told.current.add(save.id);
    onAnswer?.(save.answer, save.input, save);
  });
  const id = save?.id;
  const answered = save?.status === 'success';
  useEffect(() => {
    if (answered) tell();
  }, [id, answered]);
}
