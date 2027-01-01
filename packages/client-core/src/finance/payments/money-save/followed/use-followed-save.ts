import { useState } from 'react';
import type { FollowedSave, MoneySaveOptions, SentSave } from '../money-save.types';
import { bookedBy, isAsked } from './is-asked';

type Saves<TInput, TAnswer> = readonly SentSave<TInput, TAnswer>[];

interface OpenForm<TInput, TAnswer> extends Pick<
  MoneySaveOptions<TInput, TAnswer>,
  'fits' | 'replayed' | 'mayBeThis'
> {
  /** The form's marks, that of this stay last, and the saves it found on their way. */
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

/** Another form's press leaves no doubt in the one that sent the id itself during this stay. */
function isInDoubt(
  { mark }: SentSave<unknown, unknown>,
  saves: Saves<unknown, unknown>,
  forms: readonly symbol[],
): boolean {
  const isOwnSend = ({ mark: sent }: SentSave<unknown, unknown>) =>
    sent.form === forms.at(-1) && sent.clientRequestId === mark.clientRequestId && !sent.inDoubt;
  return mark.inDoubt === true && !saves.some(isOwnSend);
}

type Verdict = Pick<FollowedSave<unknown, unknown>, 'asked' | 'mayBeThis'>;

/** Settled when the answer comes: what is entered after it does not change what it answered. */
function useVerdict<TInput, TAnswer>(
  save: SentSave<TInput, TAnswer> | undefined,
  judge: (answered: SentSave<TInput, TAnswer>, answer: TAnswer) => Verdict,
): Verdict {
  const [settled, setSettled] = useState<{ id: number; verdict: Verdict }>();
  if (save?.answer === undefined) return { asked: true, mayBeThis: false };
  if (settled?.id === save.id) return settled.verdict;
  const verdict = judge(save, save.answer);
  setSettled({ id: save.id, verdict });
  return verdict;
}

/** The save of its target that an open form follows, and whether its answer is the form's own. */
export function useFollowedSave<TInput, TAnswer>(
  saves: Saves<TInput, TAnswer>,
  at: OpenForm<TInput, TAnswer>,
): FollowedSave<TInput, TAnswer> | undefined {
  const followed = followedBy(saves, at);
  const by = (save: SentSave<TInput, TAnswer>) =>
    bookedBy(save, saves, save.answer && at.replayed?.(save.answer));
  const verdict = useVerdict(followed, (save, answer) => {
    const { input, mark } = save;
    const sent = { input, own: at.forms.includes(mark.form), bookedBy: by(save) };
    return {
      asked: isAsked({ answer, inDoubt: isInDoubt(save, saves, at.forms) }, sent, at),
      mayBeThis: at.mayBeThis?.(answer, sent) === true,
    };
  });
  return followed && { ...followed, ...verdict, bookedBy: by(followed) };
}
