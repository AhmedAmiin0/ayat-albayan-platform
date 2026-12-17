import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, FilterPills, Section } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { MarkRowItem } from './MarkRowItem';
import type { MarksListProps } from './MarksList.types';
import { useMarksList } from './use-marks-list';

/** The lesson's marks in mushaf order, with the save to the lesson report. */
export function MarksList(props: MarksListProps) {
  const { color } = useTheme();
  const m = useMarksList(props);
  return (
    <Section title={m.title}>
      {m.rows.length === 0 ? (
        <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
          {t.mushaf.marks.empty}
        </AppText>
      ) : null}
      <View testID="mushaf-marks" accessibilityRole="list" style={{ gap: space[1] }}>
        {m.rows.map((row) => (
          <MarkRowItem key={row.word} row={row} face={props.face} />
        ))}
      </View>
      {m.canSave && m.pick.length > 0 ? (
        <FilterPills
          items={m.pick}
          value={m.studentId}
          onChange={m.setStudent}
          accessibilityLabel={t.mushaf.marks.student}
          role="radiogroup"
          wrap
        />
      ) : null}
      {m.canSave ? (
        <Button label={t.mushaf.marks.save} busy={m.busy} disabled={m.disabled} onPress={m.save} />
      ) : null}
      <AppText
        accessibilityLiveRegion="polite"
        style={{ fontSize: type.size.xs, color: color.ink2 }}
      >
        {m.note}
      </AppText>
    </Section>
  );
}
