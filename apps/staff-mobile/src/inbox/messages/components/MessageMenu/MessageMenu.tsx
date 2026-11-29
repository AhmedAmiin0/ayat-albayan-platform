import { HoldMenu, t } from '@ab/mobile-kit';
import { ReactionBar } from '@/inbox/messages/reactions/ReactionBar';
import { HideActions } from '@/inbox/messages/components/hide/HideActions';
import { StickerFavourite } from '@/inbox/messages/components/sticker/StickerFavourite';
import { EverydayRows } from './EverydayRows';
import { HeldBubble } from './HeldBubble';
import type { MessageMenuProps } from './MessageMenu.types';
import { useMessageMenu } from './use-message-menu';

/** Everyday actions first, delete from the platform last; the backdrop closes it. */
export function MessageMenu(props: MessageMenuProps) {
  const { held } = useMessageMenu(props);
  if (held === null) return null;
  return (
    <HoldMenu
      open
      onClose={props.onClose}
      label={t.inbox.reply.menu}
      testID="message-menu"
      at={props.at}
      side={held.side}
      reactions={
        held.offers.react ? (
          <ReactionBar message={held.m} top={null} onReact={held.on.react} onMore={held.on.more} />
        ) : undefined
      }
      preview={<HeldBubble ours={held.ours} quote={held.quote} />}
    >
      <EverydayRows held={held} />
      <StickerFavourite message={held.m} onClose={props.onClose} />
      <HideActions
        key={held.m.id}
        message={held.m}
        offers={held.offers}
        phone={props.phone}
        onClose={props.onClose}
      />
    </HoldMenu>
  );
}
