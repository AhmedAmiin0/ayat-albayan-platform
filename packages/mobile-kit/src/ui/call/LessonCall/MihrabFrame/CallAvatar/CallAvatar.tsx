import { callScreenSize, shape, type } from '@ab/catalog';
import { View } from 'react-native';
import { AppText } from '../../../../primitives/AppText';
import type { CallAvatarProps } from './CallAvatar.types';

/** The caller's first letter in a gold-ringed circle, named for screen readers. */
export function CallAvatar({ c, letter, label }: CallAvatarProps) {
  const { avatar, halo, letter: size } = callScreenSize;
  return (
    <View
      testID="call-avatar"
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{
        width: avatar,
        height: avatar,
        borderRadius: shape.radius.pill,
        backgroundColor: c.avatarFill,
        borderWidth: shape.stroke.bold,
        borderColor: c.avatarRing,
        boxShadow: `0 0 0 ${halo}px ${c.avatarHalo}`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText
        style={{
          color: c.avatarLetter,
          fontFamily: type.ui[700],
          fontSize: size,
          lineHeight: type.lineHeight(size, true),
          textAlign: 'center',
        }}
      >
        {letter}
      </AppText>
    </View>
  );
}
