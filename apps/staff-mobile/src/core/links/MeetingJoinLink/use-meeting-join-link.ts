import { useRootGate, type GateStatus } from '@ab/mobile-kit';
import { meetingPageUrl } from '@/classroom';
import { useViewerTz } from '@/core/lib/clock';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import { useOpenExternal } from '@/core/links/use-open-external';
import { closedOf, isRefused, unansweredOf } from './meeting-join-link.helpers';
import type { MeetingJoinLinkProps, MeetingJoinLinkView } from './MeetingJoinLink.types';
import { useLinkedMeeting } from './use-linked-meeting';

const NOBODY: ReadonlySet<GateStatus> = new Set<GateStatus>(['booting', 'out']);

/**
 * The meeting's room for a signed-in staff member, or why it did not open: it is closed now, or
 * nobody answered. Its web page for everyone the api refuses, as the link's browser way opens it.
 * Signed out, a token lets a guest in there; an id opens nothing without a sign-in, so the app's
 * own shows.
 */
export function useMeetingJoinLink({ link }: MeetingJoinLinkProps): MeetingJoinLinkView {
  const gate = useRootGate();
  const tz = useViewerTz();
  const meeting = useLinkedMeeting(link, !NOBODY.has(gate));
  const { id, answeredAt } = meeting;
  const room = useEnterRoom({ kind: 'meeting', id, answeredAt });
  const last = meeting.error === null ? room : meeting;
  const page = meetingPageUrl(link);
  const signIn = gate === 'out' && link.by === 'id';
  const guest = gate === 'out' && !signIn;
  const onWeb = [guest, isRefused(last.error)].includes(true);
  const tabFailed = useOpenExternal(onWeb ? page : null, gate);
  return {
    page,
    signIn,
    closed: closedOf(last, tz),
    failure: tabFailed ? { url: tabFailed, reason: 'notOpened' } : unansweredOf(last, page),
    goHome: goHomeFrom(gate),
  };
}
