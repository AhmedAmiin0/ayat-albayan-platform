import { CHAT_SEND_MIMES } from '@ab/shared';
import { Button, FormAlert, Icon, t } from '@ab/web-kit';
import { AttachedFile } from './AttachedFile';
import type { AttachmentFieldProps } from './AttachmentField.types';
import { useAttachmentField } from './use-attachment-field';

/** One JPEG, PNG or PDF within the chat's limits, uploaded as soon as it is picked. */
export function AttachmentField(props: AttachmentFieldProps) {
  const { input, shown, error, uploading, pickLabel, onPick } = useAttachmentField(props);
  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-semibold text-ink">{t.savedReplies.attachment}</p>
      <AttachedFile attachment={shown} />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={uploading}
          onClick={() => input.current?.click()}
        >
          <Icon name="paperclip" />
          {uploading ? t.savedReplies.attachUploading : pickLabel}
        </Button>
        {shown && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={uploading}
            onClick={() => props.onChange({ kind: 'none' })}
          >
            {t.savedReplies.attachRemove}
          </Button>
        )}
      </div>
      <p className="text-xs text-ink-3">{t.savedReplies.attachHint}</p>
      {error && <FormAlert>{error}</FormAlert>}
      <input
        ref={input}
        type="file"
        hidden
        aria-label={t.savedReplies.attach}
        accept={CHAT_SEND_MIMES.join(',')}
        onChange={onPick}
      />
    </div>
  );
}
