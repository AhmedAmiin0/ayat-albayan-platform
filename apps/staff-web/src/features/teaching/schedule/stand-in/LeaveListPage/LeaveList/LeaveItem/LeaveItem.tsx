import { counted } from '@ab/core';
import { lessonWhenAt } from '@ab/shared';
import { Link } from '@tanstack/react-router';
import { Avatar, Card, Icon, t } from '@ab/web-kit';
import { leaveDaysText } from '@/features/teaching/schedule/stand-in/leave-days';
import type { LeaveItemProps } from './LeaveItem.types';

export function LeaveItem({ leave, clock }: LeaveItemProps) {
  const W = t.hr.standIn.web;
  const { teacher } = leave;
  return (
    <Card asChild pressable className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <Link to="/admin/leave-lessons/$timeOffId" params={{ timeOffId: leave.time_off_id }}>
        <Avatar name={teacher.name} id={teacher.id} decorative />
        <span className="grid min-w-0 flex-1 basis-48 gap-0.5">
          <span className="font-display text-h4 font-bold">{teacher.name}</span>{' '}
          <span className="text-sm text-ink-2">
            {leaveDaysText({ ...leave, tz: teacher.tz }, clock)}
          </span>
        </span>{' '}
        <span className="grid gap-0.5 text-sm">
          <span className="font-semibold">{counted(W.toDecideCount, leave.left)}</span>{' '}
          <span className="text-xs text-ink-2">
            {W.next.replace('{when}', lessonWhenAt(new Date(leave.next), clock))}
          </span>
        </span>
        <Icon name="chevron-left" className="text-ink-3" />
      </Link>
    </Card>
  );
}
