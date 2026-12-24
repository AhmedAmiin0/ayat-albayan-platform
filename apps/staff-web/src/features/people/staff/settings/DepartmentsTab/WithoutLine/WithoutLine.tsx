import { Link } from '@tanstack/react-router';
import { Icon, t } from '@ab/web-kit';
import { useWithoutLine } from './use-without-line';
import type { WithoutLineProps } from './WithoutLine.types';

export function WithoutLine({ count }: WithoutLineProps) {
  const G = t.hr.departments;
  const { canAssign } = useWithoutLine();
  if (count === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-act-soft px-4 py-2">
      <p className="font-semibold text-act tabular-nums">
        {G.without.replace('{n}', String(count))}
      </p>
      {canAssign && (
        <Link
          to="/admin/staff"
          search={{ department: 'none' }}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-lapis hover:underline"
        >
          {G.assign}
          <Icon name="chevron-left" className="size-4" />
        </Link>
      )}
    </div>
  );
}
