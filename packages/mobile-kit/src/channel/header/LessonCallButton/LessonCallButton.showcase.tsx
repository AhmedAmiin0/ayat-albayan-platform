import { LESSON_BAR_SAMPLES } from '@ab/client-core';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { LessonCallButton } from './LessonCallButton';

const noop = () => undefined;
const { calls } = LESSON_BAR_SAMPLES;

/**
 * The current scheme (flip the device to dark) and an LTR row: open in the window, disabled before
 * it with the next lesson's time, none ahead, loading. A 48pt target whose hint repeats the note.
 */
export function LessonCallButtonShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      {calls.map((state, i) => (
        <LessonCallButton key={i} state={state} tz="Asia/Riyadh" onCall={noop} />
      ))}
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <LessonCallButton state={calls[1] ?? { kind: 'loading' }} tz="Asia/Riyadh" onCall={noop} />
      </View>
    </View>
  );
}
