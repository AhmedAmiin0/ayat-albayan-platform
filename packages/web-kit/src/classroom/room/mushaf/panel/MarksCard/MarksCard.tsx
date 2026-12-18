import { Button } from '@ab/web-kit/components/ui/form/Button';
import { RadioChips } from '@ab/web-kit/components/ui/form/RadioChips';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MarksCardProps } from './MarksCard.types';
import { useMarksCard } from './use-marks-card';

/**
 * A shared page's marks of the lesson with the save to the lesson report: in a group lesson the
 * teacher first picks whose report gets them (marks are not per student); the outcome is
 * announced in a status line.
 */
export function MarksCard(props: MarksCardProps) {
  const c = useMarksCard(props);
  return (
    <section
      aria-labelledby={c.titleId}
      className="flex min-h-0 flex-col gap-2 rounded-lg border border-rule bg-page p-4"
    >
      <h2 id={c.titleId} className="text-sm font-bold text-ink">
        {props.title}
      </h2>
      {props.empty && <p className="text-xs text-ink-3">{t.mushaf.marks.empty}</p>}
      <ul
        data-testid={props.listTestId}
        aria-labelledby={c.titleId}
        className="flex flex-col gap-1.5"
      >
        {props.children}
      </ul>
      {c.picks && (
        <RadioChips
          name={c.pickName}
          legend={t.mushaf.marks.student}
          options={c.choices}
          value={c.studentId}
          onChange={c.setStudent}
        />
      )}
      {c.canSave && (
        <Button type="button" data-testid={props.saveTestId} disabled={c.disabled} onClick={c.save}>
          {t.mushaf.marks.save}
        </Button>
      )}
      <p role="status" className="text-xs text-ink-2 empty:hidden">
        {c.note}
      </p>
    </section>
  );
}
