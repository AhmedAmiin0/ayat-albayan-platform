import { studentStatusStyle } from '@ab/money';
import { Link } from '@tanstack/react-router';
import { Button, Ltr, StatusChip, t } from '@ab/web-kit';
import {
  dueText,
  packageChipProps,
  packageLine,
  subscribeLabel,
} from '@/features/messaging/inbox/sales/subscription';
import {
  pickOf,
  subscribeAria,
} from '@/features/messaging/inbox/sales/SubscribePanel/subscribe-panel';
import type { StudentItemProps } from './StudentItem.types';

export function StudentItem({ student: s, onPick }: StudentItemProps) {
  const sub = s.subscription;
  const due = sub && dueText(sub);
  return (
    <li className="grid justify-items-start gap-1.5 border-b border-rule pb-3 text-sm">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Link
          to="/admin/students/$studentId"
          params={{ studentId: s.id }}
          aria-label={t.students.family.openStudent.replace('{name}', s.name)}
          className="font-semibold text-lapis underline underline-offset-4"
        >
          {s.name}
        </Link>
        <Ltr className="text-xs text-ink-3">{s.code}</Ltr>
        <StatusChip
          size="sm"
          {...studentStatusStyle[s.status]}
          label={t.enums.studentStatus[s.status]}
        />
        {s.teacher_name && <span className="text-xs text-ink-3">{s.teacher_name}</span>}
      </span>
      {sub ? (
        <>
          <StatusChip size="sm" {...packageChipProps(sub)} />
          <span className="text-ink-2">{packageLine(sub)}</span>
          {due && <span className="font-semibold text-act">{due}</span>}
        </>
      ) : (
        <span className="text-ink-3">{t.subscriptions.empty}</span>
      )}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-label={subscribeAria(s)}
        onClick={() => onPick(pickOf(s))}
      >
        {subscribeLabel(sub)}
      </Button>
    </li>
  );
}
