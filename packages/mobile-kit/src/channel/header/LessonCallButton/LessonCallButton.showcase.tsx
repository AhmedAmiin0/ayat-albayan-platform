import type { CallButtonState } from '@ab/client-core';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { LessonCallButton } from './LessonCallButton';

const noop = () => undefined;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const STATES: readonly CallButtonState[] = [
  { kind: 'enabled', lessonId: LESSON, endsAt: '2026-12-18T14:45:00.000Z' },
  {
    ...{ kind: 'disabled', reason: 'before_window', lessonId: LESSON },
    ...{ startsAt: '2026-12-18T14:00:00.000Z', opensAt: '2026-12-18T13:45:00.000Z' },
  },
  { kind: 'disabled', reason: 'no_lesson' },
  { kind: 'loading' },
];

/**
 * In the current scheme (flip the device to dark), with an LTR row: open in the window, disabled
 * before it with the next lesson's time, disabled with none ahead, and loading. A 48pt target
 * whose hint repeats the note; nothing animates.
 */
export function LessonCallButtonShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      {STATES.map((state, i) => (
        <LessonCallButton key={i} state={state} tz="Asia/Riyadh" onCall={noop} />
      ))}
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <LessonCallButton state={STATES[1] ?? { kind: 'loading' }} tz="Asia/Riyadh" onCall={noop} />
      </View>
    </View>
  );
}
