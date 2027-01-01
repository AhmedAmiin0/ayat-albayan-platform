import { useState } from 'react';
import type { FollowedSave, MoneySaveOptions, SentSave } from '../money-save.types';
import { bookedBy, isAsked } from './is-asked';

type Saves<TInput, TAnswer> = readonly SentSave<TInput, TAnswer>[];

interface OpenForm<TInput, TAnswer> extends Pick<
  MoneySaveOptions<TInput, TAnswer>,
  'fits' | 'replayed'
> {
  /** The form's marks, and the saves it found on their way. */
  forms: readonly symbol[];
  found: readonly number[];
}

/** The form's own save, or the one it found; repeated by another form, that try has the answer. */
function followedBy<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  { forms, found }: Pick<OpenForm<TInput, TAnswer>, 'forms' | 'found'>,
): SentSave<TInput, TAnswer> | undefined {
  const own = saves.filter(({ id, mark }) => forms.includes(mark.form) || found.includes(id));
  const id = own.at(-1)?.mark.clientRequestId;
  return saves.filter(({ mark }) => mark.clientRequestId === id).at(-1);
}

/** Settled when the answer comes: what is entered after it does not change what it answered. */
function useAsked<TInput, TAnswer>(
  save: SentSave<TInput, TAnswer> | undefined,
  asks: (answered: SentSave<TInput, TAnswer>, answer: TAnswer) => boolean,
): boolean {
  const [settled, setSettled] = useState<{ id: number; asked: boolean }>();
  if (save?.answer === undefined) return true;
  if (settled?.id === save.id) return settled.asked;
  const asked = asks(save, save.answer);
  setSettled({ id: save.id, asked });
  return asked;
}

/** The save of its target that an open form follows, and whether its answer is the form's own. */
export function useFollowedSave<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  at: OpenForm<TInput, TAnswer>,
): FollowedSave<TInput, TAnswer> | undefined {
  const followed = followedBy(saves, at);
  const by = (save: SentSave<TInput, TAnswer>) =>
    bookedBy(save, saves, save.answer && at.replayed?.(save.answer));
  const asked = useAsked(followed, (save, answer) => {
    const { input, mark } = save;
    const sent = { input, own: at.forms.includes(mark.form), bookedBy: by(save) };
    return isAsked({ answer, moved: mark.moved }, sent, at);
  });
  return followed && { ...followed, asked, bookedBy: by(followed) };
}
