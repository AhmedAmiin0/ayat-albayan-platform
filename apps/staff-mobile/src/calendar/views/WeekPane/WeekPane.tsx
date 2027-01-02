import { CalendarWeek, Note } from '@ab/mobile-kit';
import { GroupSheet } from './GroupSheet';
import { useWeekPane } from './use-week-pane';
import type { WeekLesson, WeekPaneProps } from './WeekPane.types';

/** The week as a calendar that fits the phone; several lessons at one time open as a list. */
export function WeekPane<L extends WeekLesson>(props: WeekPaneProps<L>) {
  const w = useWeekPane(props);
  return (
    <>
      {w.note === null ? null : <Note>{w.note}</Note>}
      <CalendarWeek
        testID="week-calendar"
        view={w.view}
        text={w.text}
        day={w.day}
        hour={w.hour}
        group={w.groupLabel}
        onItem={props.onOpen}
        onGroup={w.openGroup}
        onDay={props.onDay}
        refresh={{ refreshing: props.refreshing, onRefresh: props.onRefresh }}
      />
      <GroupSheet
        group={w.group}
        onClose={w.closeGroup}
        onOpen={w.openFromGroup}
        word={props.word}
      />
    </>
  );
}
