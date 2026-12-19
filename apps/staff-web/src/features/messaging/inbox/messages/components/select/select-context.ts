import { createContext, use } from 'react';
import type { Selection } from './select.types';

const noop = () => undefined;

// A bubble outside a chat (search results, tests) never selects.
export const SelectionContext = createContext<Selection>({
  on: false,
  picked: new Map(),
  start: noop,
  toggle: noop,
  finish: noop,
});

export const useSelection = (): Selection => use(SelectionContext);
