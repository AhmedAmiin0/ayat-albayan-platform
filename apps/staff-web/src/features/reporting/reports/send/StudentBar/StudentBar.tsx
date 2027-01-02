import { StickyBar, t } from '@ab/web-kit';
import { SendProblems } from '@/features/reporting/reports/send/SendProblems';
import type { StudentBarProps } from './StudentBar.types';
import { useStudentBar } from './use-student-bar';

/**
 * The bar with the send button. With several students it says whose report is open, and why it was
 * not sent, and stays over the whole form (useFormFrame), so it is kept low: the draft and the
 * hint stand under it.
 */
export function StudentBar({ children, draft, hint, problems }: StudentBarProps) {
  const { title, inBar, under } = useStudentBar({ draft, hint });
  return (
    <>
      <StickyBar label={t.reports.sendBar} className="grid-cols-1">
        {title && <p className="text-sm font-semibold text-ink">{title}</p>}
        <SendProblems {...problems} />
        <div className="flex flex-wrap items-center gap-3">
          {children}
          {inBar.draft}
        </div>
        {inBar.hint && <p className="text-xs text-ink-3">{inBar.hint}</p>}
      </StickyBar>
      {under.draft && <div className="flex flex-wrap items-center gap-3">{under.draft}</div>}
      {under.hint && <p className="text-xs text-ink-3">{under.hint}</p>}
    </>
  );
}
