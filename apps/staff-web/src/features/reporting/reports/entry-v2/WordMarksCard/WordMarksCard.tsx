import { Icon, IconButton, t } from '@ab/web-kit';
import { CARD, CARD_TITLE } from '@/features/reporting/reports/entry-v2/v2-classes';
import type { WordMarksCardProps } from './WordMarksCard.types';
import { wordMarksCardView } from './word-marks-card.helpers';

/** The shared page's marks, each removable before sending. */
export function WordMarksCard(props: WordMarksCardProps) {
  const { groups, kindOf, textOf, wordClass, removeLabel, remove } = wordMarksCardView(props);
  if (groups.length === 0) return null;
  return (
    <section aria-label={t.mushaf.report.title} data-testid="report-word-marks" className={CARD}>
      <h3 className={CARD_TITLE}>{t.mushaf.report.title}</h3>
      <p className="text-sm text-ink-3">{t.mushaf.report.hint}</p>
      {groups.map((g) => (
        <div key={g.key} className="grid gap-1">
          <h4 className="text-sm font-semibold text-ink-2">{g.title}</h4>
          <ul className="grid gap-1">
            {g.marks.map((m) => (
              <li
                key={`${m.word}|${m.kind}`}
                data-testid="report-word-mark"
                data-key={m.word}
                className="flex items-center gap-2"
              >
                <span lang="ar" className={wordClass(m)}>
                  {textOf(m)}
                </span>
                <span className="text-sm text-ink-3">{kindOf(m.kind)}</span>
                <IconButton
                  label={removeLabel(m)}
                  data-testid="report-word-mark-remove"
                  className="ms-auto"
                  onClick={() => remove(m)}
                >
                  <Icon name="x" />
                </IconButton>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
