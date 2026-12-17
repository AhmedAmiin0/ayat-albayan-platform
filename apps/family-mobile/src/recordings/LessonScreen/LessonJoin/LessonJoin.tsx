import { Button, Note, t } from '@ab/mobile-kit';
import type { LessonJoinProps } from './LessonJoin.types';
import { useLessonJoin } from './use-lesson-join';

/** Opened for an upcoming or live lesson (e.g. from a notification): its way in, by press only. */
export function LessonJoin({ lessonId }: LessonJoinProps) {
  const { note, onJoin } = useLessonJoin({ lessonId });
  if (onJoin) return <Button label={t.portal.join} onPress={onJoin} />;
  return note ? <Note>{note}</Note> : null;
}
