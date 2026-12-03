import { Link } from '@tanstack/react-router';
import { buttonVariants, t } from '@ab/web-kit';
import type { BookLinkProps } from './BookLink.types';

export function BookLink({ studentId }: BookLinkProps) {
  return (
    <Link
      to="/admin/book"
      search={{ studentId }}
      className={buttonVariants({ variant: 'secondary' })}
    >
      {t.booking.open}
    </Link>
  );
}
