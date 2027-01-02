import { fillSlots, logReportAction } from '@ab/client-core';
import { View } from 'react-native';
import { Button, space, t } from '@ab/mobile-kit';
import { AttendanceLogRow } from '@/sales/sales';
import type { LogRowProps } from './LogRow.types';
import { openReport, wordOf } from './log-row.helpers';

/**
 * A past lesson: a row with a report to write, edit or view opens the report of this file's
 * student. The other students still without one each have a button of their own under it.
 */
export function LogRow({ row, studentId, index, at }: LogRowProps) {
  const action = logReportAction(row, at.now);
  const left = row.reports_left ?? [];
  return (
    <View>
      <AttendanceLogRow
        row={row}
        striped={index % 2 === 1}
        cycle={at.cycle}
        tz={at.tz}
        onOpen={action ? () => openReport(row.lesson_id, studentId) : undefined}
        reportLabel={wordOf(action)}
      />
      {left.length > 0 ? (
        <View style={{ gap: space[2], paddingHorizontal: space[4], paddingBottom: space[2] }}>
          {left.map(({ id, name }) => (
            <Button
              key={id}
              variant="secondary"
              label={fillSlots(t.reports.group.write, { name })}
              onPress={() => openReport(row.lesson_id, id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
