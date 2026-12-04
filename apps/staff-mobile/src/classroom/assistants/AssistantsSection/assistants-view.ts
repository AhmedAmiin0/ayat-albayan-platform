import type { AssistantView } from '@ab/schedule';
import { freeAssistants } from './free-assistants';

interface Read {
  isError: boolean;
  isPending: boolean;
  isSuccess: boolean;
  data: readonly AssistantView[] | undefined;
}

const freeOf = (all: Read | null, list: readonly AssistantView[]): AssistantView[] | null =>
  all?.isSuccess && all.data ? freeAssistants(all.data, list) : null;

/** A failed read with nothing cached leaves the section out so the profile stays quiet. */
export function assistantsView(mine: Read, all: Read | null) {
  const list = mine.data ?? [];
  return {
    hidden: mine.isError && !mine.data,
    loading: mine.isPending,
    empty: mine.isSuccess && list.length === 0,
    list,
    free: freeOf(all, list),
  };
}
