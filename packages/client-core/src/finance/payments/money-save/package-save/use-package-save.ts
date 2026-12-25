import { riyadhToday } from '@ab/time';
import { useServerNow } from '../../../../core/clock';
import type { MoneySave, MoneySaveOptions } from '../money-save.types';
import { useMoneySave } from '../use-money-save';
import { madeOtherwise } from './made-otherwise';
import type {
  AnsweredPackage,
  AskedPackage,
  PackageSave,
  SavedPackage,
} from './package-save.types';

type Outcome = 'saved' | 'earlier' | 'cancelled';

function outcomeOf(answered: AnsweredPackage): Outcome {
  if (answered.made.status === 'cancelled') return 'cancelled';
  return madeOtherwise(answered) ? 'earlier' : 'saved';
}

/**
 * Rule 8 for a new package. The API answers a repeated id with that package as it is now: one that
 * is not what was asked for is named by the form, and for one cancelled since it makes its own.
 */
export function usePackageSave<TInput extends AskedPackage, TAnswer extends SavedPackage>(
  options: MoneySaveOptions<TInput, TAnswer>,
): PackageSave<TInput, TAnswer> {
  const today = riyadhToday(useServerNow());
  const money: MoneySave<TInput, TAnswer> = useMoneySave<TInput, TAnswer>({
    ...options,
    onAnswer: (made, asked, sent) => {
      const told: Record<Outcome, () => void> = {
        saved: () => options.onAnswer?.(made, asked, sent),
        earlier: () => undefined,
        cancelled: () => money.send(asked),
      };
      told[outcomeOf({ made, asked, today, tries: money.tries })]();
    },
  });
  const { last, tries } = money;
  const made = last?.answer;
  const outcome = made && outcomeOf({ made, asked: last.input, today, tries });
  return {
    ...money,
    saved: outcome === 'saved' ? made : undefined,
    earlier: outcome === 'earlier' ? made : undefined,
  };
}
