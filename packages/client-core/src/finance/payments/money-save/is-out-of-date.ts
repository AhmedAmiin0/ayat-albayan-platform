import type { QueryClient } from '@tanstack/react-query';
import type { SentSave } from './money-save.types';
import { savesKey } from './saves-key';

/**
 * Whether anything became of a target's saves since the form was drawn: a second quick press finds
 * the first one, and one that meets an answer waits until the form shows it.
 */
export function isOutOfDate(
  client: QueryClient,
  { target, drawn }: { target: string; drawn: readonly SentSave<unknown, unknown>[] },
): boolean {
  const shown = drawn.map(({ id, status }) => `${id} ${status}`);
  return client
    .getMutationCache()
    .findAll({ mutationKey: savesKey(target) })
    .some(({ mutationId, state }) => !shown.includes(`${mutationId} ${state.status}`));
}
