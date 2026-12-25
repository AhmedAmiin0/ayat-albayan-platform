import { View } from 'react-native';
import { AppText, Avatar, shape, space, t, type, useTheme } from '@ab/mobile-kit';
import type { CardOwnerProps } from './CardOwner.types';

/** The owner's initial, spoken with the owner's name; with no owner a question-mark circle. */
export function CardOwner({ owner }: CardOwnerProps) {
  const { color } = useTheme();
  if (owner !== null)
    return (
      <View
        accessible
        accessibilityLabel={t.crm.pipeline.owner.spoken.replace('{name}', owner.name)}
      >
        <Avatar name={owner.name} id={owner.id} size="sm" decorative />
      </View>
    );
  return (
    <View
      accessible
      accessibilityLabel={t.crm.pipeline.owner.none}
      style={{
        width: space[6],
        height: space[6],
        borderRadius: shape.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: color.sunk,
      }}
    >
      <AppText style={{ fontSize: type.size.sm, color: color.ink3 }}>
        {t.crm.pipeline.owner.unknownMark}
      </AppText>
    </View>
  );
}
