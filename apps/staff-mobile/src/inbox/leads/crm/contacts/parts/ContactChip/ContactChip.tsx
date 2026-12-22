import { avatarTones } from '@ab/catalog';
import { View } from 'react-native';
import { AppText, shape, space, type, useTheme } from '@ab/mobile-kit';
import type { ContactChipProps } from './ContactChip.types';

/** A type, stage or tag word; a tag sits on its tone (the text is ink, AA on every tone). */
export function ContactChip({ label, tone, testID }: ContactChipProps) {
  const theme = useTheme();
  const wash = tone === undefined ? undefined : avatarTones[theme.name][tone];
  return (
    <View
      testID={testID}
      style={{
        borderRadius: shape.radius.pill,
        paddingHorizontal: space[2],
        backgroundColor: wash ?? theme.color.neutralSoft,
      }}
    >
      <AppText numberOfLines={1} style={{ fontSize: type.size['2xs'], color: theme.color.ink }}>
        {label}
      </AppText>
    </View>
  );
}
