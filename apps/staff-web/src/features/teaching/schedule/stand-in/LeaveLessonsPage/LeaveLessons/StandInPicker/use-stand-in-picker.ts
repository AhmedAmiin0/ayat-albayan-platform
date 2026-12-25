import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import type { StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';
import { useReaderClock } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/use-reader-clock';
import { t, usePermissions } from '@ab/web-kit';
import type { StandInPickerProps } from './StandInPicker.types';

export function useStandInPicker({ row, onPick }: StandInPickerProps) {
  const { can } = usePermissions();
  const { student, when } = rowNames(row, useReaderClock());
  return {
    title: t.hr.standIn.web.picker.title.replace('{student}', student),
    when,
    pick: (person: StandInPerson) => onPick(row, person),
    byName: can('students.read'),
  };
}
