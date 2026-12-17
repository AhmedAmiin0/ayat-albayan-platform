import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { RunningLessonBanner } from './RunningLessonBanner';

const noop = () => undefined;
const LESSON = {
  lesson_id: 'a1111111-1111-4111-8111-111111111111',
  started_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  inside: false,
};
const AT = { serverNow: '2026-12-18T14:12:00.000Z', elapsedMs: 0 };

/**
 * In the current scheme (flip the device to dark), with an LTR row: the chat's own banner with
 * «join», the viewer back in the room, a named row of the chat list's top bar and a join on its
 * way. The 48pt button is the only target; nothing animates.
 */
export function RunningLessonBannerShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      <RunningLessonBanner lesson={LESSON} at={AT} tz="Asia/Riyadh" onJoin={noop} />
      <RunningLessonBanner
        lesson={{ ...LESSON, inside: true }}
        at={AT}
        tz="Africa/Cairo"
        onJoin={noop}
      />
      <RunningLessonBanner lesson={LESSON} at={AT} tz="Asia/Riyadh" name="سهيلة" onJoin={noop} />
      <RunningLessonBanner lesson={LESSON} at={AT} tz="Asia/Riyadh" onJoin={noop} busy />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <RunningLessonBanner
          lesson={LESSON}
          at={AT}
          tz="Asia/Riyadh"
          name="Suhaila"
          onJoin={noop}
        />
      </View>
    </View>
  );
}
