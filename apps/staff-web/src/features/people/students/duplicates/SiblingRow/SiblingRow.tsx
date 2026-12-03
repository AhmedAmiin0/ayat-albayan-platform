import { studentStatusStyle } from '@ab/money';
import { Link } from '@tanstack/react-router';
import { Button, Ltr, StatusChip, t } from '@ab/web-kit';
import type { SiblingRowProps } from './SiblingRow.types';

/** One student on the same guardian phone: a link to their profile and the merge button. */
export function SiblingRow({ sibling, onMerge }: SiblingRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule py-2.5">
      <Button asChild size="sm" variant="ghost" className="font-semibold">
        <Link
          to="/admin/students/$studentId"
          params={{ studentId: sibling.id }}
          aria-label={t.students.family.openStudent.replace('{name}', sibling.name)}
        >
          {sibling.name}
        </Link>
      </Button>
      <Ltr className="text-xs text-ink-2">{sibling.code}</Ltr>
      <StatusChip
        {...studentStatusStyle[sibling.status]}
        label={t.enums.studentStatus[sibling.status]}
        size="sm"
      />
      <Button size="sm" variant="secondary" className="ms-auto" onClick={() => onMerge(sibling)}>
        {t.students.mergeIntoThis}
      </Button>
    </li>
  );
}
