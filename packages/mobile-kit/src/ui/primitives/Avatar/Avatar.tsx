import { Image, View } from 'react-native';
import type { AvatarProps } from './Avatar.types';
import { Letters } from './Letters';
import { useAvatar } from './use-avatar';

/**
 * The one avatar: a staff member's photo in a round frame, else their initials on the person's
 * own tone (shared avatarTones, ink text, AA in both themes), a hairline around both. Fixed size
 * either way, so a photo that loads or fails never moves the row; a photo that fails falls back
 * to the initials, a name with no letter shows the person glyph.
 */
export function Avatar(props: AvatarProps) {
  const { theme, size, frame, a11y, photo, onError, background } = useAvatar(props);
  if (photo) {
    return (
      <Image
        {...a11y}
        source={{ uri: photo }}
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        onError={onError}
        testID="avatar-photo"
        style={[frame, { backgroundColor: theme.color.sunk }]}
      />
    );
  }
  return (
    <View
      {...a11y}
      testID="avatar-initials"
      style={[
        frame,
        { backgroundColor: background, alignItems: 'center', justifyContent: 'center' },
      ]}
    >
      <Letters name={props.name} size={size} theme={theme} />
    </View>
  );
}
