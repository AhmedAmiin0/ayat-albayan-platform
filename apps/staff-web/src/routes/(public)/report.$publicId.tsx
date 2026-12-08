import { createFileRoute } from '@tanstack/react-router';
import { reportPageSearchSchema } from '@ab/shared';
import { ReportPage } from '@ab/web-kit';

/**
 * /report/:publicId — a lesson report's live page (the link in report_ready_*). No app shell.
 * `?file=` comes from a file link in the report PDF.
 */
export const Route = createFileRoute('/(public)/report/$publicId')({
  validateSearch: reportPageSearchSchema,
  component: ReportPageRoute,
});

function ReportPageRoute() {
  const { publicId } = Route.useParams();
  const { file } = Route.useSearch();
  return <ReportPage publicId={publicId} file={file} />;
}
