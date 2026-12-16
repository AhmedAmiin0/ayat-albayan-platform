import { teacherJoinTargetQueryOptions } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import type { TeacherJoinTarget } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import { useOpenExternal } from '@/core/links/use-open-external';
import type { JoinTargetProps, JoinTargetView } from './JoinTarget.types';

const lessonIdOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'classroom' ? target.lesson_id : null;

const externalOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'external' ? target.url : null;

export function useJoinTarget({ token, url }: JoinTargetProps): JoinTargetView {
  const query = useQuery(teacherJoinTargetQueryOptions(call, token));
  // Only an answer read by this screen acts: a restored one may name a lesson long gone.
  const fresh = query.isFetchedAfterMount && query.isSuccess ? query.data : undefined;
  const tabFailed = useOpenExternal(externalOf(fresh));
  const roomFailed = useEnterRoom(lessonIdOf(fresh));
  const linkFailed = query.isError || roomFailed;
  return {
    failedUrl: tabFailed ?? (linkFailed ? url : null),
    goHome: goHomeFrom('teacher'),
  };
}
