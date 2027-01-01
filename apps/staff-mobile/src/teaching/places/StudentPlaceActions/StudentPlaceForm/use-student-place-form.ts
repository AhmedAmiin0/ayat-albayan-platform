import { placeErrorText, useStudentPlace } from '@ab/client-core';
import type { PlaceAction } from '@ab/schedule';
import { call, pathKey, t, whenText } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { requestId } from '@/core/lib/http/request-id';
import type { StudentPlaceFormProps } from './StudentPlaceForm.types';

const words = t.lessons.place;
const TEXT = {
  add: { submit: words.addSubmit, done: words.added, variant: 'primary' },
  remove: { submit: words.removeSubmit, done: words.removed, variant: 'danger' },
} as const satisfies Record<PlaceAction, object>;

export function useStudentPlaceForm({ lesson, action, onDone }: StudentPlaceFormProps) {
  const viewer = useViewerClock();
  const text = TEXT[action];
  const place = useStudentPlace({
    ...{ call, words, lessonsKey: pathKey('/lessons'), newId: requestId },
    ...{ lesson, action, onDone: () => onDone(text.done) },
  });
  const when = (at: string) => whenText(at, viewer.tz, viewer);
  const texts = { words, fallback: t.common.error, when };
  return {
    text,
    place,
    leaving: lesson.students.map((s) => ({ value: s.id, label: s.name })),
    pickLeaving: (id: string) => place.pick(lesson.students.find((s) => s.id === id) ?? null),
    error: place.error ? placeErrorText(place.error, texts) : null,
  };
}
