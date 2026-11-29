import { HoldMenuItem, ReplyIcon, space, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import { Note } from '@/core/ui/feedback/Note';
import { downloadLabel } from '@/inbox/messages/hooks/bubble-offers';
import { CopyIcon, DownloadIcon, ForwardIcon } from '@/inbox/shared/chat-icons';
import type { HeldMenu } from '@/inbox/messages/components/MessageMenu/MessageMenu.types';

/** Reply stays visible but disabled where no text can go, with the reason under it. */
export function EverydayRows({ held }: { held: HeldMenu }) {
  return (
    <>
      {held.offers.reply ? (
        <HoldMenuItem
          label={t.inbox.reply.action}
          icon={ReplyIcon}
          disabled={!held.canSend}
          onPress={held.on.reply}
        />
      ) : null}
      {held.replyClosed ? (
        <View style={{ paddingHorizontal: space[4], paddingBottom: space[2] }}>
          <Note>{t.inbox.sessionClosed}</Note>
        </View>
      ) : null}
      {held.offers.copy ? (
        <HoldMenuItem
          label={t.inbox.copy.text}
          accessibilityLabel={t.inbox.copy.label}
          icon={CopyIcon}
          onPress={held.on.copy}
        />
      ) : null}
      {held.offers.forward ? (
        <HoldMenuItem label={t.inbox.forward.action} icon={ForwardIcon} onPress={held.on.forward} />
      ) : null}
      {held.offers.download ? (
        <HoldMenuItem
          label={t.inbox.download.action}
          accessibilityLabel={downloadLabel(held.m)}
          icon={DownloadIcon}
          onPress={held.on.download}
        />
      ) : null}
    </>
  );
}
