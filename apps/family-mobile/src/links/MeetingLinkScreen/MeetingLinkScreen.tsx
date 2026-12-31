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
import type { MeetingLinkScreenProps } from './MeetingLinkScreen.types';
import { useMeetingLinkScreen } from './use-meeting-link-screen';

/** A meeting invitation from WhatsApp (docs/81 §6), on screen only until its room or page opens. */
export function MeetingLinkScreen(props: MeetingLinkScreenProps) {
  const { color } = useTheme();
  const { failed, pageUrl, leave } = useMeetingLinkScreen(props);
  if (failed) return <InvalidLinkScreen url={pageUrl} onHome={leave} reason="notOpened" />;
  return (
    <Screen>
      <AppText
        accessibilityLiveRegion="polite"
        style={{ fontFamily: type.ui[400], fontSize: type.size.body, color: color.ink2 }}
      >
        {t.appLinks.openingMeeting}
      </AppText>
      <SkeletonCard />
      <Button variant="ghost" label={t.appLinks.home} onPress={leave} />
    </Screen>
  );
}
