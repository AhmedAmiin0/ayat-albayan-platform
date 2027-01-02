import { id } from '@ab/core';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { useRootGate } from '@ab/mobile-kit';
import { reportFormHref } from '@/core/lib/reports';
import { goHomeFrom } from '@/core/links/link-home';
import { sentLink } from '@/core/links/staff-links';
import type { TeacherReportLinkView } from './TeacherReportLink.types';

/** The raw segment, kept for the browser fallback even when it is no lesson id. */
const paramsSchema = z.object({
  lessonId: z.string().catch(''),
  student: id().optional().catch(undefined),
});
const lessonIdSchema = id();
const toForm = reportFormHref('/teacher/today/report');

export function useTeacherReportLink(): TeacherReportLinkView {
  const { lessonId, student } = paramsSchema.parse(useLocalSearchParams());
  const parsed = lessonIdSchema.safeParse(lessonId);
  const goHome = goHomeFrom(useRootGate());
  return {
    goHome,
    url: sentLink('teacherReport', lessonId),
    formHref: parsed.success ? toForm({ lessonId: parsed.data, studentId: student }) : null,
  };
}
