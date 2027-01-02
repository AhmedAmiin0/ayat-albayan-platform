import {
  AppText,
  Button,
  InvalidLinkScreen,
  Screen,
  SkeletonCard,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import type { MeetingJoinLinkProps } from './MeetingJoinLink.types';
import { useMeetingJoinLink } from './use-meeting-join-link';

/** A staff member's meeting link, on screen only until the room or the web page opens. */
export function MeetingJoinLink(props: MeetingJoinLinkProps) {
  const { color } = useTheme();
  const { failedUrl, goHome } = useMeetingJoinLink(props);
  if (failedUrl !== null) {
    return <InvalidLinkScreen url={failedUrl} onHome={goHome} reason="notOpened" />;
  }
  return (
    <Screen>
      <AppText
        accessibilityLiveRegion="polite"
        style={{ fontFamily: type.ui[400], fontSize: type.size.body, color: color.ink2 }}
      >
        {t.appLinks.openingMeeting}
      </AppText>
      <SkeletonCard />
      <Button variant="ghost" label={t.appLinks.home} onPress={goHome} />
    </Screen>
  );
}
