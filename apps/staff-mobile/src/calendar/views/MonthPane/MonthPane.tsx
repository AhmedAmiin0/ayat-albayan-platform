import { CalendarMonth, Note } from '@ab/mobile-kit';
import type { MonthLesson, MonthPaneProps } from './MonthPane.types';
import { useMonthPane } from './use-month-pane';

/** The month filling the free height; a day opens that day. */
export function MonthPane<L extends MonthLesson>(props: MonthPaneProps<L>) {
  const m = useMonthPane(props);
  return (
    <>
      {m.note === null ? null : <Note>{m.note}</Note>}
      <CalendarMonth
        testID="month-calendar"
        weeks={m.weeks}
        text={m.text}
        day={m.day}
        onDay={props.onDay}
        onRows={m.setRows}
        refresh={{ refreshing: props.refreshing, onRefresh: props.onRefresh }}
      />
    </>
  );
}
