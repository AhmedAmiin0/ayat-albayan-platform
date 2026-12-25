import { useState } from 'react';
import type { FollowedSave, MoneySaveMark, MoneySaveOptions, SentSave } from './money-save.types';
import { repeatedMark } from './repeated-mark';

type Saves<TInput, TAnswer> = readonly SentSave<TInput, TAnswer>[];

interface OpenForm<TInput, TAnswer> extends Pick<MoneySaveMark, 'form' | 'item' | 'target'> {
  fits: MoneySaveOptions<TInput, TAnswer>['fits'];
}

/**
 * The saves on their way when the form came to their target: a form closed too early left them
 * there. They stay found while the form looks at another target.
 */
function useFoundOnTheWay(target: string, saves: Saves<unknown, unknown>) {
  const onTheWay = () => saves.filter((save) => save.status === 'pending').map((save) => save.id);
  const [found, setFound] = useState(() => ({ target, ids: onTheWay() }));
  if (found.target !== target) setFound({ target, ids: [...found.ids, ...onTheWay()] });
  return found.ids;
}

/** The form's own save, or the one it found; repeated by another form, that try has the answer. */
function followedBy<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  { form, found }: { form: symbol; found: readonly number[] },
): SentSave<TInput, TAnswer> | undefined {
  const own = saves.findLast(({ id, mark }) => mark.form === form || found.includes(id));
  return saves.findLast(({ mark }) => mark.clientRequestId === own?.mark.clientRequestId);
}

type Asking<TInput, TAnswer> = Pick<OpenForm<TInput, TAnswer>, 'form' | 'fits'>;

function isAsked<TInput, TAnswer>(
  { answer, input, mark }: SentSave<TInput, TAnswer>,
  { form, fits }: Asking<TInput, TAnswer>,
): boolean {
  if (mark.form === form) return !mark.moved;
  return answer === undefined || !fits || fits(answer, input);
}

/** Settled when the answer comes: what is entered after it does not change what it answered. */
function useAsked<TInput, TAnswer>(
  save: SentSave<TInput, TAnswer> | undefined,
  at: Asking<TInput, TAnswer>,
): boolean {
  const [settled, setSettled] = useState<{ id: number; asked: boolean }>();
  if (save?.answer === undefined) return true;
  if (settled?.id === save.id) return settled.asked;
  const asked = isAsked(save, at);
  setSettled({ id: save.id, asked });
  return asked;
}

/** The save of its target that an open form follows, and whether its answer is the form's own. */
export function useFollowedSave<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  at: OpenForm<TInput, TAnswer>,
): FollowedSave<TInput, TAnswer> | undefined {
  const found = useFoundOnTheWay(at.target, saves);
  const followed = followedBy(saves, { form: at.form, found });
  const asked = useAsked(followed, at);
  return followed && { ...followed, asked };
}

/**
 * The lost ids that were the form's to repeat when it came to their target. The sum may move under
 * the open form, by that very payment: what was filled in before is still a repeat of it.
 */
export function useLostBefore(
  saves: Saves<unknown, unknown>,
  { target, form, item, standing }: Omit<MoneySaveMark, 'clientRequestId'>,
): readonly string[] {
  const lost = () => {
    const mark = repeatedMark(saves, { form, standing, item });
    return mark ? [mark.clientRequestId] : [];
  };
  const [held, setHeld] = useState(() => ({ target, ids: lost() }));
  if (held.target !== target) setHeld({ target, ids: [...held.ids, ...lost()] });
  return held.ids;
}
