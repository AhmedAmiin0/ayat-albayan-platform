import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { AssistantLessonItem } from '@/classroom/assistants/AssistantLessonItem';
import { joinableRows } from '@/classroom/assistants/assistant-lessons';
import {
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
  t,
  usePullRefresh,
  LazyList,
} from '@ab/mobile-kit';
import { useSalesLive } from '@/sales/sales/lib/sales-api';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

type Row = ReturnType<typeof joinableRows>[number];

/** Every lesson running now, re-read every minute; join lets them in as assistant. */
export function SalesLiveScreen() {
  const live = useSalesLive();
  const pull = usePullRefresh(live.refetch);
  const rows = joinableRows(live.data ?? []);
  const row = useCallback(
    ({ item }: { item: Row }) => (
      <View style={{ padding: 16 }}>
        <AssistantLessonItem view={item.view} lesson={item.lesson} />
      </View>
    ),
    [],
  );
  return (
    <Screen list>
      <ScreenHeader
        title={t.sales.live.title}
        size="h2"
        connecting
        count={live.data ? rows.length : undefined}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <LazyList
        data={rows}
        keyExtractor={(r) => r.view.lesson_id}
        renderItem={row}
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}
        ListEmptyComponent={
          <ListEmptySlot
            loaded={live.data !== undefined}
            failed={live.isError}
            empty={<EmptyState title={t.sales.live.empty} />}
            error={<ErrorState message={t.sales.loadFailed} onRetry={() => void live.refetch()} />}
          />
        }
      />
    </Screen>
  );
}
