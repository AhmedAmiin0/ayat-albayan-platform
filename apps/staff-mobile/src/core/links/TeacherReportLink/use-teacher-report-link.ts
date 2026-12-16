import { id } from '@ab/core';
import { useLocalSearchParams } from 'expo-router';
import { useRootGate } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import { sentLink, TEACHER_REPORT_LINK } from '@/core/links/staff-links';
import type { TeacherReportLinkView } from './TeacherReportLink.types';

const lessonIdSchema = id();

export function useTeacherReportLink(): TeacherReportLinkView {
  const { lessonId = '' } = useLocalSearchParams<{ lessonId?: string }>();
  const parsed = lessonIdSchema.safeParse(lessonId);
  const goHome = goHomeFrom(useRootGate());
  return {
    goHome,
    url: sentLink(TEACHER_REPORT_LINK, lessonId),
    lessonId: parsed.success ? parsed.data : null,
  };
}
