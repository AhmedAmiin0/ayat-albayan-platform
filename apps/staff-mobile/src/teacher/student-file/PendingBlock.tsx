import { counted } from '@ab/core';
import { View } from 'react-native';
import { t, InsetGroup } from '@ab/mobile-kit';
import { PendingReportRow, studentReportHref } from '@/core/ui/lists/ReportRows';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { usePendingReports } from '@/teacher/lib/queries';

/** At most this many rows above the panes, so the lessons keep the screen (390pt). */
const SHOWN = 2;

interface PendingBlockProps {
  studentId: string;
  /** Her zone: the lessons' day and time. */
  tz: string;
}

/** The oldest two pending reports (docs/47); the log offers the rest; nothing when none. */
export function PendingBlock({ studentId, tz }: PendingBlockProps) {
  const pending = usePendingReports();
  const rows = (pending.data ?? []).filter((r) => r.student.id === studentId);
  if (rows.length === 0) return null;
  return (
    <View style={{ gap: 6 }}>
      <SectionLabel>{counted(t.reports.pendingCount, rows.length)}</SectionLabel>
      <InsetGroup>
        {rows.slice(0, SHOWN).map((r) => (
          <PendingReportRow key={r.lesson_id} row={r} tz={tz} formHref={studentReportHref} />
        ))}
      </InsetGroup>
    </View>
  );
}
