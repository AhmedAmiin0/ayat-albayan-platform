import { t } from '@ab/mobile-kit';
import { useJoinOpen } from '@/classroom';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { studentNames } from '@/today';
import { confirmLeads } from '@/calendar/agenda/lesson-can';
import type { LessonLeadProps } from './LessonLead.types';

/** Confirm exists only while lesson_confirmation_required is on, as in LessonRowActions. */
export function useLessonLead({ lesson, action }: LessonLeadProps) {
  const joinOpen = useJoinOpen(lesson);
  const { required } = useLessonStatusText();
  return {
    shown: required && confirmLeads(lesson, joinOpen),
    label: `${t.today.confirm} — ${studentNames(lesson)}`,
    busy: action.busyId === lesson.id,
    error: action.errorFor(lesson.id),
    confirm: () => action.confirm(lesson.id),
  };
}
