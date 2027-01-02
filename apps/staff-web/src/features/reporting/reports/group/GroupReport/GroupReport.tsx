import { ReportSentContext } from '@ab/client-core';
import { RouteLeaveGuard } from '@ab/web-kit';
import type { GroupReportProps } from './GroupReport.types';
import { StudentForm } from './StudentForm';
import { StudentRow } from './StudentRow';
import { useGroupReport } from './use-group-report';

/**
 * A lesson's forms, one student at a time. The other forms stay mounted and hidden, so a text
 * still unsaved, a save on its way and an open edit all outlive a change of student.
 */
export function GroupReport(props: GroupReportProps) {
  const { steps, lines, top, heading, leave } = useGroupReport(props);
  return (
    <ReportSentContext value={steps.sent}>
      <div ref={top} className="grid scroll-mt-20 gap-5">
        <StudentRow steps={steps} count={lines.count} />
        <p
          role="status"
          className="rounded-md bg-ok-soft px-3 py-2.5 text-sm text-ink empty:hidden"
        >
          {lines.notice}
        </p>
        {props.entries.map((entry) => (
          <StudentForm
            key={entry.report.id}
            name={entry.student.name}
            shown={entry.student.id === steps.current}
            heading={heading}
          >
            {props.children(entry)}
          </StudentForm>
        ))}
      </div>
      {steps.asks && <RouteLeaveGuard when lossless words={leave} onStay={steps.writeMissing} />}
    </ReportSentContext>
  );
}
