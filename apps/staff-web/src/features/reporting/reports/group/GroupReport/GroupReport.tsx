import { StudentFormContext } from '@ab/client-core';
import { RouteLeaveGuard } from '@ab/web-kit';
import { FollowOpen } from './FollowOpen';
import type { GroupReportProps } from './GroupReport.types';
import { SendLines } from './SendLines';
import { StudentForm } from './StudentForm';
import { StudentRow } from './StudentRow';
import { useGroupReport } from './use-group-report';

/**
 * A lesson's forms, one student at a time. The other forms stay mounted and hidden, so a text
 * still unsaved, a save on its way and an open edit all outlive a change of student. One student
 * stands in the same place without the row, so the form also outlives a second one who joins.
 */
export function GroupReport(props: GroupReportProps) {
  const { steps, lines, top, heading, portOf, guard } = useGroupReport(props);
  return (
    <div ref={top} className="grid scroll-mt-20 grid-cols-1 gap-5">
      {lines && <StudentRow steps={steps} count={lines.count} />}
      {lines && <SendLines notice={lines.notice} failed={lines.failed} />}
      {props.entries.map((entry) => (
        <StudentFormContext key={entry.report.id} value={portOf(entry)}>
          <StudentForm
            name={portOf(entry).name}
            shown={entry.student.id === steps.current?.id}
            heading={heading}
          >
            {props.children(entry)}
          </StudentForm>
        </StudentFormContext>
      ))}
      {lines && <FollowOpen current={steps.current?.id} openOn={props.openOn} />}
      {guard && <RouteLeaveGuard {...guard} />}
    </div>
  );
}
