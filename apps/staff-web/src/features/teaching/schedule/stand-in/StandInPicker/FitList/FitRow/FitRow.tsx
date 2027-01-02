import { counted } from '@ab/core';
import { Avatar, Button, t } from '@ab/web-kit';
import type { FitRowProps } from './FitRow.types';

export function FitRow({ teacher, reason, onPick }: FitRowProps) {
  const P = t.hr.standIn.web.picker;
  const { name, lessons_that_day: day } = teacher;
  return (
    <li className="flex items-center gap-3 border-b border-rule py-3">
      <Avatar name={name} id={teacher.id} src={teacher.avatar_url} decorative />
      <p className="grid min-w-0 flex-1 gap-0.5">
        <span className="font-semibold">{name}</span>{' '}
        <span className="text-xs text-ink-2">
          {`${reason} · ${day === 0 ? P.freeDay : counted(P.thatDay, day)}`}
        </span>{' '}
        {teacher.over_max && <span className="text-xs font-semibold text-act">{P.overMax}</span>}
      </p>
      <Button
        variant="secondary"
        size="sm"
        aria-label={`${P.use} ${name}`}
        onClick={() => onPick(teacher)}
      >
        {P.use}
      </Button>
    </li>
  );
}
