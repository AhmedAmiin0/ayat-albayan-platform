import type { TimedItem } from '@ab/schedule';
import { ScrollX } from '@ab/web-kit/components/ui/layout/ScrollX/ScrollX';
import type { CalendarWeekProps } from './CalendarWeek.types';
import { DayColumn } from './DayColumn';
import { DayHead } from './DayHead';
import { GroupList } from './GroupList';
import { HourAxis } from './HourAxis';
import { useCalendarWeek } from './use-calendar-week';

/**
 * Seven day columns from Saturday at the inline start, an hour axis limited to the lessons and
 * working hours, each lesson at its time and length in its status look, as many side by side as
 * the view was laid out for, then one block for the rest (R-SCH-01). The page scrolls; narrow
 * screens scroll it sideways, wide enough for two lessons' times beside each other.
 */
export function CalendarWeek<L extends TimedItem>(props: CalendarWeekProps<L>) {
  const w = useCalendarWeek(props);
  return (
    <div data-testid="calendar-week">
      <ScrollX label={w.label}>
        <div className="min-w-210">
          <div className="flex border-b border-rule-strong">
            <div className="w-14 shrink-0" />
            <div className="grid flex-1 grid-cols-7">
              {props.view.days.map((day) => (
                <DayHead key={day.date} day={day} now={props.view.now} onDay={props.onDay} />
              ))}
            </div>
          </div>
          <div className="flex">
            <HourAxis ref={w.axis} hours={props.view.hours} />
            <div className="grid flex-1 grid-cols-7">
              {props.view.days.map((day) => (
                <DayColumn
                  key={day.date}
                  day={day}
                  view={props.view}
                  entry={props.entry}
                  onLesson={props.onLesson}
                  onGroup={w.openGroup}
                />
              ))}
            </div>
          </div>
        </div>
      </ScrollX>
      {w.group && (
        <GroupList group={w.group} entry={props.entry} onPick={w.pick} onClose={w.closeGroup} />
      )}
    </div>
  );
}
