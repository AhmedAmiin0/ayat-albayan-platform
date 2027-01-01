import { riyadhToday } from '@ab/time';
import { useServerNow } from '../../../../core/clock';
import { useMoneySave } from '../use-money-save';
import { madeOtherwise } from './made-otherwise';
import type {
  AskedPackage,
  PackageSave,
  PackageSaveOptions,
  SavedPackage,
} from './package-save.types';

/** What a person picks: the price on screen may be another by the time of the answer. */
const picksOf = ({ pricing, startsOn, customPrice, lessonsUsedBefore }: AskedPackage) =>
  JSON.stringify([pricing, startsOn, customPrice, lessonsUsedBefore]);

const isCancelled = ({ status }: SavedPackage): boolean => status === 'cancelled';

/**
 * Rule 8 for a new package. The API answers a repeated id with that package as it is now: one that
 * is not what was asked for is named by the form, and for one cancelled since it makes its own.
 */
export function usePackageSave<TInput extends AskedPackage, TAnswer extends SavedPackage>({
  entered,
  ...options
}: PackageSaveOptions<TInput, TAnswer>): PackageSave<TInput, TAnswer> {
  const today = riyadhToday(useServerNow());
  const stands = (made: TAnswer, input: TInput, own: boolean): boolean => {
    if (entered === null) return false;
    if (own) return picksOf(entered) === picksOf(input);
    return !madeOtherwise({ asked: entered, made, today, tries: [input] });
  };
  const money = useMoneySave<TInput, TAnswer>({
    ...options,
    noTwins: true,
    takenBack: isCancelled,
    fits: (made, { input, own, bookedBy }) =>
      stands(made, input, own) &&
      (isCancelled(made) || !madeOtherwise({ made, asked: input, today, tries: bookedBy })),
    onAnswer: (made, asked, sent) => {
      if (sent.asked) options.onAnswer?.(made, asked, sent);
    },
  });
  const { finished, last, earlier } = money;
  return {
    ...money,
    saved: finished ? last?.answer : undefined,
    earlier: earlier && !isCancelled(earlier) ? earlier : undefined,
  };
}
