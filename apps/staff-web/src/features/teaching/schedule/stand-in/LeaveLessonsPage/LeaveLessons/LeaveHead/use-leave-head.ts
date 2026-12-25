import { leavesWithLessonsQuery } from '@ab/client-core';
import type { CoverList, LeaveWithLessons } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, t } from '@ab/web-kit';
import { leaveDaysText } from '@/features/teaching/schedule/stand-in/leave-days';
import { useReaderClock } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/use-reader-clock';
import type { LeaveHeadProps } from './LeaveHead.types';

const NOBODY: LeaveWithLessons['teacher'] = { id: '', name: '' };

/** The lessons in a leave are its teacher's own, so the first one names the teacher too. */
function teacherOf({ rows }: CoverList): LeaveWithLessons['teacher'] {
  const own = rows[0]?.lesson.teacher;
  return own ? { id: own.id, name: own.display_name_ar, tz: own.tz } : NOBODY;
}

/** The days come with the list of leaves; without them the teacher's name still heads the page. */
export function useLeaveHead({ timeOffId, list }: LeaveHeadProps) {
  const { data } = useQuery(leavesWithLessonsQuery(call));
  const clock = useReaderClock();
  const own = teacherOf(list);
  const leave = data?.leaves.find((l) => l.time_off_id === timeOffId);
  const teacher = { ...own, ...leave?.teacher };
  return {
    teacher,
    title: t.hr.standIn.web.leaveOf.replace('{name}', teacher.name),
    days: leave ? leaveDaysText({ ...leave, tz: teacher.tz }, clock) : null,
    left: list.left,
  };
}
