import type { FollowedSave, MoneySaveOptions, SentSave } from '../money-save.types';

interface Stay<TAnswer> {
  /** Marks what was sent during this stay at the target, and the ids it found on their way. */
  form: symbol;
  waited: readonly string[];
  takenBack: MoneySaveOptions<unknown, TAnswer>['takenBack'];
}

/** Whether the form got what it asked for during this stay at its target. */
export function isFinished<TInput, TAnswer>(
  last: FollowedSave<TInput, TAnswer> | undefined,
  saves: readonly SentSave<TInput, TAnswer>[],
  { form, waited, takenBack }: Stay<TAnswer>,
): boolean {
  const got = last?.asked === true && last.answer !== undefined && !takenBack?.(last.answer);
  const sentHere = saves.flatMap(({ mark }) => (mark.form === form ? mark.clientRequestId : []));
  return got && [...sentHere, ...waited].includes(last.mark.clientRequestId);
}
