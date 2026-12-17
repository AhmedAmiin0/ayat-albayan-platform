import { View } from 'react-native';
import {
  AppText,
  Button,
  raisedCard,
  shape,
  space,
  StatusChip,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import { enterLesson } from '@/chat/ChatLessonBar/chat-lesson-bar.helpers';
import type { RunningBannerProps } from './RunningBanner.types';
import { bannerWords } from './running-banner.helpers';

/** The live lesson: how long it has run and when it ends, and the way (back) in. */
export function RunningBanner({ view, clock, studentId }: RunningBannerProps) {
  const { color } = useTheme();
  const words = bannerWords(view, clock);
  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={t.portal.now}
      style={{
        ...raisedCard(color, shape.radius.lg),
        gap: space[2],
        padding: space[3],
        margin: space[2],
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space[2],
        }}
      >
        <StatusChip tone="ok" glyph="fill" label={t.portal.now} />
        <AppText accessibilityRole="timer" style={{ fontSize: type.size.xs, color: color.ink2 }}>
          {`${words.since}${t.common.listSeparator}${words.ends}`}
        </AppText>
      </View>
      <Button label={words.label} onPress={() => enterLesson(studentId, view.lessonId)} />
    </View>
  );
}
