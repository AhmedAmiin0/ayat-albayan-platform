import { useState } from 'react';
import type { FollowedSave, MoneySaveMark, MoneySaveOptions, SentSave } from './money-save.types';
import { repeatedMark } from './repeated-mark';

type Saves<TInput, TAnswer> = readonly SentSave<TInput, TAnswer>[];

interface OpenForm<TInput, TAnswer> {
  /** The form's marks, and the saves it found on their way. */
  forms: readonly symbol[];
  found: readonly number[];
  fits: MoneySaveOptions<TInput, TAnswer>['fits'];
  noTwins: MoneySaveOptions<TInput, TAnswer>['noTwins'];
}

/** The form's own save, or the one it found; repeated by another form, that try has the answer. */
function followedBy<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  { forms, found }: Pick<OpenForm<TInput, TAnswer>, 'forms' | 'found'>,
): SentSave<TInput, TAnswer> | undefined {
  const own = saves.findLast(({ id, mark }) => forms.includes(mark.form) || found.includes(id));
  return saves.findLast(({ mark }) => mark.clientRequestId === own?.mark.clientRequestId);
}

type Asking<TInput, TAnswer> = Omit<OpenForm<TInput, TAnswer>, 'found'>;

function isAsked<TInput, TAnswer>(
  { answer, input, mark }: SentSave<TInput, TAnswer>,
  { forms, fits, noTwins }: Asking<TInput, TAnswer>,
): boolean {
  const inDoubt = mark.moved && !noTwins;
  const own = forms.includes(mark.form);
  return !inDoubt && (answer === undefined || !fits || fits(answer, input, own));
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
  const followed = followedBy(saves, at);
  const asked = useAsked(followed, at);
  return followed && { ...followed, asked };
}

/**
 * The lost ids that were the form's to repeat when it came to their target. The sum may move under
 * the open form, by that very payment: what was filled in before is still a repeat of it.
 */
export function useLostBefore(
  saves: Saves<unknown, unknown>,
  { target, form, standing }: Omit<MoneySaveMark, 'clientRequestId'>,
): readonly string[] {
  const lost = () => {
    const mark = repeatedMark(saves, { form, standing });
    return mark ? [mark.clientRequestId] : [];
  };
  const [held, setHeld] = useState(() => ({ target, ids: lost() }));
  if (held.target !== target) setHeld({ target, ids: [...held.ids, ...lost()] });
  return held.ids;
}
