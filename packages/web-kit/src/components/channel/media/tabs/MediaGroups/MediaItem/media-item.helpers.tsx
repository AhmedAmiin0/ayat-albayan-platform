import type { ChannelMediaItem, ChannelMediaTab } from '@ab/shared';
import type { ReactNode } from 'react';
import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { VoiceBubble } from '@ab/web-kit/components/channel/media/VoiceBubble';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const m = t.studentChannel.mediaTabs;
const ROW = 'flex min-h-11 items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-sunk';
const THUMB = 'block aspect-square overflow-hidden rounded-md bg-sunk';

/** A link that leaves the app: a new tab, no opener, no referrer. */
const out = { target: '_blank', rel: 'noopener noreferrer' } as const;

const fromLesson = (item: ChannelMediaItem): ReactNode =>
  item.source === 'resource' ? <span className="text-2xs text-ink-3">{m.resource}</span> : null;

const photo = (item: ChannelMediaItem): ReactNode => (
  <a href={item.url ?? undefined} {...out} className={THUMB}>
    {item.url && (
      <img src={item.url} alt={item.title} loading="lazy" className="size-full object-cover" />
    )}
  </a>
);

/** A voice note plays here with the chat's own player (its length, waveform and seek). */
const voice = (item: ChannelMediaItem): ReactNode => {
  const { url } = item;
  const file = { mime: item.mime ?? '', size: item.size_bytes ?? 0, name: item.title };
  const timed = { ...file, duration_ms: item.duration_ms };
  return (
    <div className="grid gap-1 px-2 py-1.5">
      {url ? <VoiceBubble id={item.id} file={{ ...timed, url }} /> : null}
      {fromLesson(item)}
    </div>
  );
};

const row = (item: ChannelMediaItem, link: boolean): ReactNode => (
  <a href={item.url ?? undefined} {...out} className={ROW}>
    <ChatGlyph name={link ? 'link' : 'page'} className="text-lapis" />
    <span className="grid min-w-0 flex-1">
      <span dir={link ? 'ltr' : undefined} className="truncate text-sm text-ink">
        {item.title}
      </span>
      {fromLesson(item)}
    </span>
  </a>
);

export const MEDIA_BODIES: Readonly<
  Record<ChannelMediaTab, (item: ChannelMediaItem) => ReactNode>
> = {
  photos: photo,
  files: (item) => row(item, false),
  links: (item) => row(item, true),
  voices: voice,
};
