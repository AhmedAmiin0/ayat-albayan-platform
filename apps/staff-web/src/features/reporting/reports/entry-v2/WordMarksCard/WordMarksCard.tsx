import { Icon, IconButton, t } from '@ab/web-kit';
import { CARD, CARD_TITLE } from '@/features/reporting/reports/entry-v2/v2-classes';
import type { WordMarksCardProps } from './WordMarksCard.types';
import { wordMarksCardView } from './word-marks-card.helpers';

/** «كلمات علّمتها المعلمة في الحلقة»: the shared page's marks, each removable before sending. */
export function WordMarksCard(props: WordMarksCardProps) {
  const { groups, kindOf, removeLabel, remove } = wordMarksCardView(props);
  if (groups.length === 0) return null;
  return (
    <section aria-label={t.mushaf.report.title} className={CARD}>
      <h3 className={CARD_TITLE}>{t.mushaf.report.title}</h3>
      <p className="text-sm text-ink-3">{t.mushaf.report.hint}</p>
      {groups.map((g) => (
        <div key={g.key} className="grid gap-1">
          <h4 className="text-sm font-semibold text-ink-2">{g.title}</h4>
          <ul className="grid gap-1">
            {g.marks.map((m) => (
              <li key={`${m.word}|${m.kind}`} className="flex items-center gap-2">
                <span lang="ar" className="text-body font-semibold">{m.text}</span>
                <span className="text-sm text-ink-3">{kindOf(m.kind)}</span>
                <IconButton label={removeLabel(m.text)} className="ms-auto" onClick={() => remove(m)}>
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
