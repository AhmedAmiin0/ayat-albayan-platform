import { Link } from '@tanstack/react-router';
import { Avatar } from '@ab/web-kit';
import { jobText } from '@/features/people/staff/api';
import type { PersonCellProps } from './PersonCell.types';

export function PersonCell({ person }: PersonCellProps) {
  const { id, name, avatar_url } = person;
  return (
    <span className="flex items-center gap-3">
      <Avatar id={id} name={name} src={avatar_url} decorative />
      <span className="grid min-w-0">
        <Link
          to="/admin/staff/$staffId"
          params={{ staffId: id }}
          // The whole row opens the file too: one press must not open it twice.
          onClick={(e) => e.stopPropagation()}
          className="font-semibold text-ink hover:underline"
        >
          {name}
        </Link>
        <span className="text-xs text-ink-2">{jobText(person)}</span>
      </span>
    </span>
  );
}
