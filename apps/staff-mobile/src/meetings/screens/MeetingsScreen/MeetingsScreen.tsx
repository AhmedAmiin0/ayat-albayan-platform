import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import {
  t,
  AppText,
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
} from '@ab/mobile-kit';
import { useMeetings } from '@/meetings/manage/api';
import { CreateMeeting, type MeetingAllow } from '@/meetings/create/CreateMeeting';
import { MeetingRow } from '@/meetings/manage/MeetingRow';
import { useViewerTz } from '@/core/lib/clock';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';

/** Admins see all, others own and invited; times in the viewer's zone; `allow` gates starts. */
export function MeetingsScreen({ allow }: { allow?: MeetingAllow }) {
  const meetings = useMeetings();
  const tz = useViewerTz();
  const back = <BackButton onPress={() => router.back()} />;
  const rows = meetings.data ?? [];
  const phase = queryPhase({
    isError: meetings.isError,
    hasData: meetings.data !== undefined,
    empty: rows.length === 0,
  });
  const bodies = {
    loading: () => <AppText>{t.common.loading}</AppText>,
    error: () => <ErrorState onRetry={() => void meetings.refetch()} />,
    empty: () => <EmptyState title={t.meetings.internal.empty} />,
    ready: () => rows.map((m) => <MeetingRow key={m.id} meeting={m} tz={tz} />),
  } satisfies Record<QueryPhase, () => ReactNode>;
  return (
    <Screen>
      <ScreenHeader title={t.mobileClassroom.meetingsRow} leading={back} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={{ gap: 16 }}>
          <CreateMeeting allow={allow} />
          {bodies[phase]()}
        </View>
      </ScrollView>
    </Screen>
  );
}
