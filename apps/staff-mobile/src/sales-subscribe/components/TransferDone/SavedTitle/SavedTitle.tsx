import { AppText, NuqtaGlyph, t, type, useTheme } from '@ab/mobile-kit';
import { View } from 'react-native';
import type { SavedTitleProps } from './SavedTitle.types';

/** The transfer entered last is booked. */
export function SavedTitle({ status }: SavedTitleProps) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <NuqtaGlyph shape="fill" color={color.ok} size={14} />
      <AppText
        accessibilityRole="alert"
        style={{
          fontFamily: type.display,
          fontSize: type.size.h2,
          lineHeight: type.lineHeight(type.size.h2, true),
          color: color.ink,
        }}
      >
        {status === 'active' ? t.salesMoney.becameSubscribed : t.salesMoney.transferSaved}
      </AppText>
    </View>
  );
}
