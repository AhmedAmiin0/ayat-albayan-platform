import {
  teacherLabel,
  useClock,
  useLessonStatusText,
  usePlatformClassroom,
  useViewerTz,
} from '@ab/web-kit';
import { lengthText } from '@/features/teaching/schedule/edit-time/edit-time-text';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';
import { detailTexts } from './lesson-details';
import type { LessonDetailsProps } from './LessonDetails.types';

export function useLessonDetails({ lesson, onEditTime }: LessonDetailsProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const platform = usePlatformClassroom(lesson.platform_classroom);
  const status = useLessonStatusText();
  const { when, studentLines, teacherLine, ...rest } = detailTexts(lesson, clock);
  return {
    ...rest,
    lesson,
    time: { lesson, when, studentLines, teacherLine, onEditTime },
    length: lengthText(durationMin(lesson)),
    teacherName: teacherLabel(lesson.teacher),
    platform,
    chip: status.chip(lesson.status),
  };
}
