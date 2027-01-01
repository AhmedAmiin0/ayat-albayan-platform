import type { MutationFilters } from '@tanstack/react-query';
import { savesKey } from './saves-key';

/**
 * Finds, in the mutation cache, the save of a target that has no answer yet. A form opened by then
 * shows what was filled in for it: it waits for that answer and takes it for its own.
 */
export const onTheWay = (target: string): MutationFilters => ({
  mutationKey: savesKey(target),
  status: 'pending',
});
