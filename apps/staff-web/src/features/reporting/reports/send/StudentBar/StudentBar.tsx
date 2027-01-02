import { useStudentForm } from '@ab/client-core';
import { StickyBar, t } from '@ab/web-kit';
import type { StudentBarProps } from './StudentBar.types';

/**
 * The bar with the send button. With several students it says whose report is open and stays over
 * the whole form (useFormFrame), so it is kept low: the hint stands under it.
 */
export function StudentBar({ children, hint }: StudentBarProps) {
  const { name } = useStudentForm();
  const note = hint && <p className="text-xs text-ink-3">{hint}</p>;
  if (name === null) {
    return (
      <StickyBar label={t.reports.sendBar}>
        {children}
        {note}
      </StickyBar>
    );
  }
  return (
    <>
      <StickyBar label={t.reports.sendBar} className="grid-cols-1">
        <p className="text-sm font-semibold text-ink">
          {t.reports.entryFor.replace('{name}', name)}
        </p>
        {children}
      </StickyBar>
      {note}
    </>
  );
}
