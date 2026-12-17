import { runningByStudent, teacherRunningLessonsQueryOptions } from '@ab/client-core';
import type { TeacherChannelRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, EmptyState, Screen, ScreenHeader, t, LazyList } from '@ab/mobile-kit';
import { useTeacherChannels } from './channel-queries';
import { ListWaiting } from './list/ListWaiting';
import { TeacherChannelItem } from './list/TeacherChannelItem';
import { TeacherLiveBar } from './TeacherLiveBar';

const keyOf = (r: TeacherChannelRow) => r.student_id;

/**
 * Student messages (docs/31 §2): one row per current student, newest activity first, a live
 * pill on a running lesson's row and its banner on top (docs/72 Part 7 item 4).
 */
export function TeacherChannelsScreen() {
  const list = useTeacherChannels();
  const live = runningByStudent(useQuery(teacherRunningLessonsQueryOptions(call)).data);
  return (
    <Screen list>
      <ScreenHeader
        title={t.studentChannel.title}
        size="h2"
        connecting
        count={list.data?.length}
      />
      <TeacherLiveBar rows={list.data ?? []} />
      <LazyList
        data={list.data ?? []}
        keyExtractor={keyOf}
        renderItem={({ item }) => (
          <TeacherChannelItem item={item} live={live.has(item.student_id)} />
        )}
        ListEmptyComponent={
          list.data ? (
            <EmptyState title={t.studentChannel.listEmpty} />
          ) : (
            <ListWaiting list={list} />
          )
        }
      />
    </Screen>
  );
}
