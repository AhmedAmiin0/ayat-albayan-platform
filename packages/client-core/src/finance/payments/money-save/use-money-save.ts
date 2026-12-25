import {
  type Mutation,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';
import type {
  MoneySave,
  MoneySaveMark,
  MoneySaveOptions,
  MoneySend,
  SentSave,
} from './money-save.types';
import { repeatedMark } from './repeated-mark';
import { MONEY_SAVES, savesKey } from './saves-key';
import { useAnswerTold } from './use-answer-told';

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

/**
 * The saves on their way when the form came to their target: a form closed too early left them
 * there. They stay found while the form looks at another target.
 */
function useFoundOnTheWay(target: string, saves: readonly SentSave<unknown, unknown>[]) {
  const onTheWay = () => saves.filter((save) => save.status === 'pending').map((save) => save.id);
  const [found, setFound] = useState(() => ({ target, ids: onTheWay() }));
  if (found.target !== target) setFound({ target, ids: [...found.ids, ...onTheWay()] });
  return found.ids;
}

/** The form's own save, or the one it found; repeated by another form, that try has the answer. */
function followedBy<TInput, TAnswer>(
  saves: readonly SentSave<TInput, TAnswer>[],
  { form, found }: { form: symbol; found: readonly number[] },
): SentSave<TInput, TAnswer> | undefined {
  const own = saves.findLast(({ id, mark }) => mark.form === form || found.includes(id));
  return saves.findLast(({ mark }) => mark.clientRequestId === own?.mark.clientRequestId);
}

/**
 * Rule 8 for every form that records money. Its id lives beside the save in the mutation cache and
 * not in the form: a form closed early and opened again repeats it, waits for the answer still on
 * its way, and is told that answer as if it had sent the save itself.
 */
export function useMoneySave<TInput, TAnswer, TShown = unknown>(
  options: MoneySaveOptions<TInput, TAnswer, TShown>,
): MoneySave<TInput, TAnswer> {
  const { target, makeId, save, effects, onAnswer } = options;
  const client = useQueryClient();
  const mutationKey = savesKey(target);
  const [form] = useState(() => Symbol('money form'));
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
  const found = useFoundOnTheWay(target, saves);
  const followed = followedBy(saves, { form, found });
  const last = followed?.id === cleared ? undefined : followed;
  useAnswerTold(last, onAnswer);
  const standing =
    typeof options.standing === 'function' ? options.standing(last) : options.standing;

  const send = (input: TInput) => {
    // Asked at the press itself: a second press before the redraw finds the first one.
    if (client.isMutating({ mutationKey }) > 0) return;
    const follows = followed?.mark.clientRequestId;
    const repeated = repeatedMark(saves, { form, follows, standing });
    const first = () => ({ target, clientRequestId: makeId(), standing });
    const mark: MoneySaveMark = { ...(repeated ?? first()), form };
    mutate({ input, mark });
  };
  return {
    send,
    saving: saves.some(({ status }) => status === 'pending'),
    last,
    tries: saves
      .filter(({ mark }) => mark.clientRequestId === last?.mark.clientRequestId)
      .map(({ input }) => input),
    error: last?.error ?? null,
    clear: () => setCleared(followed?.id),
  };
}
