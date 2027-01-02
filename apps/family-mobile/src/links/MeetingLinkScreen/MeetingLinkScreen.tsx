import { InvalidLinkScreen, OpeningLinkScreen, t } from '@ab/mobile-kit';
import type { MeetingLinkScreenProps } from './MeetingLinkScreen.types';
import { useMeetingLinkScreen } from './use-meeting-link-screen';

/** A meeting invitation from WhatsApp (docs/81 §6), on screen only until its room or page opens. */
export function MeetingLinkScreen(props: MeetingLinkScreenProps) {
  const { failed, pageUrl, leave } = useMeetingLinkScreen(props);
  if (failed) return <InvalidLinkScreen url={pageUrl} onHome={leave} reason="notOpened" />;
  return <OpeningLinkScreen text={t.appLinks.openingMeeting} onHome={leave} />;
}
