import { Link } from '@tanstack/react-router';
import { Card, SectionHeader, t } from '@ab/web-kit';
import type { Props } from './LastReport.types';
import { useLastReport } from './use-last-report';

/** docs/50 §2: what the newest sent report asks for before the next lesson, and the way to it. */
export function LastReport({ student, prepare }: Props) {
  const { titleId, dateLine, lines, report, search, open } = useLastReport({ student, prepare });
  return (
    <Card asChild className="grid gap-3 p-4 sm:p-5">
      <section aria-labelledby={titleId}>
        <SectionHeader title={t.portal.lessonScreen.lastReport} id={titleId} />
        {dateLine && <p className="text-sm text-ink-2">{dateLine}</p>}
        {lines.length > 0 && (
          <dl className="grid gap-2">
            {lines.map((line) => (
              <div key={line.label} className="grid gap-0.5">
                <dt className="text-xs text-ink-3">{line.label}</dt>
                <dd dir="auto" className="whitespace-pre-line text-sm text-ink">
                  {line.text}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <Link to="/report/$reportId" params={report} search={search} className={open}>
          {t.portal.openReport}
        </Link>
      </section>
    </Card>
  );
}
