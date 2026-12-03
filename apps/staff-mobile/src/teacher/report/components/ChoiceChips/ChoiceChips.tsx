import { Pressable, View } from 'react-native';
import { t, AppText } from '@ab/mobile-kit';
import type { ChoiceChipsProps } from './ChoiceChips.types';
import { useChoiceChips } from './use-choice-chips';

/** Disabled once the report can no longer be edited. */
export function ChoiceChips<V extends string>(p: ChoiceChipsProps<V>) {
  const { titleStyle, chipStyle, chipTextStyle } = useChoiceChips(p);
  return (
    <View
      ref={(node) => p.register?.(node)}
      accessibilityRole="radiogroup"
      accessibilityLabel={p.label}
      accessibilityHint={p.required ? t.common.required : undefined}
      style={{ gap: 6 }}
    >
      <AppText style={titleStyle}>{p.required ? `${p.label} *` : p.label}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {p.items.map((item) => {
          const on = item.value === p.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: !!p.disabled }}
              disabled={p.disabled}
              onPress={() => p.onChange(item.value)}
              style={chipStyle(on)}
            >
              <AppText style={chipTextStyle(on)}>{item.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
