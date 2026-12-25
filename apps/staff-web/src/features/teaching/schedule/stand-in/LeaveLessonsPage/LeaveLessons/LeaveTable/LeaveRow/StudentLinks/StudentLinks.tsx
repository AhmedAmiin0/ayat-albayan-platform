import { Link } from '@tanstack/react-router';
import type { StudentLinksProps } from './StudentLinks.types';
import { useStudentLinks } from './use-student-links';

const LINK =
  'inline-flex items-center text-lapis underline-offset-2 hover:underline max-sm:min-h-11';

/** A reason may ask for the student's file (a gender not on file), so the name opens it. */
export function StudentLinks({ students }: StudentLinksProps) {
  const mayOpen = useStudentLinks();
  return (
    <span className="grid justify-items-start gap-1 font-semibold">
      {students.map(({ id, name }) =>
        mayOpen ? (
          <Link
            key={id}
            to="/admin/students/$studentId"
            params={{ studentId: id }}
            className={LINK}
          >
            {name}
          </Link>
        ) : (
          <span key={id}>{name}</span>
        ),
      )}
    </span>
  );
}
