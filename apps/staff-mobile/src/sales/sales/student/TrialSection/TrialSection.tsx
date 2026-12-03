import { View } from 'react-native';
import { t, Button, AppText, StatusChip } from '@ab/mobile-kit';
import { Note } from '@/more';
import { trialOutcomeStyle } from '@/trial-date';
import { SmallHeading } from '@/sales/sales/components/SmallHeading';
import { fill } from '@/sales/sales/lib/sales-text';
import type { TrialSectionProps } from './TrialSection.types';
import { useTrialSection } from './use-trial-section';

/** Trial edit only for her student without a running subscription; null means no action. */
export function TrialSection(props: TrialSectionProps) {
  const s = useTrialSection(props);
  const { trial } = props;
  if (!trial) return null;
  const may = s.may;
  const words = t.sales.student.trial;
  const row = { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 } as const;
  return (
    <View style={{ gap: 8 }}>
      <SmallHeading header>{words.title}</SmallHeading>
      {trial.length === 0 ? <Note>{words.none}</Note> : null}
      {trial.map((l) => (
        <View
          key={l.lesson_id}
          style={{ ...row, borderBottomWidth: 1, borderBottomColor: s.color.rule }}
        >
          <View style={{ flex: 1 }}>
            <AppText style={s.text}>{s.when(l)}</AppText>
            {l.teacher_name ? <Note>{fill(words.teacher, { name: l.teacher_name })}</Note> : null}
          </View>
          <StatusChip
            {...trialOutcomeStyle[l.outcome]}
            label={t.trialDate.outcome[l.outcome]}
            size="sm"
          />
        </View>
      ))}
      {may ? (
        <Button
          variant="secondary"
          label={s.words.label}
          accessibilityLabel={s.a11y(may.name)}
          onPress={() => s.book(may)}
        />
      ) : null}
    </View>
  );
}
