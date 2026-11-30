import { t } from '@ab/web-kit';
import { SalesPackageCancel } from '@/features/sales/sales-money/course/SalesPackageCancel';
import type { CourseContentProps } from './CourseContent.types';

/** A loaded view: the held-draft note, the booking, and the package cancel. */
export function CourseContent({ view, onClose, children }: CourseContentProps) {
  return (
    <>
      {view.hold && (
        <p className="rounded-md bg-gold-wash px-3 py-2 text-xs text-ink">{t.courseDraft.held}</p>
      )}
      {children}
      {view.subscription && (
        <SalesPackageCancel
          studentId={view.student.id}
          subscriptionId={view.subscription.id}
          label={`${view.student.name} · ${view.student.code}`}
          onDone={onClose}
        />
      )}
    </>
  );
}
