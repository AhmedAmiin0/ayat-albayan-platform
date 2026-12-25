import {
  courseActionsKey,
  courseKeys,
  stopDoneLines,
  type StopDone,
  courseStopCalls,
  courseTeacherCalls,
  courseTimesCalls,
  type CourseMoveKind,
} from '@ab/client-core';
import type { CourseStopRequest, CourseStopResult } from '@ab/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { moneyText } from '@/features/finance/subscriptions';
import { t, call } from '@ab/web-kit';

// The student profile's course actions: apps/api course-stop and
// booking/profile. Paths and the key come from @ab/client-core (the same as mobile).

interface Course {
  studentId: string;
  subscriptionId: string;
}

const stops = courseStopCalls(call);
const teacherMoves = courseTeacherCalls(call);
const moves = { teacher: teacherMoves, times: courseTimesCalls(call) };

export const courseStopPreviewQuery = (input: Course) =>
  queryOptions({
    queryKey: courseKeys.stopPreview(input),
    queryFn: () => stops.preview(input.studentId, { subscriptionId: input.subscriptionId }),
  });

export const stopCourse = (studentId: string, body: CourseStopRequest) =>
  stops.stop(studentId, body);

interface CourseMove {
  studentId: string;
  /** Absent: the student's current package. */
  subscriptionId?: string | undefined;
  kind: CourseMoveKind;
}

export const profileCourseQuery = ({ studentId, subscriptionId, kind }: CourseMove) =>
  queryOptions({
    queryKey: courseKeys.move({ studentId, subscriptionId: subscriptionId ?? 'current' }, kind),
    queryFn: () => moves[kind].view(studentId, { subscriptionId }),
  });

export const courseTeachersQuery = (studentId: string) =>
  queryOptions({
    queryKey: courseKeys.teachers(studentId),
    queryFn: () => teacherMoves.teachers(studentId),
  });

/**
 * After a write: the actions, the student (file, lists, status chip), the money and the lessons.
 * Literal roots keep this feature free of an import cycle with the pages that render it.
 */
export function useInvalidateCourseActions(studentId: string): () => Promise<void> {
  const client = useQueryClient();
  return async () => {
    const keys = [courseActionsKey(studentId), ['students'], ['money'], ['lessons'], ['sales']];
    await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
  };
}

type StopInput = Pick<Course, 'studentId'> & {
  currency: string;
  onDone: (done: StopDone) => void;
};

/** Includes the refund amount, the student's status now, the next step and who was told. */
export const stopDoneOf = (result: CourseStopResult, currency: string): StopDone =>
  stopDoneLines({
    result,
    words: t.courseActions.stop,
    format: {
      money: (amount) => moneyText(amount, currency),
      status: (status) => t.enums.studentStatus[status],
    },
  });

/** POST the stop (its body holds the dialog's one idempotency key, rule 8), then re-read. */
export function useStopCourse({ studentId, currency, onDone }: StopInput) {
  const invalidate = useInvalidateCourseActions(studentId);
  return useMutation({
    mutationFn: (body: CourseStopRequest) => stopCourse(studentId, body),
    onSuccess: async (result) => {
      await invalidate();
      onDone(stopDoneOf(result, currency));
    },
  });
}
