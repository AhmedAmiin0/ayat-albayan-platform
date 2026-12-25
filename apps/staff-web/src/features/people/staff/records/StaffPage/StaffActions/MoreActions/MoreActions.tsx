import { Link } from '@tanstack/react-router';
import { Button, t } from '@ab/web-kit';
import type { MoreActionsProps } from './MoreActions.types';

/** Beside «new person»: the departments, and those the academy already knows. */
export function MoreActions({ hasDepartments, waiting, onExisting }: MoreActionsProps) {
  return (
    <>
      {hasDepartments && (
        <Button asChild variant="secondary">
          <Link to="/admin/staff/departments">{t.hr.departments.caption}</Link>
        </Button>
      )}
      {waiting > 0 && (
        <Button variant="secondary" onClick={onExisting}>
          {t.hr.list.addExisting.replace('{n}', String(waiting))}
        </Button>
      )}
    </>
  );
}
