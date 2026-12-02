import { courseCardCalls, courseKeys, readLessonAt } from '@ab/client-core';
import type { RouteOwner as CardTree } from '@ab/catalog';
import type { CourseCardLesson, CourseExtendResult } from '@ab/shared';
import type { LessonView } from '@ab/schedule';
import { queryOptions, useMutation } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { useInvalidateCourseActions } from '@/features/teaching/course-actions/api';

// Calls and keys come from @ab/client-core; the card key sits under the actions' key.

const calls = courseCardCalls(call);

export const courseCardQuery = (input: { studentId: string; tree: CardTree }) =>
  queryOptions({
    queryKey: courseKeys.card(input.studentId, input.tree),
    queryFn: () => calls.card(input),
  });

export const extendPreviewQuery = (input: { studentId: string; subscriptionId: string }) =>
  queryOptions({
    queryKey: courseKeys.extend(input),
    queryFn: () => calls.extendPreview(input),
  });

/**
 * A card lesson's full view for the admin's drawer (GET /lessons over its minute, lessons.read);
 * null = moved or cancelled meanwhile. Not under ['lessons']: the drawer's refresh would empty it.
 */
export const cardLessonQuery = (lesson: CourseCardLesson) =>
  queryOptions({
    queryKey: courseKeys.cardLesson(lesson.id),
    queryFn: () => readLessonAt<LessonView>(call, lesson),
    staleTime: 0,
  });

export function useExtendCourse(input: {
  studentId: string;
  subscriptionId: string;
  onDone: (result: CourseExtendResult) => void;
}) {
  const invalidate = useInvalidateCourseActions(input.studentId);
  return useMutation({
    mutationFn: () => calls.extend(input),
    onSuccess: async (result) => {
      await invalidate();
      input.onDone(result);
    },
  });
}
