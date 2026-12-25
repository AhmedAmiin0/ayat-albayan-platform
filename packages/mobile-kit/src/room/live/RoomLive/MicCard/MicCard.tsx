import { ScrollView, View } from 'react-native';
import { space } from '../../../../theme';
import { MicNotice } from '../MicNotice';
import type { RoomLiveProps } from '../RoomLive.types';

/** With large text it scrolls in half the room, so the controls below stay on the screen. */
export function MicCard({ controls }: Pick<RoomLiveProps, 'controls'>) {
  if (!controls.micOff) return null;
  return (
    <ScrollView testID="mic-notice-scroll" style={{ flexGrow: 0, flexShrink: 1, maxHeight: '50%' }}>
      <View testID="room-mic" style={{ padding: space[2] }}>
        <MicNotice
          off={controls.micOff}
          onFix={controls.turnMicOn}
          onSettings={controls.openMicSettings}
          onClose={controls.closeMicNotice}
        />
      </View>
    </ScrollView>
  );
}
