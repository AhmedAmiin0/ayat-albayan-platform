import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isFinished, useAnswerTold, useFollowedSave, useRepeatedMark, useVisit } from './followed';
import { isOutOfDate } from './is-out-of-date';
import type {
  FollowedSave,
  MoneySave,
  MoneySaveOptions,
  MoneySend,
  SentSave,
} from './money-save.types';
import { isInDoubt, needsNoSums } from './repeated-mark';
import { savesKey } from './saves-key';
import { useSaves } from './use-saves';

/** How long a save without an answer is known after its form closed; the sums are read by then. */
export const REMEMBERED_MS = 60 * 60 * 1000;

function standingAt<TInput, TAnswer, TShown>(
  { standing }: Pick<MoneySaveOptions<TInput, TAnswer, TShown>, 'standing'>,
  last: FollowedSave<TInput, TAnswer> | undefined,
) {
  return typeof standing === 'function' ? standing(last) : standing;
}

const isPending = ({ status }: SentSave<unknown, unknown>): boolean => status === 'pending';

const isOwnPending = (save: SentSave<unknown, unknown>, forms: readonly symbol[]): boolean =>
  isPending(save) && forms.includes(save.mark.form);

/** What the form shows of the save it follows. */
const shownOf = <TInput, TAnswer>(
  last: FollowedSave<TInput, TAnswer> | undefined,
  forms: readonly symbol[],
) => ({
  sending: last !== undefined && isOwnPending(last, forms),
  last,
  error: last?.error ?? null,
  earlier: last && !last.asked ? last.answer : undefined,
});

/**
 * Rule 8 for every form that records money. Its id lives beside the save in the mutation cache and
 * not in the form: a form closed early and opened again repeats it, waits for the answer still on
 * its way, and is told that answer as if it had sent the save itself.
 */
export function useMoneySave<TInput, TAnswer, TShown = unknown>(
  options: MoneySaveOptions<TInput, TAnswer, TShown>,
): MoneySave<TInput, TAnswer> {
  const { target, makeId, save, effects, fits, mayBeThis } = options;
  const { noTwins, replayed, onAnswer, takenBack } = options;
  const client = useQueryClient();
  const [cleared, setCleared] = useState<number>();
  const { mutate } = useMutation({
    ...effects,
    mutationKey: savesKey(target),
    gcTime: REMEMBERED_MS,
    // Offline it fails at once and says so; a paused one would hold the form without a word.
    networkMode: 'always',
    mutationFn: ({ input, mark }: MoneySend<TInput>) =>
      save(input, mark.clientRequestId, mark.inDoubt === true),
  });
  const saves = useSaves<TInput, TAnswer>(target);
  const { form, forms, found, waited } = useVisit(target, saves);
  const followed = useFollowedSave(saves, { forms, found, fits, replayed, mayBeThis });
  const last = followed?.id === cleared ? undefined : followed;
  const standing = standingAt(options, last);
  const repeated = useRepeatedMark(saves, {
    ...{ target, form, standing, noTwins },
    followed: followed ? [followed.mark] : [],
  });

  const stay = { form, forms, standing, waited };
  const post = (input: TInput) => {
    const mark = repeated ?? { target, clientRequestId: makeId(), standing, form, inDoubt: false };
    mutate({ input, mark: { ...mark, form, inDoubt: isInDoubt(mark, stay) } });
  };
  const untold = useAnswerTold(last, (answer, input, sent) =>
    sent.asked && takenBack?.(answer) ? post(input) : onAnswer?.(answer, input, sent),
  );
  const saving = untold || saves.some(isPending);
  const finished = isFinished(last, saves, { form, waited, takenBack });
  const blocked = [saving, finished].includes(true);
  return {
    ...shownOf(last, forms),
    send: (input) => {
      if (!blocked && !isOutOfDate(client, { target, drawn: saves })) post(input);
    },
    known: needsNoSums(stay, repeated),
    mayBeThis: last?.mayBeThis === true,
    ...{ saving, finished, blocked },
    clear: () => setCleared(followed?.id),
  };
}
