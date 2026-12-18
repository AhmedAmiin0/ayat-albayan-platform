import { Icon, IconButton, t } from '@ab/web-kit';
import { CARD, CARD_TITLE } from '@/features/reporting/reports/entry-v2/v2-classes';
import { pageMarksCardView } from './page-marks-card.helpers';
import type { PageMarksCardProps } from './PageMarksCard.types';

/** The lesson book's marks, one line per page, each removable before sending. */
export function PageMarksCard(props: PageMarksCardProps) {
  const { lines, remove } = pageMarksCardView(props);
  if (lines.length === 0) return null;
  return (
    <section aria-label={t.bookReport.title} data-testid="report-page-marks" className={CARD}>
      <h3 className={CARD_TITLE}>{t.bookReport.title}</h3>
      <p className="text-sm text-ink-3">{t.bookReport.hint}</p>
      <ul className="grid gap-1">
        {lines.map((l) => (
          <li
            key={l.key}
            data-testid="report-page-line"
            data-key={l.key}
            className="flex items-center gap-2"
          >
            <span className="text-body">{l.text}</span>
            <IconButton
              label={l.removeLabel}
              data-testid="report-page-line-remove"
              className="ms-auto"
              onClick={() => remove(l)}
            >
              <Icon name="x" />
            </IconButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
