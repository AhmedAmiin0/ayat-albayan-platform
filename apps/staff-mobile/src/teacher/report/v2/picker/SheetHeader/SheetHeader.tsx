import { View } from 'react-native';
import { t, type, useTheme, AppText, Button } from '@ab/mobile-kit';
import type { SheetHeaderProps } from './SheetHeader.types';

export function SheetHeader({ title, onCancel }: SheetHeaderProps) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <AppText
        accessibilityRole="header"
        style={{ fontFamily: type.ui[700], fontSize: type.size.lg, color: color.ink }}
      >
        {title}
      </AppText>
      <Button variant="ghost" label={t.reports.v2.picker.cancel} onPress={onCancel} />
    </View>
  );
}
