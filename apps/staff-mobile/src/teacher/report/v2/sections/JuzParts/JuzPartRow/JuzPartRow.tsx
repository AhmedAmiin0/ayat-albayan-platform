import { View } from 'react-native';
import { t, space, type, useTheme, AppText, Button } from '@ab/mobile-kit';
import { GradePills } from '@/teacher/report/v2/ui/GradePills';
import type { JuzPartRowProps } from './JuzPartRow.types';

export function JuzPartRow({ view, locked, onGrade, onRemove }: JuzPartRowProps) {
  const { color } = useTheme();
  const remove = t.reports.v2.removeJuz;
  return (
    <View style={{ gap: space[2] }}>
      <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.base, color: color.ink }}>
        {view.label}
      </AppText>
      <GradePills title={view.label} value={view.part.grade} onChange={onGrade} disabled={locked} />
      {locked ? null : (
        <Button
          variant="danger"
          label={remove}
          accessibilityLabel={`${remove} — ${view.label}`}
          onPress={onRemove}
        />
      )}
    </View>
  );
}
