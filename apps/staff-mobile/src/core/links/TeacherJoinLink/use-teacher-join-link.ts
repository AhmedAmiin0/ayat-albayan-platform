import { teacherJoinTokenSchema } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { useRootGate } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import { sentLink, TEACHER_JOIN_LINK } from '@/core/links/staff-links';
import type { TeacherJoinLinkView } from './TeacherJoinLink.types';

export function useTeacherJoinLink(): TeacherJoinLinkView {
  const { token = '' } = useLocalSearchParams<{ token?: string }>();
  const parsed = teacherJoinTokenSchema.safeParse(token);
  const goHome = goHomeFrom(useRootGate());
  return {
    goHome,
    url: sentLink(TEACHER_JOIN_LINK, token),
    token: parsed.success ? parsed.data : null,
  };
}
