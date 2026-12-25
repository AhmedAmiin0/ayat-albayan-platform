import { cn, t } from '@ab/web-kit';
import { AgendaEntry } from './AgendaEntry';
import { useWeekAgenda } from './use-week-agenda';
import { DAY_HEADING } from './week-agenda.helpers';
import type { WeekAgendaProps } from './WeekAgenda.types';

/**
 * The week on a phone (under md): a heading per day, then each teacher's lessons of that day as
 * chips (the teacher's name only when there is more than one row), instead of 7 squeezed columns.
 */
export function WeekAgenda(props: WeekAgendaProps) {
  const { days, named } = useWeekAgenda(props);
  return (
    <div role="group" aria-label={t.schedule.grid} className="grid gap-5">
      {days.map(({ day, label, isToday, title, entries }) => (
        <section key={day} aria-label={label} aria-current={isToday ? 'date' : undefined}>
          <h3 className={cn(DAY_HEADING, isToday && 'bg-gold-wash/40')}>{title}</h3>
          {entries.length === 0 && (
            <p className="py-2 text-sm text-ink-3">{t.schedule.noLessons}</p>
          )}
          {entries.map((entry) => (
            <AgendaEntry key={entry.row.id} {...entry} named={named} onOpen={props.onOpen} />
          ))}
        </section>
      ))}
    </div>
  );
}
