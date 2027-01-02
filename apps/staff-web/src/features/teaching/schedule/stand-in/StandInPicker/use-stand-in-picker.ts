import type { StandInRow } from '@ab/client-core';
import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';
import { useReaderClock } from '@/features/teaching/schedule/stand-in/use-reader-clock';
import { t, usePermissions } from '@ab/web-kit';
import type { StandInPickerProps } from './StandInPicker.types';

export function useStandInPicker<Row extends StandInRow>({ row, onPick }: StandInPickerProps<Row>) {
  const { can } = usePermissions();
  const { student, when } = rowNames(row, useReaderClock());
  return {
    title: t.hr.standIn.web.picker.title.replace('{student}', student),
    when,
    pick: (person: StandInPerson) => onPick(row, person),
    byName: can('students.read'),
  };
}
