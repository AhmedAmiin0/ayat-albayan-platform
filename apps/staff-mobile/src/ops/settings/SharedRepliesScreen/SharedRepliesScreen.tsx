import { View } from 'react-native';
import { Button, ErrorLine, Screen, t, LazyList } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ReplyEditor, replyError } from '@/inbox';
import { SubScreenHeader } from '@/ops/shared/SubScreenHeader';
import { RepliesEmpty } from './RepliesEmpty';
import { SharedReplyRow } from './SharedReplyRow';
import { useSharedRepliesScreen } from './use-shared-replies-screen';

/** Needs saved_replies.manage, which the API also enforces; personal replies live in the chat. */
export function SharedRepliesScreen() {
  const screen = useSharedRepliesScreen();
  if (screen.editing) {
    return (
      <Screen>
        <SubScreenHeader
          title={screen.editing.reply ? t.savedReplies.editTitle : t.savedReplies.addTitle}
        />
        <ReplyEditor
          reply={screen.editing.reply}
          scope="shared"
          onDone={() => screen.setEditing(null)}
        />
      </Screen>
    );
  }
  return (
    <Screen>
      <SubScreenHeader title={t.savedReplies.title} />
      <View style={{ gap: 8, paddingBottom: 8 }}>
        <Note>{t.savedReplies.manageIntro}</Note>
        <Button
          variant="secondary"
          label={t.savedReplies.add}
          onPress={() => screen.setEditing({ reply: null })}
        />
        {screen.move.isError ? <ErrorLine message={replyError(screen.move.error)} /> : null}
      </View>
      <LazyList
        data={screen.shared}
        keyExtractor={(r) => r.id}
        renderItem={({ item, index }) => (
          <SharedReplyRow reply={item} index={index} count={screen.shared.length} screen={screen} />
        )}
        tabBar={false}
        ListEmptyComponent={<RepliesEmpty replies={screen.replies} />}
      />
    </Screen>
  );
}
