import { stillAwaited, teacherJoinTargetQueryOptions } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { useViewerClock } from '@/core/lib/clock';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import { useOpenExternal } from '@/core/links/use-open-external';
import { useRoomFirst } from '@/core/links/use-room-first';
import { externalOf, failureOf, lessonIdOf, notOpenText } from './join-target.helpers';
import type { JoinTargetProps, JoinTargetView } from './JoinTarget.types';

/** Where the link leads, asked again when its room opens, and why nobody can say. */
function useLinkTarget(token: string) {
  const query = useQuery(teacherJoinTargetQueryOptions(call, token));
  const stands = query.isSuccess || stillAwaited(query);
  // Only an answer read by this screen acts: a restored one may name a lesson long gone.
  const fresh = query.isFetchedAfterMount && stands ? query.data : undefined;
  return { query, fresh, unread: query.isFetching || stands ? null : query.error };
}

type Said = Pick<JoinTargetView, 'failure' | 'notOpen'>;

/** Opens the way in, and says why there is none: both null while it is opening. */
function useWayIn({ token, url }: JoinTargetProps): Said {
  const { query, fresh, unread } = useLinkTarget(token);
  const tabFailed = useOpenExternal(externalOf(fresh));
  const answeredAt = query.dataUpdatedAt;
  const room = useEnterRoom({ kind: 'lesson', id: lessonIdOf(fresh), answeredAt });
  const notOpen = notOpenText(fresh, useViewerClock());
  const onRetry = unread ? () => void query.refetch() : room.retry;
  return {
    failure: tabFailed ? { url: tabFailed } : failureOf(unread ?? room.error, { url, onRetry }),
    notOpen,
  };
}

const UNSAID: Said = { failure: null, notOpen: null };

export function useJoinTarget(props: JoinTargetProps): JoinTargetView {
  const said = useWayIn(props);
  const leaving = useRoomFirst(said.failure !== null || said.notOpen !== null, 'teacher');
  return { ...(leaving ? UNSAID : said), goHome: goHomeFrom('teacher') };
}
