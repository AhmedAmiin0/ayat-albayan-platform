import { type MoneySave, useMoneySave } from '@ab/client-core';
import { requestId } from '@/core/lib/http/request-id';
import type { PackageSave, PackageSaveOptions, SavedPackage } from './package-save.types';

const isCancelled = ({ status }: SavedPackage): boolean => status === 'cancelled';

/**
 * Rule 8 for a new package: one id for each student and pricing until the API has answered. A
 * retry, or a save that changes only the rest, replays the package already made; another student
 * or another price is a package of its own.
 */
export function usePackageSave<TInput, TAnswer extends SavedPackage>(
  options: PackageSaveOptions<TInput, TAnswer>,
): PackageSave<TInput, TAnswer> {
  const { form, studentId, pricing, known = [], onAnswer, ...rest } = options;
  const money: MoneySave<TInput, TAnswer> = useMoneySave<TInput, TAnswer>({
    ...rest,
    target: `${form} ${studentId}`,
    standing: known.map(({ id }) => id).join(' '),
    item: JSON.stringify(pricing),
    makeId: requestId,
    onAnswer: (answer, input) => {
      // The API replays a lost package as it is now: one cancelled since is not what was asked for.
      if (isCancelled(answer)) money.send(input);
      else onAnswer?.(answer, input);
    },
  });
  const answer = money.last?.answer;
  return { ...money, saved: answer && !isCancelled(answer) ? answer : undefined };
}
