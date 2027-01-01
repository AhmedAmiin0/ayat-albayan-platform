import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, FilterPills } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { kindSwatch, SWATCH_BOX } from '../../../mushaf/look';
import type { BookSaveProps } from './BookSave.types';
import { useBookSave } from './use-book-save';

/** The lesson's book marks count and the save to the report; a group lesson asks whose. */
export function BookSave(props: BookSaveProps) {
  const { color } = useTheme();
  const s = useBookSave(props);
  if (!s.shown) return null;
  return (
    <View testID="book-save" style={{ gap: space[2], paddingHorizontal: space[3] }}>
      <AppText style={{ fontSize: type.size.sm, color: color.ink }}>{s.title}</AppText>
      {s.rows.length > 0 ? (
        <View testID="book-word-marks" accessibilityRole="list" style={{ gap: space[1] }}>
          {s.rows.map((row) => (
            <View
              key={row.id}
              accessible
              style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
            >
              <View style={[SWATCH_BOX, kindSwatch(row.kind, color)]} />
              <AppText style={{ flexShrink: 1, fontSize: type.size.xs, color: color.ink2 }}>
                {row.label}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
      {s.pick.length > 0 ? (
        <FilterPills
          items={s.pick}
          value={s.studentId}
          onChange={s.setStudent}
          accessibilityLabel={t.mushaf.marks.student}
          role="radiogroup"
          wrap
        />
      ) : null}
      <Button label={t.mushaf.marks.save} busy={s.busy} disabled={s.disabled} onPress={s.save} />
      <AppText
        accessibilityLiveRegion="polite"
        style={{ fontSize: type.size.xs, color: color.ink2 }}
      >
        {s.note}
      </AppText>
    </View>
  );
}
