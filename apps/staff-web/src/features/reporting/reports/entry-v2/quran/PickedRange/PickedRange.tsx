import { fillSlots, rangeSummary } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { AyahStepper } from '@/features/reporting/reports/entry-v2/quran/AyahStepper';
import type { PickedRangeProps } from './PickedRange.types';

export function PickedRange({ range, after, onNarrow }: PickedRangeProps) {
  const p = t.reports.v2.picker;
  const summary = rangeSummary(range, { ayahs: t.reports.v2.ayahs, summary: p.summary });
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-4">
        <AyahStepper label={p.from} value={range.from} onChange={(from) => onNarrow({ from })} />
        <AyahStepper label={p.to} value={range.to} onChange={(to) => onNarrow({ to })} />
      </div>
      <p role="status" className="text-sm text-ink-2">
        {summary}
        {after !== null && ` ${fillSlots(p.afterLast, { ayah: after })}`}
      </p>
    </div>
  );
}
