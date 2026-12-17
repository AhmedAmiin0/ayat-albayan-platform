import type { ChannelMediaGroup, ChannelMediaItem } from '@ab/shared';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { MediaGroups } from '@ab/web-kit/components/channel/media/tabs/MediaGroups';
import { MediaGroupsShowcase } from '@ab/web-kit/components/channel/media/tabs/MediaGroups/MediaGroups.showcase';

const m = t.studentChannel.mediaTabs;
const AT = '2026-12-16T18:00:00.000Z';
const item = (id: string, over: Partial<ChannelMediaItem> = {}): ChannelMediaItem => ({
  ...{ id, source: 'message', tab: 'photos', title: id, url: `https://s/${id}`, mime: null },
  ...{ size_bytes: null, duration_ms: null, created_at: AT, lesson_id: null },
  ...over,
});

describe('saved media groups on the web', () => {
  it('a day heading, photos as thumbnails that open in a new tab', () => {
    const groups: ChannelMediaGroup[] = [
      { key: 'd', day: '2026-12-16', lesson: null, items: [item('a.jpg'), item('b.jpg')] },
    ];
    render(<MediaGroups groups={groups} tab="photos" tz="UTC" />);
    const imgs = screen.getAllByRole('img');
    expect(imgs.map((i) => i.getAttribute('alt'))).toEqual(['a.jpg', 'b.jpg']);
    const link = screen.getAllByRole('link')[0];
    expect([link?.getAttribute('target'), link?.getAttribute('rel')]).toEqual([
      '_blank',
      'noopener noreferrer',
    ]);
  });

  it('a lesson heading with its start in the viewer zone; no lesson reads «outside lessons»', () => {
    const lesson = { id: 'b1000000-0000-4000-8000-000000000001', starts_at: AT };
    const groups: ChannelMediaGroup[] = [
      {
        key: 'l1',
        day: null,
        lesson,
        items: [item('f.pdf', { tab: 'files', source: 'resource' })],
      },
      { key: 'l0', day: null, lesson: null, items: [item('g.pdf', { tab: 'files' })] },
    ];
    render(<MediaGroups groups={groups} tab="files" tz="Africa/Cairo" />);
    const regions = screen.getAllByRole('region');
    expect(regions[0]?.getAttribute('aria-label')).toMatch(/8:00|٨:٠٠/);
    expect(within(regions[0] as HTMLElement).getByText(m.resource)).toBeTruthy();
    expect(regions[1]?.getAttribute('aria-label')).toBe(m.noLesson);
  });

  it('the showcase draws every direction and theme', () => {
    render(<MediaGroupsShowcase />);
    for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
      const frame = screen.getByRole('region', { name: key });
      expect(within(frame).getAllByRole('link')).toHaveLength(4);
      expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
    }
  });
});
