import { ScrollView, View } from 'react-native';
import { AppText, Button } from '../../../ui';
import { shape, type, useTheme } from '../../../theme';
import { CameraButton } from '../CameraButton';
import { MicButton } from '../MicButton';
import { PreviewNotice } from '../PreviewNotice';
import type { RoomPreviewProps } from './RoomPreview.types';
import { CAMERA_MIN_HEIGHT, R } from './room-preview.helpers';

/** The first time only: the choice is kept. Joining stays in reach while the rest scrolls. */
export function RoomPreview({ PreviewVideo, preview, onJoin }: RoomPreviewProps) {
  const { color } = useTheme();
  const { on, refusal } = preview;
  return (
    <View testID="room-preview" style={{ flex: 1, paddingHorizontal: 16, gap: 12 }}>
      <ScrollView
        testID="room-preview-scroll"
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, gap: 12 }}
      >
        <AppText style={{ fontSize: type.size.sm, color: color.coverInk }}>
          {R.preview.title}
        </AppText>
        <View
          style={{
            flex: 1,
            minHeight: CAMERA_MIN_HEIGHT,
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
        {refusal ? <PreviewNotice refusal={refusal} onAllow={preview.allow} /> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
          <MicButton on={on.mic} onPress={preview.toggleMic} />
          <CameraButton on={on.cam} onPress={preview.toggleCam} />
        </View>
        <AppText style={{ fontSize: type.size.xs, color: color.coverInk, textAlign: 'center' }}>
          {R.remember}
        </AppText>
      </ScrollView>
      <Button label={R.preview.join} onPress={onJoin} />
    </View>
  );
}
