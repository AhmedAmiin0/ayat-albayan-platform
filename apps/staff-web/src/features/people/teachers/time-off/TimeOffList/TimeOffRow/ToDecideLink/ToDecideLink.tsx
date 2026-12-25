import { counted } from '@ab/core';
import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import type { ToDecideLinkProps } from './ToDecideLink.types';

export function ToDecideLink({ timeOffId, count, span }: ToDecideLinkProps) {
  const text = counted(t.hr.standIn.web.toDecideCount, count);
  return (
    <Link
      to="/admin/leave-lessons/$timeOffId"
      params={{ timeOffId }}
      aria-label={`${text}${t.common.listSeparator}${span}`}
      className="inline-flex min-h-11 items-center justify-self-start text-sm font-semibold
        text-lapis underline underline-offset-4 sm:min-h-8"
    >
      {text}
    </Link>
  );
}
