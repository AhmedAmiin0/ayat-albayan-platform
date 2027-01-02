import type { ReportSummaryView } from '@ab/shared';
import { type Href, router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useViewerTz } from '@/core/lib/clock';
import { openSigned } from '@/core/lib/http/open-signed';
import { EmptyState, ErrorLine, ErrorState, LazyList, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { useStudentHref } from '@/core/nav/tree-base';
import { ReportHistoryRow, studentReportHref } from '@/core/ui/lists/ReportRows';
import { RecordingsButton } from '@/student-file';

/** Who reads: the admin (any report, read-only) or the teacher (her own lessons' forms). */
type Who = { admin: true } | { admin: false; teacherId: string | undefined };

/**
 * A row's tap: the admin reads any report (`to`: in a chat group, its copy of the route); a
 * teacher opens only their own lesson's form.
 */
interface PressOptions {
  to: (href: Href) => Href;
  /** Whose file this is. */
  studentId: string;
}

function rowPress(r: ReportSummaryView, who: Who, o: PressOptions) {
  if (who.admin) return () => router.push(o.to(`/students/reports/view/${r.id}`));
  const mine = r.teacher.id === who.teacherId;
  const href = studentReportHref({ lessonId: r.lesson_id, studentId: o.studentId });
  return mine ? () => router.push(href) : undefined;
}

const keyOf = (r: ReportSummaryView) => r.id;

interface ReportItemProps {
  row: ReportSummaryView;
  tz: string;
  who: Who;
  studentId: string;
  onPdfFailed: () => void;
}

/** A history row; the React Compiler keeps its handlers stable. */
function ReportItem({ row, tz, who, studentId, onPdfFailed }: ReportItemProps) {
  const onPdf = () => void openSigned(`/reports/${row.id}/pdf`).catch(onPdfFailed);
  const onPress = rowPress(row, who, { to: useStudentHref(), studentId });
  return <ReportHistoryRow row={row} tz={tz} onPdf={onPdf} onPress={onPress} />;
}

interface EmptyProps {
  loaded: boolean;
  failed: boolean;
  retry: () => void;
}

/** No report yet, or the first page failed (with a retry); nothing while it loads. */
function ReportsEmpty({ loaded, failed, retry }: EmptyProps) {
  if (loaded) return <EmptyState title={t.reports.noReports} />;
  return failed ? <ErrorState onRetry={retry} /> : null;
}

interface ReportsPaneProps {
  id: string;
  who: Who;
  /** The teacher's zone (teachers.tz); the viewer's when absent (the admin). */
  tz?: string | undefined;
  /** The file's top: it scrolls with the reports, so the screen does. */
  header?: ReactNode;
}

/** Only her own lessons' reports open as a form (R-REP-05); another teacher's stays history. */
export function ReportsPane({ id, who, tz: zone, header }: ReportsPaneProps) {
  const viewer = useViewerTz();
  const tz = zone ?? viewer;
  const list = usePagedList<ReportSummaryView>({ path: `/students/${id}/reports`, pageSize: 10 });
  const [error, setError] = useState(false);
  const pdfFailed = () => setError(true);
  return (
    <LazyList
      paged={list}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          {header}
          {who.admin ? null : <RecordingsButton href={`/teacher/students/recordings/${id}`} />}
          {error ? <ErrorLine message={t.reports.error.pdf_not_ready} /> : null}
        </View>
      }
      tabBar={false}
      keyExtractor={keyOf}
      renderItem={({ item }) => (
        <ReportItem row={item} tz={tz} who={who} studentId={id} onPdfFailed={pdfFailed} />
      )}
      ListEmptyComponent={
        <ReportsEmpty loaded={!!list.data} failed={list.isError} retry={list.refresh} />
      }
    />
  );
}
