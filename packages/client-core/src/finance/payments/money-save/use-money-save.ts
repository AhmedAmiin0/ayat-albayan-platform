import {
  type Mutation,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';
import type {
  FollowedSave,
  MoneySave,
  MoneySaveOptions,
  MoneySend,
  SentSave,
} from './money-save.types';
import { movedBy, repeatedMark } from './repeated-mark';
import { MONEY_SAVES, savesKey } from './saves-key';
import { useAnswerTold } from './use-answer-told';
import { useFollowedSave, useLostBefore } from './use-followed-save';
import { useVisit } from './use-visit';

/** How long a save without an answer is known after its form closed; the sums are read by then. */
export const REMEMBERED_MS = 60 * 60 * 1000;

type Sent<TInput, TAnswer> = Mutation<TAnswer, Error, MoneySend<TInput>>;

const sentSave = <TInput, TAnswer>({
  mutationId,
  state,
}: Sent<TInput, TAnswer>): SentSave<TInput, TAnswer>[] => {
  const { variables, status, data, error } = state;
  return variables ? [{ ...variables, id: mutationId, status, answer: data, error }] : [];
};

const idOf = (sent: { mark: { clientRequestId: string } } | undefined): string =>
  sent?.mark.clientRequestId ?? '';

function standingAt<TInput, TAnswer, TShown>(
  { standing }: Pick<MoneySaveOptions<TInput, TAnswer, TShown>, 'standing'>,
  last: FollowedSave<TInput, TAnswer> | undefined,
) {
  return typeof standing === 'function' ? standing(last) : standing;
}

/**
 * Rule 8 for every form that records money. Its id lives beside the save in the mutation cache and
 * not in the form: a form closed early and opened again repeats it, waits for the answer still on
 * its way, and is told that answer as if it had sent the save itself.
 */
export function useMoneySave<TInput, TAnswer, TShown = unknown>(
  options: MoneySaveOptions<TInput, TAnswer, TShown>,
): MoneySave<TInput, TAnswer> {
  const { target, makeId, save, effects, fits, noTwins, onAnswer } = options;
  const client = useQueryClient();
  const mutationKey = savesKey(target);
  const [cleared, setCleared] = useState<number>();
  const { mutate } = useMutation({
    ...effects,
    mutationKey,
    gcTime: REMEMBERED_MS,
    // Offline it fails at once and says so; a paused one would hold the form without a word.
    networkMode: 'always',
    mutationFn: ({ input, mark }: MoneySend<TInput>) => save(input, mark.clientRequestId),
  });
  // All of them, filtered here: useMutationState does not look again when only its filter changes.
  const saves = useMutationState<SentSave<TInput, TAnswer>[], Sent<TInput, TAnswer>>({
    filters: { mutationKey: MONEY_SAVES },
    select: sentSave,
  })
    .flat()
    .filter((sent) => sent.mark.target === target);
  const { form, forms, found, waited } = useVisit(target, saves);
  const followed = useFollowedSave(saves, { forms, found, fits, noTwins });
  const last = followed?.id === cleared ? undefined : followed;
  useAnswerTold(last, onAnswer);
  const standing = standingAt(options, last);
  const lostBefore = useLostBefore(saves, { target, form, standing });
  const follows = [...lostBefore, idOf(followed)];
  const repeated = repeatedMark(saves, { form, follows, standing });

  const send = (input: TInput) => {
    // Asked at the press itself: a second press before the redraw finds the first one.
    if (client.isMutating({ mutationKey }) > 0) return;
    const mark = repeated ?? { target, clientRequestId: makeId(), standing, form, moved: false };
    mutate({ input, mark: { ...mark, form, moved: movedBy(mark, { form, standing, waited }) } });
  };
  return {
    send,
    known: repeated !== null,
    saving: saves.some(({ status }) => status === 'pending'),
    last,
    tries: saves.filter((sent) => idOf(sent) === idOf(last)).map(({ input }) => input),
    error: last?.error ?? null,
    clear: () => setCleared(followed?.id),
  };
}
