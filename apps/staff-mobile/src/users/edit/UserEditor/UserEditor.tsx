import { t, BackButton, Screen, ScreenHeader, KeyboardScroll } from '@ab/mobile-kit';
import { ActionPanel } from '@/users/panels/ActionPanel';
import { backToUsers } from '@/users/shared/nav';
import { UserEditForm } from './UserEditForm';
import type { UserEditorProps } from './UserEditor.types';
import { useUserEditor } from './use-user-editor';

/** Write actions need users.write; a stepped action takes the screen until done or cancelled. */
export function UserEditor({ user, options, canWrite }: UserEditorProps) {
  const editor = useUserEditor({ user, options });
  return (
    <Screen>
      <KeyboardScroll
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 16, paddingHorizontal: 16, paddingBottom: 32 }}
      >
        <ScreenHeader
          title={t.users.detail.title}
          subtitle={user.full_name}
          leading={<BackButton onPress={backToUsers} />}
        />
        {editor.mode ? (
          <ActionPanel
            mode={editor.mode}
            user={user}
            onBack={() => editor.setMode(null)}
            onDone={editor.done}
          />
        ) : (
          <UserEditForm user={user} options={options} canWrite={canWrite} editor={editor} />
        )}
      </KeyboardScroll>
    </Screen>
  );
}
