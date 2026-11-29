import { Icon, t } from '@ab/web-kit';
import { CELL } from '@/features/platform/settings/pages/communications/overview/overview-table';
import type { ReplyAttachmentProps } from './ReplyAttachment.types';

export function ReplyAttachment({ attachment }: ReplyAttachmentProps) {
  return (
    <td className={CELL}>
      {attachment ? (
        <span className="inline-flex items-center gap-1 text-ink-2" title={attachment.name}>
          <Icon name="paperclip" className="size-4" />
          <span className="sr-only">{t.savedReplies.hasAttachment}</span>
        </span>
      ) : (
        <span className="text-ink-3">—</span>
      )}
    </td>
  );
}
