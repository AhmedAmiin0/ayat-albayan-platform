import { View } from 'react-native';
import { t, type, useTheme, AppText, Button } from '@ab/mobile-kit';
import type { SheetHeaderProps } from './SheetHeader.types';

export function SheetHeader({ manageLabel, onToggle }: SheetHeaderProps) {
  const { color } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
      }}
    >
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.ui[700],
          fontSize: type.size.lg,
          lineHeight: type.lineHeight(type.size.lg),
          color: color.ink,
        }}
      >
        {t.savedReplies.title}
      </AppText>
      <Button variant="ghost" label={manageLabel} onPress={onToggle} />
    </View>
  );
}
