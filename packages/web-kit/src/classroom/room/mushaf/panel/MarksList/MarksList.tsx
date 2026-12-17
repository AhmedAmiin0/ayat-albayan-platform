import { Button } from '@ab/web-kit/components/ui/form/Button';
import { RadioChips } from '@ab/web-kit/components/ui/form/RadioChips';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { MARK_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import type { MarksListProps } from './MarksList.types';
import { useMarksList } from './use-marks-list';

/** The lesson's marks in mushaf order, with the save to the lesson report. */
export function MarksList(props: MarksListProps) {
  const m = useMarksList(props);
  return (
    <section
      aria-labelledby={m.titleId}
      className="flex min-h-0 flex-col gap-2 rounded-lg border border-rule bg-page p-4"
    >
      <h2 id={m.titleId} className="text-sm font-bold text-ink">
        {m.title}
      </h2>
      {m.rows.length === 0 && <p className="text-xs text-ink-3">{t.mushaf.marks.empty}</p>}
      <ul data-testid="mushaf-marks" aria-labelledby={m.titleId} className="flex flex-col gap-1.5">
        {m.rows.map((row) => (
          <li key={row.word} className="flex items-center gap-2 rounded-md bg-sunk p-2">
            <span
              aria-hidden="true"
              className={cn('size-3 shrink-0 rounded-xs border-b-2', MARK_LOOK[row.kind])}
            />
            <span lang="ar" className="font-mushaf text-lg leading-normal">
              {row.text}
            </span>
            <span className="ms-auto text-2xs text-ink-3">{row.label}</span>
          </li>
        ))}
      </ul>
      {m.canSave && m.pick.length > 0 && (
        <RadioChips
          name={m.pickName}
          legend={t.mushaf.marks.student}
          options={m.pick}
          value={m.studentId}
          onChange={m.setStudent}
        />
      )}
      {m.canSave && (
        <Button
          type="button"
          data-testid="mushaf-save-marks"
          disabled={m.saveDisabled}
          onClick={m.save}
        >
          {t.mushaf.marks.save}
        </Button>
      )}
      <p role="status" className="text-xs text-ink-2 empty:hidden">
        {m.note}
      </p>
    </section>
  );
}
