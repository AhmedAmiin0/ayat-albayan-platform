import { Avatar, t } from '@ab/web-kit';
import type { LeaveHeadProps } from './LeaveHead.types';
import { useLeaveHead } from './use-leave-head';

export function LeaveHead(props: LeaveHeadProps) {
  const { teacher, title, days, left } = useLeaveHead(props);
  return (
    <section className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg bg-lapis-wash px-4 py-3.5">
      <Avatar name={teacher.name} id={teacher.id} decorative />
      <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
        <h2 className="font-display text-h4 font-bold">{title}</h2>
        {days && <p className="text-sm text-ink-2 tabular-nums">{days}</p>}
      </div>
      <p className="grid gap-0.5">
        <span className="text-xs text-ink-2">{t.hr.standIn.web.toDecide}</span>{' '}
        <span className="text-xl font-bold tabular-nums">{left}</span>
      </p>
    </section>
  );
}
