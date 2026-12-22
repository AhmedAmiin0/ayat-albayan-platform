import { Link } from '@tanstack/react-router';
import { Avatar } from '@ab/web-kit';
import { contactLink } from '@/features/messaging/contacts/api';
import type { NameCellProps } from './NameCell.types';

/** The initials circle, the name linking to the contact's page, and its masked number. */
export function NameCell({ base, id, name, line }: NameCellProps) {
  return (
    <span className="flex items-center gap-2.5">
      <Avatar name={name} id={id} size="sm" decorative />
      <span className="grid min-w-0">
        <Link {...contactLink(base, id)} className="font-semibold text-ink hover:text-lapis">
          {name}
        </Link>
        <span dir="auto" className="text-xs text-ink-3 tabular-nums">
          {line}
        </span>
      </span>
    </span>
  );
}
