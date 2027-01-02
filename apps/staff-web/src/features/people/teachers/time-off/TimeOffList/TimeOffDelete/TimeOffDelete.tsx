import { ConfirmSwitchDialog, t } from '@ab/web-kit';
import { TouchedLessons } from '@/features/people/teachers/time-off/TouchedLessons';
import type { TimeOffDeleteProps } from './TimeOffDelete.types';
import { useTimeOffDelete } from './use-time-off-delete';

/**
 * A deleted time off reopens that window for booking, so the delete asks first and a failure
 * stays in the dialog.
 */
export function TimeOffDelete(props: TimeOffDeleteProps) {
  const { touched, ...v } = useTimeOffDelete(props);
  return (
    <ConfirmSwitchDialog
      {...v}
      description={t.availability.timeOffDeleteBody}
      yes={t.availability.timeOffDeleteYes}
      onClose={props.onClose}
    >
      {touched && <TouchedLessons read={touched} act="deleting" tz={props.tz} />}
    </ConfirmSwitchDialog>
  );
}
