import { SAVED_REPLY_BODY_MAX, SAVED_REPLY_TITLE_MAX } from '@ab/shared';
import { ScrollView } from 'react-native';
import { t, Button, Field, ErrorLine } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import { PlaceholderChips } from '@/inbox/saved-replies/editor/PlaceholderChips';
import { useReplyEditor } from './use-reply-editor';
import { replyError } from '@/inbox/saved-replies/lib/reply-error';
import { ReplyFileField } from '@/inbox/saved-replies/editor/ReplyFileField';
import type { ReplyEditorProps } from './ReplyEditor.types';

/** Add or edit a reply: title (≤ 60), text (≤ 4096) with placeholder pills, an optional file. */
export function ReplyEditor({ reply, scope, onDone }: ReplyEditorProps) {
  const { save, title, setTitle, text, file, setFile, setUploading, ready, submit } =
    useReplyEditor({ reply, scope, onDone });
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 14, paddingBottom: 32 }}
    >
      <Field
        label={t.savedReplies.fieldTitle}
        value={title}
        onChangeText={setTitle}
        maxLength={SAVED_REPLY_TITLE_MAX}
        required
      />
      <Field
        label={t.savedReplies.fieldBody}
        value={text.body}
        onChangeText={text.onChangeText}
        onSelectionChange={text.onSelectionChange}
        maxLength={SAVED_REPLY_BODY_MAX}
        multiline
        textAlignVertical="top"
        required
      />
      <PlaceholderChips onInsert={text.onInsert} />
      <ReplyFileField file={file} onChange={setFile} onBusy={setUploading} />
      {save.isError ? <ErrorLine message={replyError(save.error)} /> : null}
      <ButtonRow>
        <Button
          label={save.isPending ? t.common.saving : t.common.save}
          busy={save.isPending}
          disabled={!ready}
          onPress={submit}
        />
        <Button variant="secondary" label={t.common.cancel} onPress={onDone} />
      </ButtonRow>
    </ScrollView>
  );
}
