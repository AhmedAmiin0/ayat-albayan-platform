import { InvalidLinkScreen, OpeningLinkScreen, t } from '@ab/mobile-kit';
import { StaffLogin } from '@/core/auth';
import { RoomNotOpen } from '@/core/links/RoomNotOpen';
import type { MeetingJoinLinkProps } from './MeetingJoinLink.types';
import { useMeetingJoinLink } from './use-meeting-join-link';

/** A staff member's meeting link, on screen only until the room or the web page opens. */
export function MeetingJoinLink(props: MeetingJoinLinkProps) {
  const { signIn, closed, failedUrl, goHome } = useMeetingJoinLink(props);
  if (signIn) return <StaffLogin />;
  if (closed !== null) return <RoomNotOpen {...closed} onHome={goHome} />;
  if (failedUrl !== null) {
    return <InvalidLinkScreen url={failedUrl} onHome={goHome} reason="notOpened" />;
  }
  return <OpeningLinkScreen text={t.appLinks.openingMeeting} onHome={goHome} />;
}
