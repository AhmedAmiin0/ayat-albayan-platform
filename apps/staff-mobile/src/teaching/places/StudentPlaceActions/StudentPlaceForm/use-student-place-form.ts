import { placeErrorText, useStudentPlace } from '@ab/client-core';
import type { PlaceAction } from '@ab/schedule';
import { call, pathKey, t, whenText } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { localDay } from '@/core/lib/money/format';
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
    day: localDay,
    ...{ lesson, action, onDone: () => onDone(text.done) },
  });
  const when = (at: string) => whenText(at, viewer.tz, viewer);
  const said = { words, when, lessonAt: lesson.starts_at, scope: place.scope };
  const textOf = (error: unknown, fallback: string) =>
    error ? placeErrorText(error, { ...said, fallback }) : null;
  return {
    text,
    place,
    leaving: place.leaving.map((s) => ({
      value: s.id,
      label: s.on_lesson === false ? `${s.name} · ${words.onRuleOnly}` : s.name,
      disabled: place.isSaving,
    })),
    pickLeaving: (id: string) => place.pick(place.leaving.find((s) => s.id === id) ?? null),
    error: textOf(place.error, t.common.error),
    previewError: textOf(place.previewError, words.previewFailed),
  };
}
