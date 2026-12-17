import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { FromLesson } from '@ab/web-kit/components/channel/media/tabs/MediaGroups/MediaItem/FromLesson';
import type { MediaRowWordsProps } from './MediaRowWords.types';

/** A row's glyph and title (a link reads left to right), and whether it came from a lesson. */
export function MediaRowWords({ item }: MediaRowWordsProps) {
  return (
    <>
      <ChatGlyph name={item.tab === 'links' ? 'link' : 'page'} className="text-lapis" />
      <span className="grid min-w-0 flex-1">
        <span dir={item.tab === 'links' ? 'ltr' : undefined} className="truncate text-sm text-ink">
          {item.title}
        </span>
        <FromLesson source={item.source} />
      </span>
    </>
  );
}
