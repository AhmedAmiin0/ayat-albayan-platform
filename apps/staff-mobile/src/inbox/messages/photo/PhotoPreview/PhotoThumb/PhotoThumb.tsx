import { ActivityIndicator, Image, Pressable, StyleSheet } from 'react-native';
import { t, shape, useTheme } from '@ab/mobile-kit';
import type { PhotoThumbProps } from './PhotoThumb.types';

/** The box is fixed, so the inverted list never jumps when the photo loads. */
export function PhotoThumb(p: PhotoThumbProps) {
  const { color } = useTheme();
  return (
    <Pressable
      testID={`photo-${p.id}`}
      accessibilityRole="imagebutton"
      accessibilityLabel={p.label}
      accessibilityState={{ busy: p.busy, disabled: !p.uri }}
      onPress={p.onPress}
      onLongPress={p.onLongPress}
      delayLongPress={350}
      style={{
        width: p.box.size,
        height: p.box.size,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: shape.radius.md,
        ...(p.box.border
          ? {
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: color.rule,
              backgroundColor: color.sunk,
            }
          : {}),
      }}
    >
      {p.busy || !p.uri ? (
        <ActivityIndicator accessibilityLabel={t.common.loading} color={color.ink3} />
      ) : null}
      {p.uri ? (
        <Image
          // A re-signed URL is a new image: mount it afresh so its own load or error is heard.
          key={p.version}
          testID={`photo-image-${p.id}`}
          source={{ uri: p.uri }}
          resizeMode={p.box.resizeMode}
          accessibilityIgnoresInvertColors
          onLoad={p.onLoad}
          onError={p.onError}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </Pressable>
  );
}
