import { View } from 'react-native';
import { AppText } from '../../../../ui';
import { space, useTheme } from '../../../../theme';
import { cameraLine } from '../room-preview.helpers';
import type { PreviewPictureProps } from './PreviewPicture.types';

/** One's own camera before joining, or the line that says why there is no picture. */
export function PreviewPicture({ PreviewVideo, camera }: PreviewPictureProps) {
  const { color } = useTheme();
  if (camera.streamUrl) return <PreviewVideo streamUrl={camera.streamUrl} />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[4] }}>
      <AppText
        accessibilityLiveRegion="polite"
        style={{ color: color.coverInk, textAlign: 'center' }}
      >
        {cameraLine(camera.state)}
      </AppText>
    </View>
  );
}
