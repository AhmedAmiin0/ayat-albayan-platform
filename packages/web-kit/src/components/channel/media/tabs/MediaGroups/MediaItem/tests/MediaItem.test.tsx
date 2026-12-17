import type { ChannelMediaItem } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { MediaItem } from '@ab/web-kit/components/channel/media/tabs/MediaGroups/MediaItem';

const m = t.studentChannel.mediaTabs;
const item = (over: Partial<ChannelMediaItem> = {}): ChannelMediaItem => ({
  ...{ id: 'i1', source: 'message', tab: 'photos', title: 'صفحة.jpg', url: 'https://s/i1' },
  ...{ mime: null, size_bytes: null, duration_ms: null, created_at: '2026-12-16T18:00:00.000Z' },
  lesson_id: null,
  ...over,
});

describe('one saved item on the web', () => {
  it('a photo without a signed link is a text tile, never an empty link', () => {
    render(<MediaItem item={item({ url: null })} />);
    expect(screen.getByText(m.photoMissing)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a photo that fails to load asks for fresh links', () => {
    const onStale = vi.fn();
    render(<MediaItem item={item()} onStale={onStale} />);
    screen.getByRole('img').dispatchEvent(new Event('error'));
    expect(onStale).toHaveBeenCalledOnce();
  });

  it('a file without a link reads its title without a link; with one it opens in a new tab', () => {
    const { unmount } = render(
      <MediaItem item={item({ tab: 'files', title: 'واجب.pdf', url: null })} />,
    );
    expect(screen.getByText('واجب.pdf')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    unmount();
    render(<MediaItem item={item({ tab: 'files', title: 'واجب.pdf', source: 'resource' })} />);
    expect(screen.getByRole('link').getAttribute('target')).toBe('_blank');
    expect(screen.getByText(m.resource)).toBeTruthy();
  });

  it('a link reads left to right', () => {
    render(
      <MediaItem
        item={item({ tab: 'links', title: 'https://quran.com', url: 'https://quran.com' })}
      />,
    );
    expect(screen.getByText('https://quran.com').getAttribute('dir')).toBe('ltr');
  });
});
