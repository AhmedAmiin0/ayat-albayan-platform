import { useQueries } from '@tanstack/react-query';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { z } from 'zod';
import { usePortalMe } from '@/portal';
import { portal } from '@/links/api';
import { lessonTarget } from '@/links/lesson-target';
import { linkUrlOfPath } from '@/links/link-path';
import { ownerChildren } from './lesson-link-screen.helpers';

/** link/join/[id] and link/lesson/[id]: the lesson id, checked by lessonTarget (rule 12). */
const paramsSchema = z.object({ id: z.string() });

export function useLessonLinkScreen() {
  const { id } = paramsSchema.parse(useLocalSearchParams());
  const studentIds = usePortalMe().data?.students.map((student) => student.id);
  const each = studentIds !== undefined && studentIds.length > 1 ? studentIds : [];
  const lessons = useQueries({ queries: each.map((s) => portal.portalLessonsQuery(s)) });
  const reports = useQueries({ queries: each.map((s) => portal.portalReportsQuery(s)) });
  const children = ownerChildren(each, {
    lessons: lessons.map((read) => read.data),
    reports: reports.map((read) => read.data),
  });
  const pending = [...lessons, ...reports].some((read) => read.isPending);
  return {
    target: lessonTarget({ lessonId: id, studentIds, children, pending }),
    linkUrl: linkUrlOfPath(usePathname()),
    goHome: () => router.replace('/'),
  };
}
