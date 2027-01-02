import { staffMeetingTokenOf, teacherJoinTokenSchema } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { useRootGate } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import { sentLink } from '@/core/links/staff-links';
import type { TeacherJoinLinkView } from './TeacherJoinLink.types';

/** The raw segment, kept for the browser fallback even when it is no token. */
const paramsSchema = z.object({ token: z.string().catch('') });

export function useTeacherJoinLink(): TeacherJoinLinkView {
  const { token } = paramsSchema.parse(useLocalSearchParams());
  const parsed = teacherJoinTokenSchema.safeParse(token);
  const goHome = goHomeFrom(useRootGate());
  return {
    goHome,
    url: sentLink('teacherJoin', token),
    token: parsed.success ? parsed.data : null,
    meeting: staffMeetingTokenOf(token),
  };
}
