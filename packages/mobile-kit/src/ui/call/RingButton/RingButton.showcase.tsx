import type { RingButtonView } from '@ab/client-core';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { RingButton } from './RingButton';

const FACES: readonly RingButtonView[] = [
  { show: true, label: 'toStudent', enabled: true, status: null },
  { show: true, label: 'toTeacher', enabled: true, status: 'declined' },
  { show: true, label: 'ringing', enabled: false, status: null },
  { show: true, label: 'toStudent', enabled: true, status: 'missed' },
  { show: true, label: 'limit', enabled: false, status: 'answered' },
];

/**
 * Every face of the ring button in an Arabic and an LTR column, in the current scheme. Nothing
 * moves, so reduced motion changes nothing; each button is at least 48pt high, a named button,
 * and the off faces are announced disabled.
 */
export function RingButtonShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[6], padding: space[6], backgroundColor: color.page }}>
      {(['rtl', 'ltr'] as const).map((direction) => (
        <View key={direction} testID={`showcase-${direction}`} style={{ gap: space[4], direction }}>
          {FACES.map((view, i) => (
            <RingButton
              key={`${view.label}-${String(i)}`}
              view={view}
              name="يوسف"
              pending={false}
              onPress={() => undefined}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
