import { cn } from '@ab/web-kit/lib/utils';
import { MarksCard } from '@ab/web-kit/classroom/room/mushaf/panel/MarksCard';
import { MARK_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import type { MarksListProps } from './MarksList.types';
import { useMarksList } from './use-marks-list';

/** The lesson's marks in mushaf order, with the save to the lesson report. */
export function MarksList(props: MarksListProps) {
  const m = useMarksList(props);
  return (
    <MarksCard
      title={m.title}
      empty={m.empty}
      listTestId="mushaf-marks"
      save={m.save}
      saveTestId="mushaf-save-marks"
    >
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
    </MarksCard>
  );
}
