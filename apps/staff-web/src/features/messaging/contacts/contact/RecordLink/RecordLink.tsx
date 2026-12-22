import { Link } from '@tanstack/react-router';
import type { RecordLinkProps } from './RecordLink.types';

/** A link to today's student, teacher or lead page; contacts never write to them. */
export function RecordLink({ record, label, linked }: RecordLinkProps) {
  const LINK = 'text-lapis underline-offset-2 hover:underline';
  if (!linked) return <span>{label}</span>;
  return (
    <>
      {record.kind === 'student' && (
        <Link to="/admin/students/$studentId" params={{ studentId: record.id }} className={LINK}>
          {label}
        </Link>
      )}
      {record.kind === 'teacher' && (
        <Link to="/admin/teachers/$teacherId" params={{ teacherId: record.id }} className={LINK}>
          {label}
        </Link>
      )}
      {record.kind === 'lead' && (
        <Link to="/admin/leads" search={{ page: 1, q: record.q }} className={LINK}>
          {label}
        </Link>
      )}
    </>
  );
}
