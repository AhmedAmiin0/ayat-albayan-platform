import { Pressable } from 'react-native';
import { shape, type, useTheme, AppText } from '@ab/mobile-kit';
import type { StepProps } from './Step.types';

export function Step({ sign, label, field, onPress, disabled }: StepProps) {
  const { color } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={field}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={{
        width: 40,
        height: 40,
        borderRadius: shape.radius.md,
        backgroundColor: color.sunk,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <AppText
        style={{
          textAlign: 'center',
          fontFamily: type.ui[500],
          fontSize: type.size.h4,
          color: color.ink,
        }}
      >
        {sign}
      </AppText>
    </Pressable>
  );
}
