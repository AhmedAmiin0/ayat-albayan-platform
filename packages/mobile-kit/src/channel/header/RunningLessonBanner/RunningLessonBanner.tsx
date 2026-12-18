import { View } from 'react-native';
import { ICON_PATHS } from '../../../chat-ui/icons/card-paths';
import { IconLine } from '../../../chat-ui/icons/IconLine';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import { Button } from '../../../ui/primitives/Button';
import { LIVE_BAR as S } from '../live-bar.styles';
import type { RunningLessonBannerProps } from './RunningLessonBanner.types';
import { useRunningLessonBanner } from './use-running-lesson-banner';

/**
 * A live lesson (docs/72 Part 7 item 4), pinned over its chat or listed on the chat list: whose,
 * how long it has run, when it ends, and the one filled way in (none when the server refuses a
 * join back past the end); its words read as one line.
 */
export function RunningLessonBanner(p: RunningLessonBannerProps) {
  const { color } = useTheme();
  const { title, meta, label, action, join } = useRunningLessonBanner(p);
  return (
    <View
      testID="running-lesson-banner"
      style={[S.shell, { backgroundColor: color.lapisWash, borderColor: color.rule }]}
    >
      <View style={[S.badge, { backgroundColor: color.raised }]}>
        <IconLine color={color.lapis} d={ICON_PATHS.video} />
      </View>
      <View accessible accessibilityRole="text" accessibilityLabel={label} style={S.words}>
        <AppText style={{ color: color.ink, fontFamily: type.ui[700], fontSize: type.size.sm }}>
          {title}
        </AppText>
        <AppText style={{ color: color.ink2, fontSize: type.size.xs }}>{meta}</AppText>
      </View>
      {action === null ? null : (
        <View style={S.action}>
          <Button label={action} onPress={join} busy={p.busy} />
        </View>
      )}
    </View>
  );
}
