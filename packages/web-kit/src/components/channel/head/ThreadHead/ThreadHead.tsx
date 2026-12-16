import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { ChannelMediaDialog } from '@ab/web-kit/components/channel/media/tabs/ChannelMediaDialog';
import { ChannelPresenceLine } from '@ab/web-kit/components/channel/presence/ChannelPresenceLine';
import { Avatar } from '@ab/web-kit/components/ui/display/avatar';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ThreadHeadProps } from './ThreadHead.types';
import { useThreadHead } from './use-thread-head';

/**
 * At most four names then the viewer; a family sees only its teacher's presence. The teacher's
 * and the family's chats open their saved media from here.
 */
export function ThreadHead(p: ThreadHeadProps) {
  const { people, face, media, mediaOpen, openMedia, closeMedia } = useThreadHead(p);
  const c = t.studentChannel;
  return (
    <header className="flex items-center gap-3 border-b border-rule pb-3">
      {face && <Avatar name={face} size="md" decorative />}
      <div className="grid min-w-0 flex-1 gap-0.5">
        {p.title && <h2 className="truncate font-display text-h3 font-bold">{p.title}</h2>}
        {people.line.length > 0 && (
          <p data-testid="channel-people" className="truncate text-xs text-ink-3">
            {people.line.join(c.namesJoin)}
          </p>
        )}
        <ChannelPresenceLine chat={p.refs} tz={p.tz} now={p.now} />
      </div>
      {media && (
        <IconButton label={c.mediaTabs.open} onClick={openMedia}>
          <ChatGlyph name="photo" />
        </IconButton>
      )}
      {mediaOpen && <ChannelMediaDialog refs={p.refs} tz={p.tz} onClose={closeMedia} />}
    </header>
  );
}
