import { SectionHeader } from '@ab/web-kit/components/ui/surface/section-header';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './ReportSummary.types';
import { useReportSummary } from './use-report-summary';

/** The report's first filled lines, two to a row where the card is wide enough. */
export function ReportSummary({ reportId }: Props) {
  const { lines } = useReportSummary({ reportId });
  if (!lines) return null;
  return (
    <section aria-label={t.lessonFiles.reportSummary} className="@container grid gap-2">
      <SectionHeader level={3} title={t.lessonFiles.reportSummary} />
      <dl className="grid gap-3 @md:grid-cols-2">
        {lines.map((l) => (
          <div key={l.key} className="grid gap-0.5">
            <dt className="text-xs text-ink-3">{l.label}</dt>
            <dd className="whitespace-pre-line text-sm text-ink">{l.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
