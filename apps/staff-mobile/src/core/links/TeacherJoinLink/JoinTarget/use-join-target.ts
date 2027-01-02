import { teacherJoinTargetQueryOptions } from '@ab/client-core';
import { call, t } from '@ab/mobile-kit';
import type { TeacherJoinTarget } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useViewerClock, whenIn, type ViewerClock } from '@/core/lib/clock';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import { useOpenExternal } from '@/core/links/use-open-external';
import type { JoinTargetProps, JoinTargetView } from './JoinTarget.types';

const lessonIdOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'classroom' ? target.lesson_id : null;

const opensAtOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'external' ? (target.opens_at ?? null) : null;

/** Our own room is waited for in the app, so its web page is no address to open. */
const externalOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'external' && opensAtOf(target) === null ? target.url : null;

function notOpenText(
  target: TeacherJoinTarget | undefined,
  { tz, cycle }: ViewerClock,
): string | null {
  const opensAt = opensAtOf(target);
  if (opensAt === null) return null;
  return t.appLinks.lessonNotOpen.replace('{when}', whenIn(new Date(opensAt), tz, cycle));
}

export function useJoinTarget({ token, url }: JoinTargetProps): JoinTargetView {
  const query = useQuery(teacherJoinTargetQueryOptions(call, token));
  // Only an answer read by this screen acts: a restored one may name a lesson long gone.
  const fresh = query.isFetchedAfterMount && query.isSuccess ? query.data : undefined;
  const tabFailed = useOpenExternal(externalOf(fresh));
  const roomFailed = useEnterRoom('lesson', lessonIdOf(fresh));
  const notOpen = notOpenText(fresh, useViewerClock());
  const linkFailed = query.isError || roomFailed;
  return {
    failedUrl: tabFailed ?? (linkFailed ? url : null),
    notOpen,
    goHome: goHomeFrom('teacher'),
  };
}
