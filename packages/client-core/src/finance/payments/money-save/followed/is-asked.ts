import type { AnsweredSend, MoneySaveOptions, SentSave } from '../money-save.types';

type Judge<TInput, TAnswer> = Pick<MoneySaveOptions<TInput, TAnswer>, 'fits' | 'replayed'>;

/**
 * What may have booked an answered save. Every send of an id books it at most once: the server
 * says whether this one did, or an earlier one, whichever form sent that.
 */
export function bookedBy<TInput, TAnswer>(
  save: SentSave<TInput, TAnswer>,
  saves: readonly SentSave<TInput, TAnswer>[],
  replayed: boolean | undefined,
): TInput[] {
  if (replayed === false) return [save.input];
  const { clientRequestId } = save.mark;
  const all = saves.filter(({ mark }) => mark.clientRequestId === clientRequestId);
  const others = all.filter(({ id }) => id !== save.id);
  return (replayed && others.length > 0 ? others : all).map(({ input }) => input);
}

/**
 * The server answered with an earlier payment beside which the entry may be a second one: another
 * send booked it, and the sum had moved by the first press of a form that knew of no try.
 */
const isSecondOne = (replayed: boolean | undefined, moved: boolean | undefined): boolean =>
  replayed === true && moved === true;

/**
 * Whether what a save booked is what the form asks for. A form that sent it and hears that this
 * very send booked it has nothing left to ask. Without the server's word only the comparison with
 * what is filled in is left: a sum that moved says nothing by itself.
 */
export function isAsked<TInput, TAnswer>(
  { answer, moved }: { answer: TAnswer; moved: boolean | undefined },
  sent: AnsweredSend<TInput>,
  { fits = () => true, replayed }: Judge<TInput, TAnswer>,
): boolean {
  const before = replayed?.(answer);
  if (sent.own && before === false) return true;
  return !isSecondOne(before, moved) && fits(answer, sent);
}
