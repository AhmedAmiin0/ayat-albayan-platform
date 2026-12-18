import { cn } from '@ab/web-kit/lib/utils';
import { MarksCard } from '@ab/web-kit/classroom/room/mushaf/panel/MarksCard';
import { MARK_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import type { BookMarksPanelProps } from './BookMarksPanel.types';
import { useBookMarksPanel } from './use-book-marks-panel';

/** The lesson's book rings by book and page, with the save to the lesson report. */
export function BookMarksPanel(props: BookMarksPanelProps) {
  const m = useBookMarksPanel(props);
  if (!m.shown) return null;
  return (
    <MarksCard
      title={m.title}
      empty={m.empty}
      listTestId="book-marks"
      save={m.save}
      saveTestId="book-save-marks"
    >
      {m.rows.map((row) => (
        <li key={row.id} className="flex items-center gap-2 rounded-md bg-sunk p-2 text-xs">
          <span
            aria-hidden="true"
            className={cn('size-3 shrink-0 rounded-xs border-b-2', MARK_LOOK[row.kind])}
          />
          <span className="text-ink">{row.label}</span>
          {row.note && <span className="ms-auto truncate text-ink-3">{row.note}</span>}
        </li>
      ))}
    </MarksCard>
  );
}
