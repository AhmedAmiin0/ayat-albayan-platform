import { Image, Pressable } from 'react-native';
import { t, shape, useTheme } from '@ab/mobile-kit';
import type { GifCellProps } from './GifCell.types';

/** One GIF: its small animated preview (Android plays GIFs in an Image), half the panel wide. */
export function GifCell({ gif, onPick }: GifCellProps) {
  const { color } = useTheme();
  return (
    <Pressable
      testID={`gif-${gif.id}`}
      accessibilityRole="button"
      accessibilityLabel={t.inbox.composer.gifSend.replace('{title}', gif.title)}
      onPress={() => onPick(gif)}
      style={{
        flex: 1,
        aspectRatio: gif.width / gif.height,
        margin: 2,
        borderRadius: shape.radius.md,
        overflow: 'hidden',
        backgroundColor: color.sunk,
      }}
    >
      <Image source={{ uri: gif.preview }} resizeMode="cover" style={{ flex: 1 }} />
    </Pressable>
  );
}
