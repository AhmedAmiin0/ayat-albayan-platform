import { View } from 'react-native';
import { Note } from '../../../ui/feedback/Note';
import { KeyboardFrame } from '../../../ui/layout/KeyboardFrame';
import { ChannelComposer } from '../../compose/ChannelComposer';
import { ChannelMessageMenu } from '../../edits/ChannelMessageMenu';
import { ChannelList } from '../../list/ChannelList';
import { ReadsSheet } from '../../reads/ReadsSheet';
import type { ThreadBodyProps } from './ThreadBody.types';
import { useThreadBody } from './use-thread-body';

export function ThreadBody({ refs, query, mode, first, frame = 'screen', cards }: ThreadBodyProps) {
  const body = useThreadBody({ mode, first });
  return (
    <KeyboardFrame style={{ flex: 1 }} inScreen={frame === 'screen'}>
      {body.writes ? null : <Note>{body.readOnly}</Note>}
      <ChannelList
        refs={refs}
        query={query}
        mode={mode}
        actions={body.actions}
        cards={cards}
        heldId={body.held?.message.id ?? null}
      />
      {body.writes ? (
        <View style={{ paddingTop: 4, paddingBottom: 8 }}>
          <ChannelComposer refs={refs} replyTo={body.replyTo} onReplyDone={body.onReplyDone} />
        </View>
      ) : null}
      <ChannelMessageMenu
        key={body.menuKey}
        refs={refs}
        held={body.held}
        onReply={body.actions.onReply}
        onReads={body.actions.onReads}
        onClose={body.onMenuClose}
      />
      <ReadsSheet refs={refs} messageId={body.readsOf} onClose={body.onReadsClose} />
    </KeyboardFrame>
  );
}
