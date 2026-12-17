import { lessonOptions } from '@ab/client-core';
import { useLessonOptions } from '@ab/web-kit/portal/lessons/options/use-lesson-options';
import type { LessonOptionsBarProps } from './LessonOptionsBar.types';

export function useLessonOptionsBar({
  lesson,
  student,
  now,
}: Pick<LessonOptionsBarProps, 'lesson' | 'student' | 'now'>) {
  const { open, setOpen, said, action, ids, send, pick } = useLessonOptions({ lesson, student });
  const options = lessonOptions(lesson, now);
  return { open, setOpen, said, action, ids, send, pick, options };
}
