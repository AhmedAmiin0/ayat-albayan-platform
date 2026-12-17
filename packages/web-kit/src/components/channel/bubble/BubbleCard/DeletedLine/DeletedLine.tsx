import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';

export function DeletedLine() {
  return (
    <p className="flex items-center gap-1.5 italic text-ink-3">
      <ChatGlyph name="ban" className="size-4" />
      {t.studentChannel.actions.deleted}
    </p>
  );
}
