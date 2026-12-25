import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import type { SameNameFileProps } from './SameNameFile.types';

/** The way to a file made by name that may be this person's, so that no second one is made. */
export function SameNameFile({ person: { same_name_file: file } }: SameNameFileProps) {
  if (!file) return null;
  return (
    <Link
      to="/admin/staff/$staffId"
      params={{ staffId: file.id }}
      className="inline-flex min-h-11 items-center text-sm font-medium text-lapis underline-offset-4 hover:underline"
    >
      {t.hr.existing.mayHaveFile.replace('{name}', file.name)}
    </Link>
  );
}
