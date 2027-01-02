import { useQueries } from '@tanstack/react-query';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { z } from 'zod';
import { usePortalMe } from '@/portal';
import { portal } from '@/links/api';
import { lessonTarget } from '@/links/lesson-target';
import { linkUrlOf, NO_ID } from '@/links/link-path';
import { goHome } from '@/links/open-linked';
import type { LessonLinkScreenView } from './LessonLinkScreen.types';
import { useOpenLesson } from '@/links/use-open-lesson';
import { failedEmpty, ownerChildren } from './lesson-link-screen.helpers';

/** link/join/[id] and link/lesson/[id]: the lesson id, checked by lessonTarget (rule 12). */
const paramsSchema = z.object({ id: z.string().min(1).catch(NO_ID) });

export function useLessonLinkScreen(): LessonLinkScreenView {
  const { id } = paramsSchema.parse(useLocalSearchParams());
  const me = usePortalMe();
  const studentIds = me.data?.students.map((student) => student.id);
  const each = studentIds !== undefined && studentIds.length > 1 ? studentIds : [];
  const lessons = useQueries({ queries: each.map((s) => portal.portalLessonsQuery(s)) });
  const reports = useQueries({ queries: each.map((s) => portal.portalReportsQuery(s)) });
  const children = ownerChildren(each, {
    lessons: lessons.map((read) => read.data),
    reports: reports.map((read) => read.data),
  });
  const failed = [me, ...lessons, ...reports].filter(failedEmpty);
  const pending = [...lessons, ...reports].some((read) => read.isPending);
  const target = lessonTarget({
    lessonId: id,
    studentIds,
    children,
    pending,
    failed: failed.length > 0,
  });
  useOpenLesson(target.phase === 'open' ? target.href : null);
  return {
    target,
    linkUrl: linkUrlOf(usePathname(), id),
    goHome,
    retry: () => failed.forEach((read) => void read.refetch()),
  };
}
