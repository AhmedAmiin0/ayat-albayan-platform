import { StickyBar, t } from '@ab/web-kit';
import type { StudentBarProps } from './StudentBar.types';
import { useStudentBar } from './use-student-bar';

/**
 * The bar with the send button. With several students it says whose report is open and stays over
 * the whole form (useFormFrame), so it is kept low: the hint stands under it.
 */
export function StudentBar({ children, hint }: StudentBarProps) {
  const title = useStudentBar();
  return (
    <>
      <StickyBar label={t.reports.sendBar} className="grid-cols-1">
        {title && <p className="text-sm font-semibold text-ink">{title}</p>}
        {children}
        {!title && hint && <p className="text-xs text-ink-3">{hint}</p>}
      </StickyBar>
      {title && hint && <p className="text-xs text-ink-3">{hint}</p>}
    </>
  );
}
