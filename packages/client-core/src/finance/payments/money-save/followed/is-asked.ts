import type { AnsweredSend, MoneySaveOptions, SentSave } from '../money-save.types';

type Saves<TInput, TAnswer> = readonly SentSave<TInput, TAnswer>[];

/** All that was sent with the id of a save, by any form; it booked only the first that arrived. */
export function sentWith<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  { mark }: SentSave<TInput, TAnswer>,
): TInput[] {
  const same = saves.filter((save) => save.mark.clientRequestId === mark.clientRequestId);
  return same.map(({ input }) => input);
}

/** Whether what a save booked is what the form asks for. */
export function isAsked<TInput, TAnswer>(
  answer: TAnswer,
  sent: AnsweredSend<TInput>,
  { fits }: Pick<MoneySaveOptions<TInput, TAnswer>, 'fits'>,
): boolean {
  return fits?.(answer, sent) ?? true;
}
