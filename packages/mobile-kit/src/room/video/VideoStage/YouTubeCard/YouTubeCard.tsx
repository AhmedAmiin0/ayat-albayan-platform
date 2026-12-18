import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { PlayIcon } from '../../../live/room-icons';


/**
 * A YouTube video cannot play on the phone before the web view ships with the next store build
 * (docs/78 Part 3), so the phone says where it plays.
 */
export function YouTubeCard() {
  const { color } = useTheme();
  return (
    <View
      testID="video-web-only"
      accessible
      accessibilityLiveRegion="polite"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space[3],
        padding: space[4],
      }}
    >
      <PlayIcon color={color.onInverse} size={32} />
      <AppText style={{ fontSize: type.size.sm, color: color.onInverse, textAlign: 'center' }}>
        {t.classroom.video.previewYoutube}
      </AppText>
      <AppText style={{ fontSize: type.size.base, color: color.onInverse, textAlign: 'center' }}>
        {t.classroom.video.webOnly}
      </AppText>
    </View>
  );
}
