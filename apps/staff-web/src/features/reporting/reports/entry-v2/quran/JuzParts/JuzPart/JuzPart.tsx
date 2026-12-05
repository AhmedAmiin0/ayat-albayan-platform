import { fillSlots } from '@ab/client-core';
import { JUZ_NAMES, juzPages } from '@ab/shared';
import { Button, t } from '@ab/web-kit';
import { GradeChips } from '@/features/reporting/reports/entry-v2/GradeChips';
import type { JuzPartProps } from './JuzPart.types';

/** One whole juz of a track: its name and pages, its grade, and a remove button. */
export function JuzPart({ name, part, onGrade, onRemove }: JuzPartProps) {
  const v2 = t.reports.v2;
  const label = fillSlots(v2.juzValue, { juz: part.juz, name: JUZ_NAMES[part.juz - 1] ?? '' });
  const pages = fillSlots(v2.pageRange, juzPages(part.juz));
  return (
    <div className="grid gap-2 border-t border-rule pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs text-ink-3">{pages}</span>
      </div>
      <GradeChips
        name={name}
        label={fillSlots(v2.rateOf, { title: label })}
        value={part.grade}
        onChange={onGrade}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="justify-self-start"
        onClick={onRemove}
      >
        {v2.removeJuz}
      </Button>
    </div>
  );
}
