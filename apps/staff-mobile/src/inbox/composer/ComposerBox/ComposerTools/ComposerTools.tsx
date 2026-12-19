import { EmojiIcon, IconButton, t, useTheme } from '@ab/mobile-kit';
import { AttachFile } from '@/inbox/composer/AttachFile';
import { QuoteButton } from '@/inbox/composer/quote/QuoteButton';
import { SavedReplyIcon, TemplateIcon } from '@/inbox/shared/chat-icons';
import type { ComposerToolsProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { CameraButton } from './CameraButton';

/**
 * The tools under the text, in reading order. Staff: emoji, quick replies, the paperclip, the
 * camera and the price tag; a teacher: emoji and the template icon.
 */
export function ComposerTools({ p, onEmoji }: ComposerToolsProps) {
  const { color } = useTheme();
  const c = t.inbox.composer;
  const w = t.crm.inbox.composer;
  if (!p.staff) {
    return (
      <>
        <IconButton label={w.emoji} onPress={onEmoji}>
          <EmojiIcon color={color.ink3} />
        </IconButton>
        <IconButton label={c.sendTemplate} onPress={p.onTemplate}>
          <TemplateIcon color={p.quietTemplate ? color.ink3 : color.lapis} />
        </IconButton>
      </>
    );
  }
  return (
    <>
      <IconButton label={w.emojiStickers} onPress={onEmoji}>
        <EmojiIcon color={color.ink3} />
      </IconButton>
      <IconButton label={w.quickReplies} onPress={p.onReplies}>
        <SavedReplyIcon color={color.ink3} />
      </IconButton>
      <AttachFile
        phone={p.phone}
        onError={p.onFileError}
        onTemplate={p.onTemplate}
        onReplies={p.onReplies}
        onEmoji={onEmoji}
      />
      <CameraButton phone={p.phone} onError={p.onFileError} />
      {p.onQuote ? <QuoteButton onPress={p.onQuote} /> : null}
    </>
  );
}
