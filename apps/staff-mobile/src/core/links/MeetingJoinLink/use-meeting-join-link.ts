import { meetingByLinkQueryOptions } from '@ab/client-core';
import { call, useRootGate, type GateStatus } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { meetingPageUrl } from '@/classroom';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import { useOpenExternal } from '@/core/links/use-open-external';
import type { MeetingJoinLinkProps, MeetingJoinLinkView } from './MeetingJoinLink.types';

const NOBODY: ReadonlySet<GateStatus> = new Set<GateStatus>(['booting', 'out']);

/**
 * The meeting's room for a signed-in staff member; its web page for everyone the room will not
 * take (signed out, a refused read or join), as the link's browser way opens it.
 */
export function useMeetingJoinLink({ token }: MeetingJoinLinkProps): MeetingJoinLinkView {
  const gate = useRootGate();
  const meeting = useQuery({
    ...meetingByLinkQueryOptions(call, token),
    enabled: !NOBODY.has(gate),
  });
  const { data, dataUpdatedAt: answeredAt } = meeting;
  const { error } = useEnterRoom({ kind: 'meeting', id: data?.id ?? null, answeredAt });
  const onWeb = gate === 'out' || meeting.isError || error !== null;
  const failedUrl = useOpenExternal(onWeb ? meetingPageUrl(token) : null, gate);
  return { failedUrl, goHome: goHomeFrom(gate) };
}
