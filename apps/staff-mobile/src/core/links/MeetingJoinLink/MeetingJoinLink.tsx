import { InvalidLinkScreen, OpeningLinkScreen, t } from '@ab/mobile-kit';
import { StaffLogin } from '@/core/auth';
import { RoomNotOpen } from '@/core/links/RoomNotOpen';
import type { MeetingJoinLinkProps } from './MeetingJoinLink.types';
import { useMeetingJoinLink } from './use-meeting-join-link';

/** A staff member's meeting link, on screen only until the room or the web page opens. */
export function MeetingJoinLink(props: MeetingJoinLinkProps) {
  const { page, signIn, closed, failure, goHome } = useMeetingJoinLink(props);
  if (signIn) return <StaffLogin linkPage={page} />;
  if (closed !== null) return <RoomNotOpen {...closed} onHome={goHome} />;
  if (failure !== null) return <InvalidLinkScreen {...failure} onHome={goHome} />;
  return <OpeningLinkScreen text={t.appLinks.openingMeeting} onHome={goHome} />;
}
