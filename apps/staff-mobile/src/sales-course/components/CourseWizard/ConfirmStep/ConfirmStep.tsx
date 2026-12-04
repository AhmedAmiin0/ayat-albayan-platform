import { bookFailure } from '@/booking';
import { CourseConfirm } from '@/sales-course/components/CourseConfirm';
import type { StepViewProps } from '@/sales-course/components/CourseWizard/CourseWizard.types';

/** The teacher and weekly times to confirm; a failed booking shows its reason here. */
export function ConfirmStep({ wizard: w, view }: StepViewProps) {
  const { book, body } = w;
  return (
    <CourseConfirm
      view={view}
      teacherName={w.shownName}
      picks={w.picks}
      body={body}
      booking={{
        busy: book.isPending,
        failure: book.isError ? bookFailure(book.error, w.cycle, w.tz) : null,
        submit: () => (body ? book.mutate(body) : undefined),
      }}
      onChangeSlot={() => w.go('slot')}
      prefilled={w.prefilled.map((p) => p.at)}
    />
  );
}
