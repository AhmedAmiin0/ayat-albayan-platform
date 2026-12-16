import { teacherJoinTargetQueryOptions } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import type { TeacherJoinTarget } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { roomRoute } from '@/classroom';
import { goHomeFrom } from '@/core/links/link-home';
import { useOpenExternal } from '@/core/links/use-open-external';
import type { JoinTargetProps, JoinTargetView } from './JoinTarget.types';

const roomHrefOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'classroom' ? roomRoute({ kind: 'lesson', id: target.lesson_id }) : null;

const externalOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'external' ? target.url : null;

export function useJoinTarget({ token }: JoinTargetProps): JoinTargetView {
  const query = useQuery(teacherJoinTargetQueryOptions(call, token));
  useOpenExternal(externalOf(query.data));
  return {
    failed: query.isError,
    roomHref: roomHrefOf(query.data),
    goHome: goHomeFrom('teacher'),
  };
}
