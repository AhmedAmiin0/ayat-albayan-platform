import { ScrollView, View } from 'react-native';
import { AppText, Button } from '../../../ui';
import { shape, space, type, useTheme } from '../../../theme';
import { CameraButton } from '../CameraButton';
import { MicButton } from '../MicButton';
import { PreviewNotice } from '../PreviewNotice';
import type { RoomPreviewProps } from './RoomPreview.types';
import { cameraMin, R } from './room-preview.helpers';

/** Shown each time unless the choice is kept. Joining stays in reach while the rest scrolls. */
export function RoomPreview({ PreviewVideo, preview, remembers, onJoin }: RoomPreviewProps) {
  const { color } = useTheme();
  const { on, refusal, allow, openSettings } = preview;
  return (
    <View testID="room-preview" style={{ flex: 1, paddingHorizontal: space[4], gap: space[3] }}>
      <ScrollView
        testID="room-preview-scroll"
        persistentScrollbar
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, gap: space[3] }}
      >
        <AppText style={{ fontSize: type.size.sm, color: color.coverInk }}>
          {R.preview.title}
        </AppText>
        {refusal ? (
          <PreviewNotice refusal={refusal} onAllow={allow} onSettings={openSettings} />
        ) : null}
        <View
          testID="room-preview-camera"
          style={{
            flex: 1,
            minHeight: cameraMin(refusal !== null),
            borderRadius: shape.radius.lg,
            overflow: 'hidden',
            backgroundColor: color.leatherDeep,
          }}
        >
          {preview.streamUrl ? (
            <PreviewVideo streamUrl={preview.streamUrl} />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <AppText style={{ color: color.coverInk }}>{R.preview.camOff}</AppText>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space[5] }}>
          <MicButton on={on.mic} onPress={preview.toggleMic} />
          <CameraButton on={on.cam} onPress={preview.toggleCam} />
        </View>
        {remembers ? (
          <AppText style={{ fontSize: type.size.xs, color: color.coverInk, textAlign: 'center' }}>
            {R.remember}
          </AppText>
        ) : null}
      </ScrollView>
      <Button label={R.preview.join} onPress={onJoin} />
    </View>
  );
}
