import { Button, t } from '@ab/web-kit';
import { SalesCourseDialog } from '@/features/sales/sales-money';
import type { BookCourseButtonProps } from './BookCourseButton.types';
import { useBookCourseButton } from './use-book-course-button';

/** The admin books the package's course days from its empty card (R-ASST-01, R-SCH-06). */
export function BookCourseButton(props: BookCourseButtonProps) {
  const { shown, open, onOpen, onClose } = useBookCourseButton(props);
  if (!shown) return null;
  return (
    <div>
      <Button type="button" onClick={onOpen}>
        {t.booking.bookCourseDays}
      </Button>
      {open && <SalesCourseDialog studentId={props.studentId} onClose={onClose} mode="admin" />}
    </div>
  );
}
