import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import { Note } from '@/more';
import { GradePills } from '@/teacher/report/v2/ui/GradePills';
import { RangeButton } from '@/teacher/report/v2/ui/RangeButton';
import type { PartProps } from './Part.types';
import { partView } from './part.helpers';

export function Part(props: PartProps) {
  const p = partView(props);
  return (
    <View style={{ gap: 8 }}>
      {p.meta ? <Note>{p.meta}</Note> : null}
      <RangeButton label={p.label} onPress={p.open} disabled={props.s.locked} />
      <GradePills title={p.title} value={p.grade} onChange={p.onGrade} disabled={p.gradeLocked} />
      {p.canRemove ? (
        <Button
          variant="danger"
          label={t.reports.v2.removeSegment}
          accessibilityLabel={p.removeLabel}
          onPress={p.remove}
        />
      ) : null}
    </View>
  );
}
