import { Button } from '@ab/web-kit/components/ui/form/Button';
import { RadioChips } from '@ab/web-kit/components/ui/form/RadioChips';
import { SegmentedControl } from '@ab/web-kit/components/ui/form/SegmentedControl';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { partName } from '@ab/web-kit/schedule/WeekdayTimePicker/words.helpers';
import type { DayTimeRowProps } from './DayTimeRow.types';
import { STATUS_CLASS } from './day-time-row.helpers';

/**
 * One picked day: its time and whether every week can have it. Open, a part of the day picks
 * which times show, each part one radio group (one tab stop, arrow keys between times).
 */
export function DayTimeRow(p: DayTimeRowProps) {
  const noteId = `${p.name}-note`;
  return (
    <section
      aria-label={p.label}
      className="grid gap-2 rounded-md border border-rule bg-raised p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold tabular-nums">{p.title}</p>
        <Button type="button" variant="ghost" size="sm" aria-expanded={p.open} onClick={p.onOpen}>
          {p.open ? t.lessonTimes.ok : t.common.edit}
        </Button>
      </div>
      <p className={STATUS_CLASS[p.status.tone]}>{p.status.text}</p>
      {p.open && (
        <div className="grid gap-3">
          <SegmentedControl
            label={p.label}
            options={p.partOptions}
            value={p.part}
            onChange={p.onPart}
          />
          <RadioChips
            name={p.name}
            legend={partName(p.part)}
            options={p.options}
            value={p.time}
            onChange={p.onTime}
            describedBy={p.blockedNote === null ? undefined : noteId}
          />
          {p.blockedNote !== null && (
            <p id={noteId} className="text-xs text-ink-2">
              {p.blockedNote}
            </p>
          )}
          {p.clocks.map((line) => (
            <p key={line} className="text-xs text-ink-3 tabular-nums">
              {line}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
