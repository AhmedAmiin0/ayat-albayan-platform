import { id } from '@ab/core';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { useRootGate } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import { sentLink } from '@/core/links/staff-links';
import type { TeacherReportLinkView } from './TeacherReportLink.types';

/** The raw segment, kept for the browser fallback even when it is no lesson id. */
const paramsSchema = z.object({ lessonId: z.string().catch('') });
const lessonIdSchema = id();

export function useTeacherReportLink(): TeacherReportLinkView {
  const { lessonId } = paramsSchema.parse(useLocalSearchParams());
  const parsed = lessonIdSchema.safeParse(lessonId);
  const goHome = goHomeFrom(useRootGate());
  return {
    goHome,
    url: sentLink('teacherReport', lessonId),
    lessonId: parsed.success ? parsed.data : null,
  };
}
