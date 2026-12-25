import { riyadhToday } from '@ab/time';
import { useServerNow } from '../../../../core/clock';
import type { MoneySave } from '../money-save.types';
import { useMoneySave } from '../use-money-save';
import { madeOtherwise } from './made-otherwise';
import type {
  AnsweredPackage,
  AskedPackage,
  PackageSave,
  PackageSaveOptions,
  SavedPackage,
} from './package-save.types';

/** What a person picks: the price on screen may be another by the time of the answer. */
const picksOf = ({ pricing, startsOn, customPrice, lessonsUsedBefore }: AskedPackage) =>
  JSON.stringify([pricing, startsOn, customPrice, lessonsUsedBefore]);

type Outcome = 'saved' | 'earlier' | 'cancelled' | 'gone';

/** `fits`: the package is also what the form asks for when the answer comes. */
function outcomeOf(answered: AnsweredPackage, fits: boolean): Outcome {
  if (answered.made.status === 'cancelled') return fits ? 'cancelled' : 'gone';
  return !fits || madeOtherwise(answered) ? 'earlier' : 'saved';
}

/**
 * Rule 8 for a new package. The API answers a repeated id with that package as it is now: one that
 * is not what was asked for is named by the form, and for one cancelled since it makes its own.
 */
export function usePackageSave<TInput extends AskedPackage, TAnswer extends SavedPackage>({
  entered,
  ...options
}: PackageSaveOptions<TInput, TAnswer>): PackageSave<TInput, TAnswer> {
  const today = riyadhToday(useServerNow());
  const money: MoneySave<TInput, TAnswer> = useMoneySave<TInput, TAnswer>({
    ...options,
    noTwins: true,
    fits: (made, sent, own) =>
      entered !== null &&
      (own
        ? picksOf(entered) === picksOf(sent)
        : !madeOtherwise({ asked: entered, made, today, tries: [sent] })),
    onAnswer: (made, asked, sent) => {
      const told: Record<Outcome, () => void> = {
        saved: () => options.onAnswer?.(made, asked, sent),
        earlier: () => undefined,
        cancelled: () => money.send(asked),
        gone: () => undefined,
      };
      told[outcomeOf({ made, asked, today, tries: money.tries }, sent.asked)]();
    },
  });
  const { last, tries } = money;
  const made = last?.answer;
  const outcome = made && outcomeOf({ made, asked: last.input, today, tries }, last.asked);
  return {
    ...money,
    saved: outcome === 'saved' ? made : undefined,
    earlier: outcome === 'earlier' ? made : undefined,
  };
}
