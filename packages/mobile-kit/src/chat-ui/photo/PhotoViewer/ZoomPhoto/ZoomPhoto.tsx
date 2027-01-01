import { ActivityIndicator, Animated, Image, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette, space, type } from '../../../../theme';
import { AppText } from '../../../../ui/primitives/AppText';
import type { ZoomPhotoProps } from './ZoomPhoto.types';
import { CENTER } from './zoom-photo.helpers';
import { useZoomPhoto } from './use-zoom-photo';

/**
 * The photo at full size, pinch to zoom 1×–4×, pan when zoomed, a double tap 1× ⇄ 2.5× (use-zoom).
 * A spinner until it loads; one that cannot load says so, never a blank black screen.
 */
export function ZoomPhoto({ uri, label }: ZoomPhotoProps) {
  const { zoom, onLayout, loading, failed, onLoad, onError } = useZoomPhoto();
  if (failed) {
    return (
      <View style={{ ...CENTER, padding: space[5] }}>
        <AppText style={{ color: palette.dark.ink, fontSize: type.size.base, textAlign: 'center' }}>
          {t.fileViewer.imageFailed}
        </AppText>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, overflow: 'hidden' }} onLayout={onLayout} {...zoom.handlers}>
      <Animated.View style={[{ flex: 1 }, zoom.style]}>
        <Image
          source={{ uri }}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel={label}
          accessibilityIgnoresInvertColors
          onLoad={onLoad}
          onError={onError}
          style={{ width: '100%', height: '100%' }}
        />
      </Animated.View>
      {loading ? (
        <View pointerEvents="none" style={CENTER}>
          <ActivityIndicator accessibilityLabel={t.common.loading} color={palette.dark.ink2} />
        </View>
      ) : null}
    </View>
  );
}
