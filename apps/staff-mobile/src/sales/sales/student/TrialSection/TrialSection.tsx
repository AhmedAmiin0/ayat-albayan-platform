import { View } from 'react-native';
import { t, Button, AppText, StatusChip } from '@ab/mobile-kit';
import { Note } from '@/more';
import { trialOutcomeStyle } from '@/trial-date';
import { fill } from '@/sales/sales/lib/sales-text';
import { SmallHeading } from '@/sales/sales/components/SmallHeading';
import type { TrialSectionProps } from './TrialSection.types';
import { useTrialSection } from './use-trial-section';

/** Trial edit only for her student without a running subscription; null means no action. */
export function TrialSection(props: TrialSectionProps) {
  const s = useTrialSection(props);
  if (!props.trial) return null;
  return (
    <View style={{ gap: 8 }}>
      <SmallHeading header>{t.sales.student.trial.title}</SmallHeading>
      {props.trial.length === 0 ? <Note>{t.sales.student.trial.none}</Note> : null}
      {props.trial.map((l) => (
        <View key={l.lesson_id} style={s.rowStyle}>
          <View style={{ flex: 1 }}>
            <AppText style={s.text}>{s.when(l)}</AppText>
            {l.teacher_name ? (
              <Note>{fill(t.sales.student.trial.teacher, { name: l.teacher_name })}</Note>
            ) : null}
          </View>
          <StatusChip
            {...trialOutcomeStyle[l.outcome]}
            label={t.trialDate.outcome[l.outcome]}
            size="sm"
          />
        </View>
      ))}
      {s.book ? (
        <Button
          variant="secondary"
          label={s.book.label}
          accessibilityLabel={s.book.a11y}
          onPress={s.book.onPress}
        />
      ) : null}
    </View>
  );
}
