import { View } from 'react-native';
import { t, type, useTheme, AppText, Button, ErrorLine } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import { SavedReplyChip } from '@/inbox/saved-replies/components/SavedReplyChip';
import { useReplyFile } from './use-reply-file';

/** The editor's file: kept as it was (no path), a new upload (path), or none. */
export type EditorFile = { name: string; path?: string } | null;

interface ReplyFileFieldProps {
  file: EditorFile;
  onChange: (file: EditorFile) => void;
  /** Save waits for the upload, else the reply would be saved without its file. */
  onBusy?: (busy: boolean) => void;
}

/** Same file types and limits as the chat (pickChatFile); uploaded at once via a signed URL. */
export function ReplyFileField({ file, onChange, onBusy }: ReplyFileFieldProps) {
  const { color } = useTheme();
  const { busy, error, pick } = useReplyFile({ onChange, onBusy });
  const uploading = !file && busy;
  const picking = !file && !busy;
  return (
    <View style={{ gap: 6 }}>
      <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.xs, color: color.ink2 }}>
        {t.savedReplies.attachment}
      </AppText>
      {file ? <SavedReplyChip file={file} onRemove={() => onChange(null)} /> : null}
      {uploading ? (
        <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>
          {t.savedReplies.attachUploading}
        </AppText>
      ) : null}
      {picking ? (
        <ButtonRow>
          <Button
            variant="secondary"
            label={t.inbox.composer.attachImage}
            onPress={() => void pick('image')}
          />
          <Button
            variant="secondary"
            label={t.inbox.composer.attachPdf}
            onPress={() => void pick('pdf')}
          />
        </ButtonRow>
      ) : null}
      <AppText style={{ fontSize: type.size['2xs'], color: color.ink2 }}>{t.savedReplies.attachHint}</AppText>
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
