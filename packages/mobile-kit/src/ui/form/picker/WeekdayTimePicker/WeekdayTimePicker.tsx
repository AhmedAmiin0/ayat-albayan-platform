import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ErrorLine } from '../../../feedback/ErrorLine';
import { ErrorState } from '../../../feedback/ErrorState';
import { Note } from '../../../feedback/Note';
import { WarnLine } from '../../../feedback/WarnLine';
import { Button } from '../../../primitives/Button';
import { DayTimeRow } from './DayTimeRow';
import { DayToggles } from './DayToggles';
import { LessonDates } from './LessonDates';
import { pickerView } from './weekday-time-picker.helpers';
import { section, stack } from './weekday-time-picker.style';
import type { WeekdayTimePickerProps } from './WeekdayTimePicker.types';

/**
 * A weekly course's days, each with its own time from the teacher's weekly grid (docs/75): free
 * every week or busy on the dates it names, the course's lesson dates, and a Next that says what
 * is still missing. The screen owns the read and the start date.
 */
export function WeekdayTimePicker(props: WeekdayTimePickerProps) {
  const v = pickerView(props);
  return (
    <View style={section}>
      <DayToggles
        value={v.weekdays}
        onChange={v.setWeekdays}
        label={t.booking.courseDays}
        most={props.most}
      />
      {v.plan.fewer === null ? null : <Note>{v.plan.fewer}</Note>}
      {v.failed ? <ErrorState message={t.booking.slotsError} onRetry={props.read.retry} /> : null}
      <View style={stack}>
        {v.plan.rows.map((row) => (
          <DayTimeRow key={row.pick.weekday} row={row} ctx={v.plan.ctx} onPick={v.pick} />
        ))}
      </View>
      {v.plan.dates === null ? null : <LessonDates view={v.plan.dates} />}
      <View style={stack}>
        {v.warn === null ? null : <WarnLine message={v.warn} />}
        {v.error === null ? null : <ErrorLine message={v.error} />}
        <Button
          label={props.next.label}
          disabled={!v.plan.gate.ready}
          onPress={props.next.onPress}
        />
      </View>
    </View>
  );
}
