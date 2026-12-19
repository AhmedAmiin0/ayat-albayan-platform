import { ringButtonView } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ringRefusalText } from './lesson-ring.refusal';
import { RING_WAYS } from './lesson-ring.sides';
import type { LessonRingProps, LessonRingView } from './LessonRing.types';

/** Every press settles with a fresh read, so a refusal also brings the server's new state. */
export function useLessonRing({ side, lessonId, studentId }: LessonRingProps): LessonRingView {
  const way = RING_WAYS[side];
  const ids = { lessonId, studentId };
  const client = useQueryClient();
  const state = useQuery(way.query(ids));
  const ring = useMutation({
    mutationFn: () => way.ring(ids),
    onSettled: () => client.invalidateQueries({ queryKey: way.key }),
  });
  return {
    view: ringButtonView(state.data, way.direction),
    error: ring.error ? ringRefusalText(ring.error) : null,
    pending: ring.isPending,
    press: () => ring.mutate(),
  };
}
