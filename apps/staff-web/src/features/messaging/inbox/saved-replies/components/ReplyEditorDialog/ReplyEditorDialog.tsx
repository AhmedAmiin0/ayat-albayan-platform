import { SAVED_REPLY_BODY_MAX, SAVED_REPLY_TITLE_MAX } from '@ab/shared';
import { Dialog, Field, FormAlert, controlClass, Input, t, cn } from '@ab/web-kit';
import { AttachmentField } from '@/features/messaging/inbox/saved-replies/components/AttachmentField';
import { PlaceholderChips } from '@/features/messaging/inbox/saved-replies/components/PlaceholderChips';
import { EditorActions } from './EditorActions';
import type { ReplyEditorDialogProps } from './ReplyEditorDialog.types';
import { useReplyEditorDialog } from './use-reply-editor-dialog';

/** Title is at most 60 characters. */
export function ReplyEditorDialog(props: ReplyEditorDialogProps) {
  const s = useReplyEditorDialog(props);
  return (
    <Dialog
      title={s.title}
      onClose={s.onClose}
      actions={<EditorActions formId={s.formId} busy={s.busy} onClose={s.onClose} />}
    >
      <form id={s.formId} onSubmit={s.submit} noValidate className="grid gap-4">
        <Field label={t.savedReplies.fieldTitle} required error={s.titleError}>
          {(p) => (
            <Input
              {...p}
              value={s.draft.title}
              maxLength={SAVED_REPLY_TITLE_MAX}
              autoComplete="off"
              dir="auto"
              onChange={(e) => s.set({ title: e.target.value })}
            />
          )}
        </Field>
        <Field label={t.savedReplies.fieldBody} required error={s.bodyError}>
          {(p) => (
            <textarea
              {...p}
              ref={s.box}
              rows={5}
              dir="auto"
              value={s.draft.body}
              maxLength={SAVED_REPLY_BODY_MAX}
              onChange={(e) => s.set({ body: e.target.value })}
              className={cn(controlClass, 'min-h-28 resize-y py-2 leading-normal')}
            />
          )}
        </Field>
        <PlaceholderChips
          target={s.box}
          value={s.draft.body}
          onChange={(body) => s.set({ body })}
        />
        <AttachmentField
          file={s.draft.file}
          onChange={(file) => s.set({ file })}
          onBusy={s.setUploading}
        />
        {s.error && <FormAlert>{s.error}</FormAlert>}
      </form>
    </Dialog>
  );
}
