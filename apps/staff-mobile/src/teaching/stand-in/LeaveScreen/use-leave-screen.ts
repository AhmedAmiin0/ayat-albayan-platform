import { coverListQuery } from '@ab/client-core';
import type { CoverRow } from '@ab/shared';
import { teacherName } from '@ab/schedule';
import { useIsMutating, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import type { ScrollView } from 'react-native';
import { call, locale, t, usePullRefresh } from '@ab/mobile-kit';
import { readStateOf } from '@/core/lib/query/read-state';
import { backWithin } from '@/core/nav/back-within';
import { decidingKey } from '@/teaching/stand-in/leave-api';
import { useLeaveLessonsOn } from '@/teaching/stand-in/use-leave-lessons-on';
import type { LeaveScreenView } from './LeaveScreen.types';

const leaveOf = ({ lesson }: CoverRow): string =>
  t.hr.phone.lessons.leaveOf.replace('{teacher}', teacherName(lesson.teacher, locale));

export function useLeaveScreen(): LeaveScreenView {
  const { id } = useLocalSearchParams<{ id: string }>();
  const on = useLeaveLessonsOn();
  const bodyRef = useRef<ScrollView>(null);
  const list = coverListQuery(call, { kind: 'leave', timeOffId: id });
  const query = useQuery({ ...list, enabled: on });
  const state = readStateOf(on, query);
  const rows = state === null ? (query.data?.rows ?? []) : [];
  return {
    bodyRef,
    toTop: () => bodyRef.current?.scrollTo({ y: 0, animated: false }),
    timeOffId: id,
    state,
    rows,
    listAt: query.dataUpdatedAt,
    subtitle: rows[0] && leaveOf(rows[0]),
    saving: useIsMutating({ mutationKey: decidingKey(id) }) > 0,
    pull: usePullRefresh(query.refetch),
    retry: () => void query.refetch(),
    back: () => backWithin('/more/leave-lessons'),
  };
}
