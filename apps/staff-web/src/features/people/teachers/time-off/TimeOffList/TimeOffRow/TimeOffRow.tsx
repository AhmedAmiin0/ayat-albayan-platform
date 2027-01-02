import { Button, Icon, IconButton, t } from '@ab/web-kit';
import { formatTimeOff } from '@/features/people/teachers/time-off/time-off';
import { ToDecideLink } from './ToDecideLink';
import type { TimeOffRowProps } from './TimeOffRow.types';

export function TimeOffRow({ off, clock, toDecide, onEdit, onDelete }: TimeOffRowProps) {
  const span = formatTimeOff(off.starts_at, off.ends_at, clock);
  return (
    <li
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-b
        border-rule py-3"
    >
      <span className="font-semibold tabular-nums">{span}</span>
      <span className="row-span-3 flex items-center gap-1">
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`${t.hr.standIn.web.edit} ${span}`}
            onClick={() => onEdit(off)}
          >
            {t.common.edit}
          </Button>
        )}
        <IconButton
          label={`${t.availability.timeOffDelete} ${span}`}
          onClick={() => onDelete({ off, span })}
        >
          <Icon name="trash" />
        </IconButton>
      </span>
      {off.reason && (
        <span className="text-xs text-ink-2">{`${t.availability.reason}: ${off.reason}`}</span>
      )}
      {toDecide > 0 && <ToDecideLink timeOffId={off.id} count={toDecide} span={span} />}
    </li>
  );
}
