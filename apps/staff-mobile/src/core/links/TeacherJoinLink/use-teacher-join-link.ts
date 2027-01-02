import { staffMeetingOf, teacherJoinTokenSchema } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { useRootGate } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import { sentLink } from '@/core/links/staff-links';
import { useLeaveWhen, useRoomFirst } from '@/core/links/use-room-first';
import type { TeacherJoinLinkView } from './TeacherJoinLink.types';
import { useLinkCover } from './use-link-cover';

/** The raw segment, kept for the browser fallback even when it is no token. */
const paramsSchema = z.object({ token: z.string().catch('') });

export function useTeacherJoinLink(): TeacherJoinLinkView {
  const { token } = paramsSchema.parse(useLocalSearchParams());
  const parsed = teacherJoinTokenSchema.safeParse(token);
  const meeting = staffMeetingOf(token);
  const gate = useRootGate();
  const cover = useLinkCover(token);
  // Only a teacher's lesson may be held elsewhere (Google Meet), which its answer alone tells.
  const mayLeadOut = gate === 'teacher' && parsed.success && meeting === null;
  const leaving = useRoomFirst(cover === 'none' && !mayLeadOut, gate);
  useLeaveWhen(cover === 'gone', gate);
  return {
    goHome: goHomeFrom(gate),
    shown: cover === 'none' && !leaving,
    url: sentLink('teacherJoin', token),
    token: parsed.success ? parsed.data : null,
    meeting,
  };
}
