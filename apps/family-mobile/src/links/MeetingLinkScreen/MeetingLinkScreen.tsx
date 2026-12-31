import { InvalidLinkScreen, Screen, SkeletonCard } from '@ab/mobile-kit';
import { leaveLink } from '@/links/open-linked';
import type { MeetingLinkScreenProps } from './MeetingLinkScreen.types';
import { useMeetingLinkScreen } from './use-meeting-link-screen';

/** A meeting invitation from WhatsApp (docs/81 §6), on screen only until its room or page opens. */
export function MeetingLinkScreen(props: MeetingLinkScreenProps) {
  const { failed, pageUrl } = useMeetingLinkScreen(props);
  if (failed) return <InvalidLinkScreen url={pageUrl} onHome={leaveLink} />;
  return (
    <Screen>
      <SkeletonCard />
    </Screen>
  );
}
