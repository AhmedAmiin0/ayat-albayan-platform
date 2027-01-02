import { Icon, Pill, t } from '@ab/web-kit';
import { PapersChip } from '@/features/people/staff/PapersChip';
import { lastDay } from './state-cell.helpers';
import type { StateCellProps } from './StateCell.types';

/** The papers in one line, then whether the person is away today or has a last day. */
export function StateCell({ person }: StateCellProps) {
  const { papers, away_today, ended_on } = person;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {papers && <PapersChip chip={papers} />}
      {away_today === true && <Pill tone="neutral">{t.hr.staff.listStates.away}</Pill>}
      {ended_on !== null && <Pill tone="neutral">{lastDay(ended_on)}</Pill>}
      <Icon name="chevron-left" className="ms-auto size-4 text-ink-3 max-sm:hidden" />
    </span>
  );
}
