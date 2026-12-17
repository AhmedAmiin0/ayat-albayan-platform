import type { ChannelMediaGroup, ChannelMediaItem } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { MediaGroups } from './MediaGroups';

const AT = '2026-12-16T18:00:00.000Z';
const LESSON = { id: 'b1000000-0000-4000-8000-000000000001', starts_at: AT };
const item = (id: string, over: Partial<ChannelMediaItem>): ChannelMediaItem => ({
  ...{ id, source: 'message', tab: 'files', title: id, url: '#', mime: null },
  ...{ size_bytes: null, duration_ms: null, created_at: AT, lesson_id: LESSON.id },
  ...over,
});
const FILES: ChannelMediaGroup[] = [
  {
    ...{ key: `l:${LESSON.id}`, day: null, lesson: LESSON },
    items: [
      item('واجب سورة الملك.pdf', {}),
      item('أحكام النون الساكنة.pdf', { source: 'resource' }),
    ],
  },
  { key: 'l:none', day: null, lesson: null, items: [item('جدول المراجعة.pdf', {})] },
];
const LINKS: ChannelMediaGroup[] = [
  {
    ...{ key: 'd:2026-12-16', day: '2026-12-16', lesson: null },
    items: [item('https://quran.com/67', { tab: 'links', url: 'https://quran.com/67' })],
  },
];

/**
 * Files by lesson (one from the lesson resources, one outside any lesson) and links by date, at
 * 360 px in RTL and LTR, light and dark. Rows are 44 px targets that name their file or link;
 * nothing animates, so reduced motion changes nothing.
 */
export function MediaGroupsShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-4 bg-card p-3"
        >
          <MediaGroups groups={FILES} tab="files" tz="Asia/Riyadh" />
          <MediaGroups groups={LINKS} tab="links" tz="Asia/Riyadh" />
        </section>
      ))}
    </div>
  );
}
