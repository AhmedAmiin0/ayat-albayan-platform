import { Icon, IconButton, t } from '@ab/web-kit';
import { formatTimeOff } from '@/features/people/teachers/time-off/time-off';
import type { TimeOffRowProps } from './TimeOffRow.types';

export function TimeOffRow({ off, clock, onDelete }: TimeOffRowProps) {
  const span = formatTimeOff(off.starts_at, off.ends_at, clock);
  return (
    <li
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-b
        border-rule py-3"
    >
      <span className="font-semibold tabular-nums">{span}</span>
      <IconButton
        label={`${t.availability.timeOffDelete} ${span}`}
        className="row-span-2"
        onClick={() => onDelete({ id: off.id, span })}
      >
        <Icon name="trash" />
      </IconButton>
      {off.reason && (
        <span className="text-xs text-ink-2">{`${t.availability.reason}: ${off.reason}`}</span>
      )}
    </li>
  );
}
