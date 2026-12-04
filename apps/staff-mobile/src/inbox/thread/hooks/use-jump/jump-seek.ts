import { threadMessages } from '@/inbox/thread/hooks/thread-cache';
import type { SeekOlder } from './use-jump.types';

/** How many older pages a jump loads looking for the original before it gives up. */
export const JUMP_PAGES = 10;

/**
 * Loads older pages until one holds `id`. A page that fails stops the search (it is not «not
 * found»); no more pages, or JUMP_PAGES without it, is missing.
 */
export async function seekOlder(seek: SeekOlder): Promise<void> {
  for (let n = 0; n < JUMP_PAGES; n += 1) {
    // Shares a page already loading (the top of the list) instead of cancelling it.
    const page = await seek.fetchNextPage({ cancelRefetch: false });
    if (seek.isStale()) return;
    if (page.isFetchNextPageError) {
      seek.failed();
      return;
    }
    if (threadMessages(page.data).some((m) => m.id === seek.id)) {
      seek.found();
      return;
    }
    if (!page.hasNextPage) break;
  }
  seek.missing();
}
