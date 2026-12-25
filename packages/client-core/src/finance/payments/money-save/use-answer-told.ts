import { useEffect, useEffectEvent, useRef } from 'react';
import type { MoneySaveOptions, SentSave } from './money-save.types';

/** Tells the open form once what the server answered to the save it follows. */
export function useAnswerTold<TInput, TAnswer>(
  save: SentSave<TInput, TAnswer> | undefined,
  onAnswer: MoneySaveOptions<TInput, TAnswer>['onAnswer'],
): void {
  const told = useRef<number>(undefined);
  const tell = useEffectEvent(() => {
    if (save?.answer === undefined || told.current === save.id) return;
    told.current = save.id;
    onAnswer?.(save.answer, save.input);
  });
  const id = save?.id;
  const answered = save?.status === 'success';
  useEffect(() => {
    if (answered) tell();
  }, [id, answered]);
}
