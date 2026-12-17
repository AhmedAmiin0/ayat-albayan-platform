import type { LessonRow } from '@ab/client-core';
import { View } from 'react-native';
import { t, AppText, Button, shape, type, useTheme } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { DatePickerField, TimePickerField } from '@/core/ui/form/date-picker';
import { PickNotice } from './PickNotice';
import type { RowCheck } from './row-check';

interface LessonTimeRowProps {
  /** 0-based; numbers the day label and the fields' test ids. */
  index: number;
  row: LessonRow;
  /** The earliest day the date may take; there is no last day. */
  opens: string;
  /** The date's error (rowsView), if any. */
  error: string | undefined;
  check: RowCheck;
  /** The student's zone (the row's wall clock). */
  tz: string;
  onChange: (patch: Partial<LessonRow>) => void;
  /** Only when the days a week are not fixed. */
  onRemove?: (() => void) | undefined;
}

const border = (rule: string) => ({
  borderWidth: 1,
  borderColor: rule,
  borderRadius: shape.radius.md,
});

/** One lesson day: its date and its time (Expo's dialogs), the other clocks, then what is known. */
export function LessonTimeRow(props: LessonTimeRowProps) {
  const { index, row, opens, error, check, tz, onChange, onRemove } = props;
  const { color } = useTheme();
  const lt = t.lessonTimes;
  return (
    <View style={{ gap: 10, padding: 12, ...border(color.rule) }}>
      <AppText
        accessibilityRole="header"
        style={{ fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink }}
      >
        {lt.row.replace('{n}', String(index + 1))}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <DatePickerField
          label={lt.date}
          day={row.date}
          range={{ min: opens }}
          note={null}
          required
          error={error}
          testID={`lesson-date-${index}`}
          onChange={(date) => onChange({ date })}
        />
        <TimePickerField
          label={lt.time}
          time={row.time}
          required
          testID={`lesson-time-${index}`}
          onChange={(time) => onChange({ time })}
        />
      </View>
      {check.beside.map((line) => (
        <Note key={line}>{line}</Note>
      ))}
      {onRemove ? (
        <Button variant="ghost" label={lt.removeRow.replace('{n}', String(index + 1))} onPress={onRemove} />
      ) : null}
      {check.state ? (
        <PickNotice
          state={check.state}
          nearest={check.nearest}
          tz={tz}
          onUse={(time) => onChange({ time })}
        />
      ) : null}
    </View>
  );
}
