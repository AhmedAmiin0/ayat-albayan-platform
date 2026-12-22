import { View } from 'react-native';
import { AppText, Avatar, shape, space, t, type, useTheme } from '@ab/mobile-kit';
import type { CardOwnerProps } from './CardOwner.types';

const P = t.crm.pipeline.owner;

/** The owner's initial, spoken with the owner's name; with no owner a question-mark circle. */
export function CardOwner({ owner }: CardOwnerProps) {
  const { color } = useTheme();
  if (owner !== null)
    return (
      <View accessible accessibilityLabel={P.spoken.replace('{name}', owner.name)}>
        <Avatar name={owner.name} id={owner.id} size="sm" decorative />
      </View>
    );
  return (
    <View
      accessible
      accessibilityLabel={P.none}
      style={{
        width: space[6],
        height: space[6],
        borderRadius: shape.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: color.sunk,
      }}
    >
      <AppText style={{ fontSize: type.size.sm, color: color.ink3 }}>؟</AppText>
    </View>
  );
}
