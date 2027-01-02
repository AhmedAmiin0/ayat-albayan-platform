import { View } from 'react-native';
import {
  AppText,
  Button,
  EmptyState,
  FullScreenProvider,
  Screen,
  space,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import type { RoomNotOpenProps } from './RoomNotOpen.types';
import { useRoomNotOpen } from './use-room-not-open';

/**
 * A good link whose room is closed now: when it opens, and the way home. The words replace
 * «opening…» on screen, so they are a live region. No tab bar is under a link's screen, and it
 * scrolls, so a large font keeps the buttons reachable.
 */
export function RoomNotOpen({ text, hint, onHome, onRetry }: RoomNotOpenProps) {
  const { color } = useTheme();
  useRoomNotOpen({ text, hint });
  return (
    <FullScreenProvider value>
      <Screen scroll>
        <View testID="room-not-open" accessibilityLiveRegion="polite" style={{ gap: space[3] }}>
          <EmptyState title={text} />
          {hint ? (
            <AppText
              style={{
                fontFamily: type.ui[400],
                fontSize: type.size.body,
                lineHeight: type.lineHeight(type.size.body),
                color: color.ink2,
                textAlign: 'center',
              }}
            >
              {hint}
            </AppText>
          ) : null}
        </View>
        {onRetry ? <Button variant="primary" label={t.mobile.retry} onPress={onRetry} /> : null}
        <Button variant="secondary" label={t.appLinks.home} onPress={onHome} />
      </Screen>
    </FullScreenProvider>
  );
}
