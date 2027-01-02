import { teacherJoinTargetQueryOptions } from '@ab/client-core';
import { call, useScreenFocused } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { useViewerClock } from '@/core/lib/clock';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import { useOpenExternal } from '@/core/links/use-open-external';
import { externalOf, failureOf, lessonIdOf, notOpenText } from './join-target.helpers';
import type { JoinTargetProps, JoinTargetView } from './JoinTarget.types';

/** Where the link leads, asked again when its room opens, but never from under another screen. */
function useLinkTarget(token: string) {
  const { refetchInterval, ...read } = teacherJoinTargetQueryOptions(call, token);
  const inFront = useScreenFocused();
  const query = useQuery({ ...read, refetchInterval: inFront && refetchInterval });
  // Only an answer read by this screen acts: a restored one may name a lesson long gone.
  const fresh = query.isFetchedAfterMount && query.isSuccess ? query.data : undefined;
  return { query, fresh };
}

export function useJoinTarget({ token, url }: JoinTargetProps): JoinTargetView {
  const { query, fresh } = useLinkTarget(token);
  const tabFailed = useOpenExternal(externalOf(fresh));
  const answeredAt = query.dataUpdatedAt;
  const room = useEnterRoom({ kind: 'lesson', id: lessonIdOf(fresh), answeredAt });
  const notOpen = notOpenText(fresh, useViewerClock());
  const unread = query.isFetching ? null : query.error;
  const onRetry = unread ? () => void query.refetch() : room.retry;
  return {
    failure: tabFailed ? { url: tabFailed } : failureOf(unread ?? room.error, { url, onRetry }),
    notOpen,
    goHome: goHomeFrom('teacher'),
  };
}
