import type { ForwardListRead } from './forward-list-state.types';
import type { ListState as ForwardListState } from '@ab/client-core';

/** What the chat list shows, the first matching state winning. */
export function forwardListState(read: ForwardListRead): ForwardListState {
  const states: readonly (readonly [boolean, ForwardListState])[] = [
    [read.isPending, 'loading'],
    [read.isError, 'error'],
    [read.count === 0, 'empty'],
  ];
  return states.find(([hit]) => hit)?.[1] ?? 'list';
}
