import { Pressable } from 'react-native';
import { t, shape, type, useTheme, AppText } from '@ab/mobile-kit';
import type { RetryLineProps } from './RetryLine.types';

export function RetryLine({ onPress }: RetryLineProps) {
  const { color } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: shape.control.touch, justifyContent: 'center' }}
    >
      <AppText
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: color.lapis,
        }}
      >
        {t.inbox.photoFailed}
      </AppText>
    </Pressable>
  );
}
