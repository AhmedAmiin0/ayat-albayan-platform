import { View } from 'react-native';
import { space } from '../../../../theme';
import type { RingDockProps } from './RingDock.types';

/** The app's ring buttons docked over the room controls; nothing from an app without one. */
export function RingDock({ ring }: RingDockProps) {
  if (!ring) return null;
  return (
    <View testID="room-ring" style={{ paddingHorizontal: space[4] }}>
      {ring}
    </View>
  );
}
