import { listenState } from '@ab/client-core';
import { useResumeMap } from '@ab/web-kit/lesson-files/use-resume';
import { useClock } from '@ab/web-kit/lib/clock';
import { lessonTitle, rowLine } from '@ab/web-kit/portal/recordings/lesson-words';
import { MEDIA } from './recording-row-button.helpers';
import type { Props } from './RecordingRowButton.types';

export function useRecordingRowButton({
  row,
  student,
  parts,
}: Pick<Props, 'row' | 'student' | 'parts'>) {
  const clock = { ...useClock(), tz: student.tz };
  const media = MEDIA[row.media];
  const heard = listenState(useResumeMap(), row.id);
  return {
    media,
    heard,
    title: lessonTitle(row.lesson_starts_at, clock),
    line: rowLine(row, { parts, clock }),
  };
}
