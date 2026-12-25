import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { AppText, Notice } from '../../../ui';
import { type, useTheme } from '../../../theme';
import { ShareAskBanner } from '../../screen-share';
import { VideoStage } from '../../video';
import { RoomControls } from '../RoomControls';
import { MicNotice } from './MicNotice';
import { RingDock } from './RingDock';
import type { RoomLiveProps } from './RoomLive.types';
import { RoomStage } from './RoomStage';
import { ShareRows } from './ShareRows';

export function RoomLive(props: RoomLiveProps) {
  const { snap, controls, chatUnread, sheet, video, screen } = props;
  const { color } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      {snap.status === 'reconnecting' ? (
        <AppText
          testID="room-reconnecting"
          accessibilityLiveRegion="polite"
          style={{
            textAlign: 'center',
            fontSize: type.size.sm,
            color: color.onBad,
            backgroundColor: color.badSolid,
            paddingVertical: 6,
          }}
        >
          {t.classroom.reconnecting}
        </AppText>
      ) : null}
      {controls.mutedByStaff ? (
        <View style={{ paddingHorizontal: 8, paddingBottom: 8 }}>
          <Notice message={`${t.classroom.mute.byStaff}\n${t.mobileRoom.mutedHint}`} />
        </View>
      ) : null}
      {controls.micOff ? (
        <View testID="room-mic" style={{ paddingHorizontal: 8, paddingVertical: 8 }}>
          <MicNotice
            off={controls.micOff}
            onFix={controls.turnMicOn}
            onSettings={controls.openMicSettings}
            onClose={controls.closeMicNotice}
          />
        </View>
      ) : null}
      <ShareAskBanner grants={screen.grants} />
      {video?.open ? <VideoStage room={video} /> : null}
      <RoomStage {...props} />
      <ShareRows {...props} />
      <RingDock ring={props.ring} />
      <RoomControls
        state={{ micOn: snap.micOn, camOn: snap.camOn, output: controls.output, chatUnread }}
        actions={controls}
      />
      {sheet}
    </View>
  );
}
