import type { MoneySave, MoneySaveOptions } from '../money-save.types';
import { useMoneySave } from '../use-money-save';
import type { PackageSave, SavedPackage } from './package-save.types';

const isCancelled = ({ status }: SavedPackage): boolean => status === 'cancelled';

/**
 * Rule 8 for a new package. The API answers a repeated id with that package as it is now, and one
 * cancelled since is not what was asked for: the form then makes its own.
 */
export function usePackageSave<TInput, TAnswer extends SavedPackage>(
  options: MoneySaveOptions<TInput, TAnswer>,
): PackageSave<TInput, TAnswer> {
  const money: MoneySave<TInput, TAnswer> = useMoneySave<TInput, TAnswer>({
    ...options,
    onAnswer: (answer, input, sent) => {
      if (isCancelled(answer)) money.send(input);
      else options.onAnswer?.(answer, input, sent);
    },
  });
  const answer = money.last?.answer;
  return { ...money, saved: answer && !isCancelled(answer) ? answer : undefined };
}
