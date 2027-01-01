import { placeErrorText, useStudentPlace } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import type { PlaceAction } from '@ab/schedule';
import { call, dateLabel, t, useClock, useViewerTz } from '@ab/web-kit';
import { LESSONS_KEY } from '@/features/teaching/schedule/api';
import type { StudentPlaceFormProps } from './StudentPlaceForm.types';

const words = t.lessons.place;
const TEXT = {
  add: { title: words.add, submit: words.addSubmit, done: words.added, variant: 'primary' },
  remove: {
    title: words.remove,
    submit: words.removeSubmit,
    done: words.removed,
    variant: 'danger',
  },
} as const satisfies Record<PlaceAction, object>;

export function useStudentPlaceForm({ lesson, action, onDone }: StudentPlaceFormProps) {
  const clock = useClock();
  const tz = useViewerTz();
  const text = TEXT[action];
  const place = useStudentPlace({
    ...{ call, words, lessonsKey: LESSONS_KEY, newId: () => crypto.randomUUID() },
    day: dateLabel,
    ...{ lesson, action, onDone: () => onDone(text.done) },
  });
  const when = (at: string) => lessonWhenAt(new Date(at), { tz, ...clock });
  const said = { words, when, lessonAt: lesson.starts_at, scope: place.scope };
  const textOf = (error: unknown, fallback: string) =>
    error ? placeErrorText(error, { ...said, fallback }) : null;
  return {
    text,
    place,
    leaving: place.leaving.map((s) => ({
      ...{ value: s.id, label: s.name },
      detail: s.on_lesson === false ? words.onRuleOnly : (s.code ?? undefined),
    })),
    pickLeaving: (id: string) => place.pick(place.leaving.find((s) => s.id === id) ?? null),
    error: textOf(place.error, t.common.error),
    previewError: textOf(place.previewError, words.previewFailed),
  };
}
