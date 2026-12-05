import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { addDays, riyadhNoon, riyadhToday } from '@/calendar';
import {
  t,
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
  AppText,
  useNow,
} from '@ab/mobile-kit';
import { useFollowingDay } from '@/core/lib/time/use-following-day';
import { useJoinWindow } from '@/core/lib/query/public-config';
import { useDayLessons } from '@/core/lib/query/use-day-lessons';
import { DaySwitcher } from '@/classroom/sessions/DaySwitcher';
import { SessionGroupList } from '@/classroom/sessions/SessionGroupList';
import { SESSION_GROUPS } from '@ab/client-core';
import { groupSessions } from '@/classroom/sessions/sessions';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';

/** Mirrors web /admin/classrooms; shares Today's cache key so a lesson change refreshes both. */
export function AdminSessionsScreen() {
  const now = useNow();
  const win = useJoinWindow();
  // academy day (docs/34 b): GET /lessons/day pages by Riyadh days.
  const today = riyadhToday(now);
  const [date, setDate] = useFollowingDay(today);
  const lessons = useDayLessons(riyadhNoon(date));
  const groups = groupSessions(lessons.data ?? [], now, win);
  const none = SESSION_GROUPS.every((g) => groups[g].length === 0);
  const back = <BackButton onPress={() => router.back()} />;
  const phase = queryPhase({
    isError: lessons.isError,
    hasData: lessons.data !== undefined,
    empty: none,
  });
  const bodies = {
    loading: () => <AppText>{t.common.loading}</AppText>,
    error: () => <ErrorState onRetry={() => void lessons.refetch()} />,
    empty: () => <EmptyState title={t.classroom.admin.empty} />,
    ready: () => <SessionGroupList groups={groups} />,
  } satisfies Record<QueryPhase, () => ReactNode>;
  return (
    <Screen>
      <ScreenHeader title={t.mobileClassroom.title} leading={back} />
      <DaySwitcher
        date={date}
        isToday={date === today}
        onStep={(n) => setDate(addDays(date, n))}
        onToday={() => setDate(today)}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ gap: 16 }}>{bodies[phase]()}</View>
      </ScrollView>
    </Screen>
  );
}
