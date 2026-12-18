import { LESSON_BAR_SAMPLES } from '@ab/client-core';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { RunningLessonBanner } from './RunningLessonBanner';

const noop = () => undefined;
const { running, at } = LESSON_BAR_SAMPLES;
const one = { at, onJoin: noop };
const timeUp = { serverNow: '2026-12-18T14:50:00.000Z', elapsedMs: 0 };
const refused = { ...running, can_join: false as const };

/**
 * The current scheme (flip the device to dark) and an LTR row: «join», back in the room, a named
 * row of the chat list's top bar, a join on its way, time up while out, time up with a join back
 * refused (no button). The 48pt button is the only target; no motion.
 */
export function RunningLessonBannerShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      <RunningLessonBanner {...one} lesson={running} tz="Asia/Riyadh" />
      <RunningLessonBanner {...one} lesson={{ ...running, inside: true }} tz="Africa/Cairo" />
      <RunningLessonBanner {...one} lesson={running} tz="Asia/Riyadh" name="سهيلة" />
      <RunningLessonBanner {...one} lesson={running} tz="Asia/Riyadh" busy />
      <RunningLessonBanner
        {...one}
        at={timeUp}
        lesson={running}
        tz="Asia/Riyadh"
      />
      <RunningLessonBanner {...one} at={timeUp} lesson={refused} tz="Asia/Riyadh" />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <RunningLessonBanner {...one} lesson={running} tz="Asia/Riyadh" name="Suhaila" />
      </View>
    </View>
  );
}
