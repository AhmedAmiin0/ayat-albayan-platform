import { ReportSentContext } from '@ab/client-core';
import { View } from 'react-native';
import { FilterPills, Note, Notice, ScreenHeader, t } from '@ab/mobile-kit';
import type { GroupReportProps } from './GroupReport.types';
import { formFrame } from './group-report.helpers';
import { useGroupReport } from './use-group-report';

/**
 * A lesson's forms, one student at a time. The other forms stay mounted and hidden, so a text
 * still unsaved, a save on its way and an open edit all outlive a change of student.
 */
export function GroupReport(props: GroupReportProps) {
  const { steps, lines, heading, pills } = useGroupReport(props);
  return (
    <ReportSentContext value={steps.sent}>
      <View style={{ gap: 8 }}>
        <Note>{lines.count}</Note>
        <FilterPills
          items={pills}
          value={steps.current ?? null}
          onChange={steps.pick}
          accessibilityLabel={t.reports.group.label}
          wrap
        />
        {lines.notice ? <Notice message={lines.notice} /> : null}
      </View>
      {props.entries.map((entry) => {
        const shown = entry.student.id === steps.current;
        return (
          <View key={entry.report.id} {...formFrame(shown)}>
            <ScreenHeader
              title={t.reports.entryFor.replace('{name}', entry.student.name)}
              titleRef={shown ? heading : undefined}
              trailing={null}
              connecting={false}
            />
            {props.children(entry)}
          </View>
        );
      })}
    </ReportSentContext>
  );
}
