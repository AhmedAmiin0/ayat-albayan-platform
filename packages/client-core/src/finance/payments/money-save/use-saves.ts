import { type Mutation, useMutationState } from '@tanstack/react-query';
import type { MoneySend, SentSave } from './money-save.types';
import { MONEY_SAVES } from './saves-key';

type Sent<TInput, TAnswer> = Mutation<TAnswer, Error, MoneySend<TInput>>;

const sentSave = <TInput, TAnswer>({
  mutationId,
  state,
}: Sent<TInput, TAnswer>): SentSave<TInput, TAnswer>[] => {
  const { variables, status, data, error } = state;
  return variables ? [{ ...variables, id: mutationId, status, answer: data, error }] : [];
};

/** Every save of a target that the app still knows, the last one last. */
export function useSaves<TInput, TAnswer>(target: string): SentSave<TInput, TAnswer>[] {
  // All of them, filtered here: useMutationState does not look again when only its filter changes.
  const all = useMutationState<SentSave<TInput, TAnswer>[], Sent<TInput, TAnswer>>({
    filters: { mutationKey: MONEY_SAVES },
    select: sentSave,
  });
  return all.flat().filter((sent) => sent.mark.target === target);
}
