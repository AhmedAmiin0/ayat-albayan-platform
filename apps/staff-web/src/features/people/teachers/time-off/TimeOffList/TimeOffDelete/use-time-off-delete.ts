import { t } from '@ab/web-kit';
import { removeTimeOff } from '@/features/people/teachers/api';
import {
  isCounting,
  useLeaveWrite,
  useTouchedRead,
} from '@/features/people/teachers/time-off/leave-lessons';
import type { TimeOffDeleteProps } from './TimeOffDelete.types';

export function useTimeOffDelete({ teacherId, pending, onClose }: TimeOffDeleteProps) {
  const { off, span } = pending;
  const touched = useTouchedRead(teacherId, off);
  const remove = useLeaveWrite({
    teacherId,
    send: (id: string) => removeTimeOff(teacherId, id),
    onSaved: onClose,
  });
  return {
    title: t.availability.timeOffDeleteTitle.replace('{span}', span),
    touched,
    onYes: () => remove.mutate(off.id),
    pending: remove.isPending || isCounting(touched),
    failed: remove.isError,
  };
}
