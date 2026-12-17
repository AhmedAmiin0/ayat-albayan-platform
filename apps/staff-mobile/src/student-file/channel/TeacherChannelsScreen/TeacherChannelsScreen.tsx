import { EmptyState, Screen, ScreenHeader, t, LazyList } from '@ab/mobile-kit';
import { ListWaiting } from '@/student-file/channel/list/ListWaiting';
import { TeacherChannelItem } from '@/student-file/channel/list/TeacherChannelItem';
import { TeacherLiveBar } from '@/student-file/channel/TeacherLiveBar';
import { keyOf } from './teacher-channels-screen.helpers';
import { useTeacherChannelsScreen } from './use-teacher-channels-screen';

/**
 * Student messages (docs/31 §2): one row per current student, newest activity first, a live
 * pill on a running lesson's row and its banner on top (docs/72 Part 7 item 4).
 */
export function TeacherChannelsScreen() {
  const v = useTeacherChannelsScreen();
  return (
    <Screen list>
      <ScreenHeader
        title={t.studentChannel.title}
        size="h2"
        connecting
        count={v.list.data?.length}
      />
      <TeacherLiveBar rows={v.rows} />
      <LazyList
        data={v.rows}
        keyExtractor={keyOf}
        renderItem={({ item }) => (
          <TeacherChannelItem item={item} live={v.live.has(item.student_id)} />
        )}
        ListEmptyComponent={
          v.list.data ? (
            <EmptyState title={t.studentChannel.listEmpty} />
          ) : (
            <ListWaiting list={v.list} />
          )
        }
      />
    </Screen>
  );
}
