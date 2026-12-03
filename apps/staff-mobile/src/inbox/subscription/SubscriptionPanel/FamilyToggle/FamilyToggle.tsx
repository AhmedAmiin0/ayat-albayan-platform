import { Pressable, View } from 'react-native';
import { AppText, Chevron, StatusChip } from '@ab/mobile-kit';
import { LINE } from '@/inbox/subscription/ChildLines';
import type { FamilyToggleProps } from './FamilyToggle.types';
import { useFamilyToggle } from './use-family-toggle';

/** The folded family: its chip, what needs the admin, the count and a chevron; a tap opens it. */
export function FamilyToggle(props: FamilyToggleProps) {
  const f = useFamilyToggle(props);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: props.open }}
      accessibilityLabel={f.a11yLabel}
      onPress={props.onToggle}
      hitSlop={{ top: 8, bottom: 8 }}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        flexShrink: 1,
        minHeight: 36,
      }}
    >
      <StatusChip {...props.chip} size="sm" />
      {f.folded.map((c) => (
        <StatusChip key={c.label} {...c} size="sm" />
      ))}
      <AppText numberOfLines={1} style={{ ...LINE, flexShrink: 1, color: f.color.ink2 }}>
        {props.summary.count}
      </AppText>
      <View style={{ transform: [{ rotate: f.rotate }] }}>
        <Chevron to="down" color={f.color.ink2} size={14} />
      </View>
    </Pressable>
  );
}
