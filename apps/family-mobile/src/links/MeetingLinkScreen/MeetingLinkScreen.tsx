import { AppText, Button, InvalidLinkScreen, Screen, SkeletonCard, t } from '@ab/mobile-kit';
import { leaveLink } from '@/links/open-linked';
import type { MeetingLinkScreenProps } from './MeetingLinkScreen.types';
import { useMeetingLinkScreen } from './use-meeting-link-screen';

/** A meeting invitation from WhatsApp (docs/81 §6), on screen only until its room or page opens. */
export function MeetingLinkScreen(props: MeetingLinkScreenProps) {
  const { failed, pageUrl } = useMeetingLinkScreen(props);
  if (failed) return <InvalidLinkScreen url={pageUrl} onHome={leaveLink} reason="notOpened" />;
  return (
    <Screen>
      <AppText accessibilityLiveRegion="polite">{t.appLinks.openingMeeting}</AppText>
      <SkeletonCard />
      <Button variant="ghost" label={t.appLinks.home} onPress={leaveLink} />
    </Screen>
  );
}
