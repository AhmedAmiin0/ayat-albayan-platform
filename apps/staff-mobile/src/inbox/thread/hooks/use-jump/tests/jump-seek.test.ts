import { cachedThread, detail, message } from '@/inbox/shared/thread-fixtures';
import { JUMP_PAGES, seekOlder } from '@/inbox/thread/hooks/use-jump/jump-seek';
import type { OlderPage } from '@/inbox/thread/hooks/use-jump/use-jump.types';

const page = (ids: string[], more = true, failed = false): OlderPage => ({
  isFetchNextPageError: failed,
  hasNextPage: more,
  data: cachedThread(detail(ids.map((id) => message({ id })))),
});

function seekWith(pages: OlderPage[], stale = () => false) {
  const fetchNextPage = jest.fn(async () => pages.shift() ?? page([], false));
  const ends = { found: jest.fn(), failed: jest.fn(), missing: jest.fn() };
  const done = seekOlder({ fetchNextPage, id: 'm-old', isStale: stale, ...ends });
  return { done, fetchNextPage, ends };
}

describe('seekOlder', () => {
  it('stops at the page that holds the original', async () => {
    const { done, fetchNextPage, ends } = seekWith([page(['a']), page(['m-old'])]);
    await done;
    expect(ends.found).toHaveBeenCalledTimes(1);
    expect(fetchNextPage).toHaveBeenCalledTimes(2);
    expect(fetchNextPage).toHaveBeenCalledWith({ cancelRefetch: false });
    expect(ends.missing).not.toHaveBeenCalled();
  });

  it('says missing when no older page is left', async () => {
    const { done, ends } = seekWith([page(['a'], false)]);
    await done;
    expect(ends.missing).toHaveBeenCalledTimes(1);
    expect(ends.found).not.toHaveBeenCalled();
  });

  it('gives up as missing after JUMP_PAGES pages', async () => {
    const pages = Array.from({ length: JUMP_PAGES + 2 }, () => page(['a']));
    const { done, fetchNextPage, ends } = seekWith(pages);
    await done;
    expect(fetchNextPage).toHaveBeenCalledTimes(JUMP_PAGES);
    expect(ends.missing).toHaveBeenCalledTimes(1);
  });

  it('stops on a failed page with the load error, not missing', async () => {
    const { done, ends } = seekWith([page(['m-old'], true, true)]);
    await done;
    expect(ends.failed).toHaveBeenCalledTimes(1);
    expect(ends.found).not.toHaveBeenCalled();
    expect(ends.missing).not.toHaveBeenCalled();
  });

  it('stops quietly when a newer jump started', async () => {
    const { done, ends } = seekWith([page(['m-old'])], () => true);
    await done;
    expect(ends.found).not.toHaveBeenCalled();
    expect(ends.failed).not.toHaveBeenCalled();
    expect(ends.missing).not.toHaveBeenCalled();
  });
});
